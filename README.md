# Music Player Widget
A desktop music player widget inspired by the iPod Nano style for Windows using a transparent screen floating directly on your desktop, with a click wheel for play/pause/next/prev controls.

## Features
- Play local audio files (mp3, wav, flac, m4a, ogg) along with cover art from ID3 tags.
- Play YouTube links (single video or playlist) — audio-only, with the video thumbnail used as cover art.
- Play Spotify links (track or playlist) without needing a Premium account or login: the Spotify link is only used to fetch metadata (title, artist, cover art) via the Spotify Web API, then the audio is searched for & streamed from YouTube — similar to how Discord music bots work.
- Transparent, frameless, always-on-top widget that can be dragged and minimized to the taskbar.
- A separate Control Panel for pasting links, browsing local files, managing the song queue, and configuring Spotify credentials.

## Prerequisites
- Windows 10/11
- [Node.js](https://nodejs.org/) (latest LTS version)
- An internet connection on first run (to auto-download the `yt-dlp.exe` binary)

## Running (development mode)
```
npm install
npm start
```
This opens two windows: the widget (small transparent screen) and the Control Panel.

## Build installer
```
npm run dist
```
An NSIS installer (`.exe`) will be generated in the `dist/` folder.

## Spotify setup (optional)
The Spotify link feature requires a free Client ID & Client Secret from your own Spotify account (no Premium needed):
1. Go to [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard), log in, and click **Create app**.
2. Fill in **App name** and **App description** however you like. For the **Redirect URI**, enter `http://127.0.0.1:8888/callback` (Spotify requires it but this app never uses it). Check **Web API** under the APIs used.
3. Once created, open the app's **Settings** to see the **Client ID**, and click **View client secret** for the **Client Secret**.
4. Open the widget's Control Panel → **Spotify settings** section → enter the Client ID & Client Secret → **Save settings**.

Note: private Spotify playlist links or Spotify's built-in algorithmic playlists (Discover Weekly, Daily Mix, Release Radar, etc.) can't be accessed through third-party APIs — make sure the playlist is set to *public*, or use a single track link / YouTube link as an alternative.

## Notes
- Currently only configured for Windows (transparent window feature & NSIS installer build).
- This project has no open-source license — all rights reserved by the author.
