# Glide Tiers

A Minecraft PvP tier leaderboard with live result updates from a Discord testing bot. The site and bot run in one FastAPI service; finished Discord tests are written to SQLite and appear on the site automatically.

The supplied player list is loaded once into the database on first startup. Their skin heads are displayed from their Minecraft usernames, and each NameMC link opens a search for that exact username. A few search results may use a changed or differently capitalized Minecraft name, so verify the profile if you need to update an account name.

The frontend has a Home screen and a Rankings screen. Rankings defaults to Overall and can be narrowed by game mode or by an individual tier (HT1 through LT5).

Overall points add each player's tier score across the seven modes: HT1 60, LT1 45, HT2 30, LT2 20, HT3 10, LT3 6, HT4 4, LT4 3, HT5 2, LT5 1, and N/A or an untested mode 0. Overall sorts by total points. The first three receive the Combat Grandmaster, Combat Master, and Combat Ace titles.

## Run locally

1. Install Python 3.11 or newer and run `pip install -r requirements.txt`.
2. Create a Discord application and bot in the [Discord Developer Portal](https://discord.com/developers/applications). Enable the bot and use the OAuth2 URL Generator with `bot` and `applications.commands` scopes.
3. Set `DISCORD_TOKEN` to the bot token. Set `DISCORD_GUILD_ID` to your server ID for near-instant command registration (optional; global registration can take a while).
4. Start with `uvicorn main:app --reload` and open `http://127.0.0.1:8000`.

In Discord, use `/test start player:<name> mode:<gamemode>`, then `/test finish tier:<tier> notes:<optional>`. The finish command records the result and the leaderboard refreshes automatically. Test sessions are tracked per channel in memory; the results persist in SQLite.

## Free website hosting with GitHub Pages

The included `.github/workflows/pages.yml` publishes the static site on every push to `main`. Create a public GitHub repository named `glide-tiers`, push this folder to it, then open **Settings → Pages** and select **GitHub Actions** as the build and deployment source. The site URL will be `https://YOUR-GITHUB-USERNAME.github.io/glide-tiers/`.

GitHub Pages serves the website files for free. It does not run the Python API or Discord bot, so the supplied tiers display from the built-in static list on Pages, while automatic Discord updates need a separate running API host. `render.yaml` remains available for deploying the combined API and bot on Render with persistent storage.

## Notes

The tier ladder and mode names are editable in `main.py`. Add tester role checks before opening the bot to a public server if only trusted testers should award tiers. Add a username/player-id association if you want to display official Minecraft skins.
