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

## Connect the bot to GitHub Pages

1. Create a Discord application and bot in the [Discord Developer Portal](https://discord.com/developers/applications), then invite it to Glide Crew with the `bot` and `applications.commands` scopes. It needs permission to view channels and send messages.
2. Run the bot as an always-on Python service using `uvicorn main:app --host 0.0.0.0 --port $PORT` and install dependencies from `requirements.txt`.
3. Set these environment variables on the bot host: `DISCORD_TOKEN`, `DISCORD_GUILD_ID` (Glide Crew server ID), `GITHUB_TOKEN` (fine-grained token with Contents: Read and write for `Happypickels/glide-tiers`), `GITHUB_REPOSITORY=Happypickels/glide-tiers`, and optionally `TESTER_ROLE_ID` (the Glide Crew tester role ID). Keep tokens private and add them only as host secrets.
4. Restart the bot after setting variables. Guild slash commands should show up shortly. If `TESTER_ROLE_ID` is omitted, only members with Manage Server can publish results.

GitHub Pages updates start when the bot's token commits to `data/results.json`. Use a personal or app token that is allowed to trigger Actions workflows; the built-in `GITHUB_TOKEN` may not start the Pages workflow for a push made by an action.

## Free website hosting with GitHub Pages

The included `.github/workflows/pages.yml` publishes the static site on every push to `main`. The public repository is `Happypickels/glide-tiers` and the site URL is `https://happypickels.github.io/glide-tiers/`.

GitHub Pages serves the website files for free. It does not run the Python API or Discord bot, so the bot must run on a separate always-on host. `render.yaml` is a Render web service template; set the environment secrets above when deploying it.

## Notes

The tier ladder and mode names are editable in `main.py`. Add tester role checks before opening the bot to a public server if only trusted testers should award tiers. Add a username/player-id association if you want to display official Minecraft skins.
