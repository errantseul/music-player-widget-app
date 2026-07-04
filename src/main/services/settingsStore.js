const Store = require('electron-store');

const store = new Store({
  name: 'settings',
  defaults: {
    spotifyClientId: '',
    spotifyClientSecret: '',
  },
});

function getSettings() {
  return {
    spotifyClientId: store.get('spotifyClientId'),
    spotifyClientSecret: store.get('spotifyClientSecret'),
  };
}

function saveSettings({ spotifyClientId, spotifyClientSecret }) {
  store.set('spotifyClientId', spotifyClientId || '');
  store.set('spotifyClientSecret', spotifyClientSecret || '');
}

function hasSpotifyCredentials() {
  const { spotifyClientId, spotifyClientSecret } = getSettings();
  return Boolean(spotifyClientId && spotifyClientSecret);
}

module.exports = { getSettings, saveSettings, hasSpotifyCredentials };
