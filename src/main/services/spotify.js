const { getSettings } = require('./settingsStore');

let cachedToken = null; // { accessToken, expiresAt }

class SpotifyCredentialsError extends Error {
  constructor() {
    super('Spotify Client ID/Secret are not configured in settings.');
    this.code = 'SPOTIFY_CREDENTIALS_MISSING';
  }
}

async function getAccessToken() {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 5000) {
    return cachedToken.accessToken;
  }

  const { spotifyClientId, spotifyClientSecret } = getSettings();
  if (!spotifyClientId || !spotifyClientSecret) {
    throw new SpotifyCredentialsError();
  }

  const basic = Buffer.from(`${spotifyClientId}:${spotifyClientSecret}`).toString('base64');
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!res.ok) {
    throw new Error(`Spotify auth failed: HTTP ${res.status}`);
  }

  const data = await res.json();
  cachedToken = {
    accessToken: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  return cachedToken.accessToken;
}

function invalidateToken() {
  cachedToken = null;
}

function parseSpotifyLink(url) {
  const match = url.match(/open\.spotify\.com\/(track|playlist|album)\/([a-zA-Z0-9]+)/);
  if (!match) return null;
  return { type: match[1], id: match[2] };
}

async function spotifyApiGet(pathname) {
  const token = await getAccessToken();
  const res = await fetch(`https://api.spotify.com/v1${pathname}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error(
        'Spotify menolak akses ke playlist ini (HTTP 403). Ini bukan soal Premium — ' +
        'penyebab paling umum: playlist-nya berstatus private, atau ini playlist ' +
        'algoritmik/bawaan Spotify (Discover Weekly, Daily Mix, Release Radar, dll) yang ' +
        'memang diblokir dari akses API pihak ketiga. Coba: (1) buka playlist di Spotify > ' +
        'titik tiga > pastikan "Make public"/"Public playlist" aktif, atau (2) salin lagu-lagu ' +
        'itu ke playlist baru buatanmu sendiri dan jadikan public, atau (3) pakai link track ' +
        'satuan / link playlist YouTube sebagai gantinya.'
      );
    }
    if (res.status === 404) {
      throw new Error('Playlist/track tidak ditemukan di Spotify (HTTP 404). Cek lagi link-nya.');
    }
    throw new Error(`Spotify API error on ${pathname}: HTTP ${res.status}`);
  }
  return res.json();
}

function pickArtwork(images) {
  if (!Array.isArray(images) || !images.length) return null;
  return images[0].url;
}

function toQueueEntry(track) {
  return {
    source: 'spotify',
    title: track.name,
    artist: (track.artists || []).map((a) => a.name).join(', '),
    artworkUrl: pickArtwork(track.album && track.album.images),
    durationSec: track.duration_ms ? Math.round(track.duration_ms / 1000) : null,
    spotifyUrl: track.external_urls && track.external_urls.spotify,
  };
}

async function getTrackMetadata(id) {
  const track = await spotifyApiGet(`/tracks/${id}`);
  return toQueueEntry(track);
}

async function getPlaylistTracks(id) {
  const tracks = [];
  let nextPath = `/playlists/${id}/tracks?limit=100`;
  while (nextPath) {
    const page = await spotifyApiGet(nextPath);
    for (const item of page.items || []) {
      if (item.track) tracks.push(toQueueEntry(item.track));
    }
    nextPath = page.next ? page.next.replace('https://api.spotify.com/v1', '') : null;
  }
  return tracks;
}

module.exports = {
  SpotifyCredentialsError,
  parseSpotifyLink,
  getTrackMetadata,
  getPlaylistTracks,
  invalidateToken,
};
