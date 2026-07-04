const audio = document.getElementById('audio');
const artEl = document.getElementById('art');
const artPlaceholder = document.getElementById('art-placeholder');
const titleEl = document.getElementById('title');
const artistEl = document.getElementById('artist');
const progressFill = document.getElementById('progress-fill');
const timeCurrentEl = document.getElementById('time-current');
const timeTotalEl = document.getElementById('time-total');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnPlay = document.getElementById('btn-play');
const btnMinimize = document.getElementById('btn-minimize');
const screenInner = document.querySelector('.screen-inner');

function extractAverageColor(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 16;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        let r = 0, g = 0, b = 0, count = 0;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          count += 1;
        }
        resolve({ r: Math.round(r / count), g: Math.round(g / count), b: Math.round(b / count) });
      } catch {
        resolve(null); // tainted canvas (CORS) or decode failure - fall back to default background
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function applyScreenColor(color) {
  if (!color) {
    screenInner.style.background = '';
    return;
  }
  const { r, g, b } = color;
  const dr = Math.round(r * 0.35);
  const dg = Math.round(g * 0.35);
  const db = Math.round(b * 0.35);
  screenInner.style.background =
    `linear-gradient(160deg, rgba(${r}, ${g}, ${b}, 0.55) 0%, rgba(${dr}, ${dg}, ${db}, 0.85) 100%)`;
}

let colorRequestToken = 0;
function updateScreenColorFor(artworkUrl) {
  const myToken = ++colorRequestToken;
  if (!artworkUrl) {
    applyScreenColor(null);
    return;
  }
  extractAverageColor(artworkUrl).then((color) => {
    if (myToken === colorRequestToken) applyScreenColor(color);
  });
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function setPlayIcon(isPlaying) {
  btnPlay.innerHTML = isPlaying ? '&#10073;&#10073;' : '&#9654;';
}

window.widgetAPI.onLoadTrack((data) => {
  titleEl.textContent = data.title || 'Unknown title';
  artistEl.textContent = data.artist || '';

  if (data.artworkUrl) {
    artEl.src = data.artworkUrl;
    artEl.classList.add('has-image');
  } else {
    artEl.removeAttribute('src');
    artEl.classList.remove('has-image');
  }
  updateScreenColorFor(data.artworkUrl);

  progressFill.style.width = '0%';
  timeCurrentEl.textContent = '0:00';
  timeTotalEl.textContent = data.durationSec ? formatTime(data.durationSec) : '0:00';

  audio.src = data.src;
  audio.play().catch(() => {});
});

window.widgetAPI.onCommand((command) => {
  if (command.type === 'toggle-play') {
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }
});

window.widgetAPI.onError((err) => {
  titleEl.textContent = err.message || 'Playback error';
});

let lastProgressReport = 0;
audio.addEventListener('timeupdate', () => {
  const duration = audio.duration || 0;
  const current = audio.currentTime || 0;
  if (duration > 0) {
    progressFill.style.width = `${Math.min(100, (current / duration) * 100)}%`;
    timeTotalEl.textContent = formatTime(duration);
  }
  timeCurrentEl.textContent = formatTime(current);

  const now = Date.now();
  if (now - lastProgressReport > 250) {
    lastProgressReport = now;
    window.widgetAPI.reportProgress(current, duration);
  }
});

audio.addEventListener('play', () => {
  setPlayIcon(true);
  window.widgetAPI.reportStatus('playing');
});

audio.addEventListener('pause', () => {
  setPlayIcon(false);
  window.widgetAPI.reportStatus('paused');
});

audio.addEventListener('ended', () => {
  window.widgetAPI.reportEnded();
});

btnPrev.addEventListener('click', () => window.widgetAPI.requestPrev());
btnNext.addEventListener('click', () => window.widgetAPI.requestNext());
btnPlay.addEventListener('click', () => window.widgetAPI.requestTogglePlay());
btnMinimize.addEventListener('click', () => window.widgetAPI.minimize());
