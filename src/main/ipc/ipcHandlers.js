const { ipcMain } = require('electron');
const { pathToFileURL } = require('url');

const playerState = require('../state/playerState');
const settingsStore = require('../services/settingsStore');
const localFiles = require('../services/localFiles');
const youtube = require('../services/youtube');
const spotify = require('../services/spotify');

function registerIpcHandlers({ getWidgetWindow, getControlPanelWindow }) {
  function broadcast(channel, payload) {
    const widget = getWidgetWindow();
    const controlPanel = getControlPanelWindow();
    if (widget && !widget.isDestroyed()) widget.webContents.send(channel, payload);
    if (controlPanel && !controlPanel.isDestroyed()) controlPanel.webContents.send(channel, payload);
  }

  function sendToWidget(channel, payload) {
    const widget = getWidgetWindow();
    if (widget && !widget.isDestroyed()) widget.webContents.send(channel, payload);
  }

  playerState.on('change', () => {
    broadcast('player:state-changed', playerState.getPublicState());
  });

  let loadToken = 0;

  async function resolvePlayableSrc(entry) {
    if (entry.source === 'local') {
      return pathToFileURL(entry.filePath).toString();
    }

    if (entry.source === 'youtube') {
      return youtube.resolveStreamUrl(entry.webpageUrl);
    }

    if (entry.source === 'spotify') {
      if (!entry.webpageUrl) {
        const match = await youtube.findAudioMatch({
          title: entry.title,
          artist: entry.artist,
          durationSec: entry.durationSec,
        });
        if (!match) throw new Error(`No YouTube match found for "${entry.title}"`);
        entry.webpageUrl = match.webpageUrl;
        entry.youtubeId = match.youtubeId;
      }
      return youtube.resolveStreamUrl(entry.webpageUrl);
    }

    throw new Error(`Unknown queue entry source: ${entry.source}`);
  }

  async function loadCurrentTrack() {
    const entry = playerState.getCurrentEntry();
    if (!entry) return;

    const myToken = ++loadToken;
    try {
      const src = await resolvePlayableSrc(entry);
      if (myToken !== loadToken) return; // a newer load superseded this one
      sendToWidget('player:load-track', {
        src,
        title: entry.title,
        artist: entry.artist,
        artworkUrl: entry.artworkUrl,
        durationSec: entry.durationSec,
      });
    } catch (err) {
      if (myToken !== loadToken) return;
      broadcast('player:error', { message: err.message, code: err.code });
    }
  }

  let lastLoadedIndex = null;
  playerState.on('change', () => {
    if (playerState.currentIndex !== lastLoadedIndex) {
      lastLoadedIndex = playerState.currentIndex;
      loadCurrentTrack();
    }
  });

  ipcMain.handle('link:resolve', async (_event, url) => {
    const spotifyLink = spotify.parseSpotifyLink(url);
    if (spotifyLink) {
      if (spotifyLink.type === 'track') {
        const entry = await spotify.getTrackMetadata(spotifyLink.id);
        playerState.enqueue(entry, { playImmediately: true });
        return { addedCount: 1 };
      }
      if (spotifyLink.type === 'playlist' || spotifyLink.type === 'album') {
        const entries = await spotify.getPlaylistTracks(spotifyLink.id);
        playerState.enqueue(entries, { playImmediately: true });
        return { addedCount: entries.length };
      }
      throw new Error('Unsupported Spotify link type');
    }

    if (/(youtube\.com|youtu\.be)/.test(url)) {
      if (youtube.isPlaylistUrl(url)) {
        const entries = await youtube.expandPlaylist(url);
        playerState.enqueue(entries, { playImmediately: true });
        return { addedCount: entries.length };
      }
      const entry = await youtube.getSingleVideoInfo(url);
      playerState.enqueue(entry, { playImmediately: true });
      return { addedCount: 1 };
    }

    throw new Error('Link not recognized as a Spotify or YouTube URL');
  });

  ipcMain.handle('files:browse', async () => {
    const entries = await localFiles.browseLocalFiles(getControlPanelWindow());
    if (entries.length) {
      playerState.enqueue(entries, { playImmediately: true });
    }
    return { addedCount: entries.length };
  });

  ipcMain.handle('settings:get', () => settingsStore.getSettings());

  ipcMain.handle('settings:save', (_event, settings) => {
    settingsStore.saveSettings(settings);
    spotify.invalidateToken();
    return settingsStore.getSettings();
  });

  ipcMain.handle('queue:play-index', (_event, index) => {
    playerState.playIndex(index);
  });

  ipcMain.handle('queue:remove', (_event, index) => {
    playerState.removeAt(index);
  });

  ipcMain.handle('transport:next', () => playerState.next());
  ipcMain.handle('transport:prev', () => playerState.prev());

  ipcMain.handle('transport:toggle-play', () => {
    sendToWidget('player:command', { type: 'toggle-play' });
  });

  ipcMain.on('widget:minimize', () => {
    const widget = getWidgetWindow();
    if (widget && !widget.isDestroyed()) widget.minimize();
  });

  ipcMain.on('player:status-report', (_event, status) => {
    playerState.setStatus(status);
  });

  ipcMain.on('player:progress-report', (_event, progress) => {
    broadcast('player:progress', progress);
  });

  ipcMain.on('player:ended', () => {
    playerState.next();
  });
}

module.exports = { registerIpcHandlers };
