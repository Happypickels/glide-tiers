import os
import sqlite3
import json
import base64
import urllib.error
import urllib.request
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path

import discord
from discord import app_commands
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

ROOT = Path(__file__).parent
DB_PATH = os.getenv("DATABASE_PATH", str(ROOT / "glide_tiers.db"))
MODES = ["Spearmace", "Mace", "Diamond SMP", "Sword", "UHC", "High Tier Cart", "Vanilla"]
TIERS = ["HT1", "LT1", "HT2", "LT2", "HT3", "LT3", "HT4", "LT4", "HT5", "LT5"]
SEED_PLAYERS = {
    "Chronovar": {"Spearmace": "LT4", "Mace": "LT5", "Diamond SMP": "LT4", "Sword": "LT4", "UHC": "HT4"},
    "gigabagga": {"Spearmace": "LT4", "Mace": "LT3", "Diamond SMP": "HT5", "Sword": "LT3", "UHC": "LT5"},
    "wxrple": {"Spearmace": "LT3", "Mace": "LT4", "Diamond SMP": "LT4", "Sword": "HT5", "UHC": "HT5", "High Tier Cart": "LT4"},
    "glidestriker": {"Spearmace": "HT3", "Mace": "LT2", "Diamond SMP": "LT3", "Sword": "LT3", "UHC": "HT4", "High Tier Cart": "LT3", "Vanilla": "LT3"},
    "miniiionen": {"Spearmace": "LT4", "Mace": "N/A", "Diamond SMP": "N/A", "Sword": "HT5", "UHC": "HT5", "High Tier Cart": "N/A"},
    "Hieuphoria": {"Spearmace": "LT3", "Mace": "LT4", "Diamond SMP": "HT5", "Sword": "HT5", "UHC": "LT4", "High Tier Cart": "HT5"},
    "Offline875A": {"Spearmace": "LT4", "Mace": "HT5", "Diamond SMP": "LT4", "Sword": "HT4", "UHC": "LT4", "High Tier Cart": "HT5"},
    "Happypickels": {"Spearmace": "HT4", "Mace": "LT4", "Diamond SMP": "HT3", "Sword": "LT3", "UHC": "HT3", "High Tier Cart": "HT4", "Vanilla": "HT3"},
}


def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def setup_db():
    with db() as conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS results (
            id INTEGER PRIMARY KEY AUTOINCREMENT, player TEXT NOT NULL, discord_id TEXT,
            mode TEXT NOT NULL, tier TEXT NOT NULL, tester TEXT NOT NULL,
            notes TEXT DEFAULT '', created_at TEXT NOT NULL)""")
        conn.execute("CREATE TABLE IF NOT EXISTS site_seed (name TEXT PRIMARY KEY)")
        if not conn.execute("SELECT 1 FROM site_seed WHERE name='initial_players_v1'").fetchone():
            imported_at = datetime.now(timezone.utc).isoformat()
            for player, records in SEED_PLAYERS.items():
                for mode, tier in records.items():
                    conn.execute("INSERT INTO results(player, discord_id, mode, tier, tester, notes, created_at) VALUES(?,?,?,?,?,?,?)",
                                 (player, None, mode, tier.upper(), "Glide Tiers", "Owner-provided tier list", imported_at))
            conn.execute("INSERT INTO site_seed(name) VALUES('initial_players_v1')")
        if not conn.execute("SELECT 1 FROM site_seed WHERE name='vanilla_results_v1'").fetchone():
            vanilla_results = [("glidestriker", "LT3"), ("Happypickels", "HT3")]
            for player, tier in vanilla_results:
                conn.execute("""INSERT INTO results(player, discord_id, mode, tier, tester, notes, created_at)
                    SELECT ?, NULL, 'Vanilla', ?, 'Glide Tiers', 'Owner-provided tier list', ?
                    WHERE NOT EXISTS (SELECT 1 FROM results WHERE player=? AND mode='Vanilla')""",
                    (player, tier, datetime.now(timezone.utc).isoformat(), player))
            conn.execute("INSERT INTO site_seed(name) VALUES('vanilla_results_v1')")


class GlideBot(discord.Client):
    def __init__(self):
        super().__init__(intents=discord.Intents.default())
        self.tree = app_commands.CommandTree(self)
        self.sessions = {}

    async def setup_hook(self):
        guild_id = os.getenv("DISCORD_GUILD_ID")
        if guild_id:
            guild = discord.Object(id=int(guild_id))
            self.tree.copy_global_to(guild=guild)
            await self.tree.sync(guild=guild)
        else:
            await self.tree.sync()

    async def on_ready(self):
        print(f"Glide Tiers bot online as {self.user}")


bot = GlideBot() if os.getenv("DISCORD_TOKEN") else None

if bot:
    @bot.tree.command(name="test", description="Publish a completed player test to Glide Tiers")
    @app_commands.describe(tier="Awarded tier", player="Minecraft username", mode="Gamemode tested", notes="Optional test notes")
    @app_commands.choices(tier=[app_commands.Choice(name=t, value=t) for t in TIERS])
    @app_commands.choices(mode=[app_commands.Choice(name=m, value=m) for m in MODES])
    async def publish_test(interaction: discord.Interaction, tier: app_commands.Choice[str], player: str,
                           mode: app_commands.Choice[str], notes: str = ""):
        if interaction.guild is None:
            await interaction.response.send_message("Run this command inside the Glide Crew server.", ephemeral=True)
            return
        role_id = os.getenv("TESTER_ROLE_ID")
        has_tester_role = bool(role_id and any(str(role.id) == role_id for role in getattr(interaction.user, "roles", [])))
        is_manager = bool(getattr(getattr(interaction.user, "guild_permissions", None), "manage_guild", False))
        if not (has_tester_role or is_manager):
            await interaction.response.send_message("Only approved testers can publish tier results.", ephemeral=True)
            return
        player = player.strip()
        if not player or len(player) > 16 or any(ch.isspace() for ch in player):
            await interaction.response.send_message("Enter a valid Minecraft username (1–16 characters, no spaces).", ephemeral=True)
            return
        created_at = datetime.now(timezone.utc).isoformat()
        record = {"player": player, "mode": mode.value, "tier": tier.value, "tester": interaction.user.display_name,
                  "notes": notes[:500], "created_at": created_at}
        await interaction.response.defer()
        try:
            with db() as conn:
                conn.execute("INSERT INTO results(player, discord_id, mode, tier, tester, notes, created_at) VALUES(?,?,?,?,?,?,?)",
                             (player, str(interaction.user.id), mode.value, tier.value, interaction.user.display_name,
                              notes[:500], created_at))
            await __import__("asyncio").to_thread(publish_result_to_github, record)
        except Exception as exc:
            print(f"Could not publish test result: {exc}")
            await interaction.edit_original_response(
                content="I couldn't publish that result to the website. The GitHub sync may need its token or permission configured; ask a server admin to check the bot logs.")
            return
        embed = discord.Embed(title="✦ Test result published", color=0xF4C542)
        embed.description = f"**{player}** earned **{tier.value}** in **{mode.value}**."
        embed.set_footer(text=f"Tested by {interaction.user.display_name} · Glide Tiers is updating")
        if notes:
            embed.add_field(name="Notes", value=notes[:500], inline=False)
        await interaction.edit_original_response(embed=embed)


def github_request(path, method="GET", payload=None):
    token = os.getenv("GITHUB_TOKEN")
    repository = os.getenv("GITHUB_REPOSITORY", "Happypickels/glide-tiers")
    if not token:
        raise RuntimeError("GITHUB_TOKEN is not configured")
    request = urllib.request.Request(
        f"https://api.github.com/repos/{repository}/contents/{path}",
        data=json.dumps(payload).encode() if payload is not None else None,
        method=method,
        headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json",
                 "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "Glide-Tiers-Bot",
                 "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            return json.loads(response.read())
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode(errors="replace")
        raise RuntimeError(f"GitHub API returned {exc.code}: {detail[:300]}") from exc


def publish_result_to_github(record):
    path = "data/results.json"
    current = github_request(path)
    rows = json.loads(base64.b64decode(current["content"]).decode("utf-8"))
    if rows and "tiers" in rows[0]:
        rows = [{"player": player["player"], "mode": mode, "tier": tier,
                 "tester": "Glide Tiers", "notes": "Imported leaderboard result", "created_at": ""}
                for player in rows for mode, tier in player["tiers"].items()]
    rows = [row for row in rows if not (row["player"].casefold() == record["player"].casefold()
                                        and row["mode"] == record["mode"])]
    rows.append(record)
    content = json.dumps(rows, ensure_ascii=False, indent=2) + "\n"
    github_request(path, "PUT", {"message": f"Publish {record['player']} {record['mode']} test result",
                                  "content": base64.b64encode(content.encode()).decode(), "sha": current["sha"],
                                  "branch": os.getenv("GITHUB_BRANCH", "main")})


@asynccontextmanager
async def lifespan(_app):
    setup_db()
    task = None
    if bot:
        task = __import__("asyncio").create_task(bot.start(os.environ["DISCORD_TOKEN"]))
    yield
    if bot:
        await bot.close()
        if task:
            task.cancel()


app = FastAPI(title="Glide Tiers", lifespan=lifespan)
app.mount("/assets", StaticFiles(directory=ROOT / "assets"), name="assets")


@app.get("/")
def home():
    return FileResponse(ROOT / "index.html")


@app.get("/api/results")
def results(mode: str = "All", search: str = ""):
    query = "SELECT * FROM results WHERE 1=1"
    args = []
    if mode in MODES:
        query += " AND mode=?"
        args.append(mode)
    if search:
        query += " AND player LIKE ?"
        args.append(f"%{search[:40]}%")
    query += " ORDER BY id DESC LIMIT 100"
    with db() as conn:
        return [dict(row) for row in conn.execute(query, args).fetchall()]


@app.get("/api/stats")
def stats():
    with db() as conn:
        total = conn.execute("SELECT COUNT(*) FROM results").fetchone()[0]
        players = conn.execute("SELECT COUNT(DISTINCT player) FROM results").fetchone()[0]
        by_mode = {mode: conn.execute("SELECT COUNT(*) FROM results WHERE mode=?", (mode,)).fetchone()[0] for mode in MODES}
    return {"tests": total, "players": players, "modes": by_mode}


@app.get("/health")
def health():
    return {"status": "ok", "discord_bot": bool(bot)}
