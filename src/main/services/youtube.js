const { execFile } = require('child_process');
const { getYtDlpPath } = require('./ytDlpBinary');

const MAX_BUFFER = 20 * 1024 * 1024;

function runYtDlp(args) {
  return new Promise((resolve, reject) => {
    execFile(getYtDlpPath(), args, { maxBuffer: MAX_BUFFER }, (error, stdout, stderr) => {
      if (error) {
        reject(new Error(stderr || error.message));
        return;
      }
      resolve(stdout);
    });
  });
}

function parseJsonLines(stdout) {
  return stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

function toQueueEntry(entry) {
  const id = entry.id;
  return {
    source: 'youtube',
    youtubeId: id,
    webpageUrl: entry.webpage_url || entry.url || `https://www.youtube.com/watch?v=${id}`,
    title: entry.title || 'Unknown title',
    artist: entry.channel || entry.uploader || '',
    artworkUrl: entry.thumbnail || (Array.isArray(entry.thumbnails) && entry.thumbnails.length
      ? entry.thumbnails[entry.thumbnails.length - 1].url
      : null),
    durationSec: entry.duration || null,
  };
}

async function searchYoutube(query, limit = 5) {
  const stdout = await runYtDlp([
    `ytsearch${limit}:${query}`,
    '--dump-json',
    '--flat-playlist',
    '--no-warnings',
  ]);
  return parseJsonLines(stdout);
}

function scoreCandidate(candidate, { durationSec }) {
  let score = 0;
  const title = (candidate.title || '').toLowerCase();

  if (durationSec && candidate.duration) {
    const diff = Math.abs(candidate.duration - durationSec);
    if (diff <= 3) score += 30;
    else if (diff <= 8) score += 15;
    else if (diff > 30) score -= 20;
  }

  if (title.includes('official audio') || title.includes('- topic') || title.includes('topic')) score += 15;
  if (title.includes('official video')) score += 8;
  if (title.includes('live') || title.includes('cover') || title.includes('remix') || title.includes('reaction')) {
    score -= 15;
  }

  return score;
}

async function findAudioMatch({ title, artist, durationSec }) {
  const query = `${artist ? artist + ' ' : ''}${title} audio`.trim();
  const candidates = await searchYoutube(query, 5);
  if (!candidates.length) return null;

  let best = candidates[0];
  let bestScore = scoreCandidate(best, { durationSec });
  for (const candidate of candidates.slice(1)) {
    const score = scoreCandidate(candidate, { durationSec });
    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return toQueueEntry(best);
}

async function expandPlaylist(url) {
  const stdout = await runYtDlp(['--dump-json', '--flat-playlist', '--no-warnings', url]);
  return parseJsonLines(stdout).map(toQueueEntry);
}

async function getSingleVideoInfo(url) {
  const stdout = await runYtDlp(['--dump-json', '--no-playlist', '--no-warnings', url]);
  const [entry] = parseJsonLines(stdout);
  if (!entry) throw new Error('Could not read video info');
  return toQueueEntry(entry);
}

async function resolveStreamUrl(webpageUrl) {
  const stdout = await runYtDlp(['-f', 'bestaudio', '-g', '--no-playlist', '--no-warnings', webpageUrl]);
  const url = stdout.split('\n').map((l) => l.trim()).filter(Boolean)[0];
  if (!url) throw new Error('Could not resolve an audio stream URL');
  return url;
}

function isPlaylistUrl(url) {
  return /[?&]list=/.test(url);
}

module.exports = {
  searchYoutube,
  findAudioMatch,
  expandPlaylist,
  getSingleVideoInfo,
  resolveStreamUrl,
  isPlaylistUrl,
};
