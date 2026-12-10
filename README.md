# Spotydebt

Spotydebt is a small Spotify companion app for cleaning up your favorites. Sign in with Spotify, see the song currently playing on your account, and add it to or remove it from your favorites (removing also skips to the next song).

## How to use

1. **Connect your Spotify.** Sign in with your Spotify account.
2. **Open it while you're listening.** Spotydebt shows the song currently playing.
3. **Throw something out or get something in.** Remove the song from your favorites (and skip to the next one), or add it.

## Setup

Each deployment uses your own Spotify developer app credentials in `.env.local`.

1. **Create a Spotify app:** Go to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard), click **Create app**, and fill in:
   - **App name:** Pick any name that does **not** start with `"Spot"` (Spotify rejects names starting with `"Spot"`).
   - **Website:** Optional (leave blank or use `http://127.0.0.1:3000`).
   - **Redirect URIs:** Enter the callback URL below and click **Add**:
     - Local development: `http://127.0.0.1:3000/api/auth/callback/spotify` (Spotify rejects `localhost`)
     - Production: `https://<your-domain>/api/auth/callback/spotify`
   - **APIs used:** Select **Web API**.
2. **Add allowed users:** In the app's **User Management** tab, add yourself and any other users (up to 5 in Development Mode).
3. **Configure `.env.local`:** Copy `.env.example` to `.env.local` and fill in:
   - `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` from your Spotify app settings
   - `BETTER_AUTH_SECRET` (any random 32+ character string, e.g. `openssl rand -base64 32`)
   - `BETTER_AUTH_URL` (`http://127.0.0.1:3000` in development, or your HTTPS origin in production)

## Running locally

```bash
pnpm install
pnpm dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000) in your browser.
