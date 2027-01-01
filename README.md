# Glide Tiers

A Minecraft PvP tier leaderboard with a Discord `/test` command. The website is hosted on GitHub Pages. The bot publishes each approved result to `data/results.json` using the GitHub API, and the Pages workflow rebuilds the site from that commit.

The supplied player list is loaded once into the database on first startup. Their skin heads are displayed from their Minecraft usernames, and each NameMC link opens a search for that exact username. A few search results may use a changed or differently capitalized Minecraft name, so verify the profile if you need to update an account name.

The frontend has a Home screen and a Rankings screen. Rankings defaults to Overall and can be narrowed by game mode or by an individual tier (HT1 through LT5).

Overall points add each player's tier score across the seven modes: HT1 60, LT1 45, HT2 30, LT2 20, HT3 10, LT3 6, HT4 4, LT4 3, HT5 2, LT5 1, and N/A or an untested mode 0. Overall sorts by total points. The first three receive the Combat Grandmaster, Combat Master, and Combat Ace titles.

## Run locally

1. Install Python 3.11 or newer and run `pip install -r requirements.txt`.
2. Create a Discord application and bot in the [Discord Developer Portal](https://discord.com/developers/applications). Enable the bot and use the OAuth2 URL Generator with `bot` and `applications.commands` scopes.
3. Set `DISCORD_TOKEN` to the bot token. Set `DISCORD_GUILD_ID` to your server ID for near-instant command registration (optional; global registration can take a while).
4. Start with `uvicorn main:app --reload` and open `http://127.0.0.1:8000`.

In Discord, use `/test tier:<tier> player:<Minecraft username> mode:<gamemode> notes:<optional>`. For example, `/test tier:HT3 player:Steve mode:Sword`. The command replaces that player's tier in the selected mode, then commits the result to GitHub. The Pages workflow deploys the updated leaderboard automatically. Only members with Manage Server or the configured tester role can publish results.

## Host the bot on Bot-Hosting.net

1. Create an application and bot in the [Discord Developer Portal](https://discord.com/developers/applications). Invite it to Glide Crew with the `bot` and `applications.commands` scopes.
2. In Bot-Hosting.net, create a Python application from the `Happypickels/glide-tiers` GitHub repository and branch `main`.
3. In Startup, set the override command to `uvicorn main:app --host 0.0.0.0 --port $SERVER_PORT`. The host installs the pinned packages from `requirements.txt` at startup.
4. In Environment, set `DISCORD_TOKEN` (Secret), `DISCORD_GUILD_ID` (Glide Crew server ID), `GITHUB_TOKEN` (Secret; fine-grained GitHub token with Contents: Read and write for this repository), and `GITHUB_REPOSITORY=Happypickels/glide-tiers`. Optionally set `TESTER_ROLE_ID` to limit publishing to a tester role. Keep both tokens in the host's Secret fields.
5. Start the application. Guild slash commands should appear shortly. Without `TESTER_ROLE_ID`, only members with Manage Server can publish results.

Each result commit to `data/results.json` starts the GitHub Pages workflow. The Bot-Hosting free plan is listed as always on, but it requires manual renewal every four days and has one deployment with 256 MB RAM and 25% CPU. Renew it in the host panel to keep the bot running.

## Free website hosting with GitHub Pages

The included `.github/workflows/pages.yml` publishes the static site on every push to `main`. The public repository is `Happypickels/glide-tiers` and the site URL is `https://happypickels.github.io/glide-tiers/`.

GitHub Pages serves the website files for free. It does not run the Python API or Discord bot, so the bot runs separately on Bot-Hosting.net.

## Notes

The tier ladder and mode names are editable in `main.py`. Add tester role checks before opening the bot to a public server if only trusted testers should award tiers. Add a username/player-id association if you want to display official Minecraft skins.
