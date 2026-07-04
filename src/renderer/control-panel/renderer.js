const linkInput = document.getElementById('link-input');
const linkAddBtn = document.getElementById('link-add-btn');
const browseBtn = document.getElementById('browse-btn');
const linkStatus = document.getElementById('link-status');

const queueListEl = document.getElementById('queue-list');
const nowPlayingEl = document.getElementById('now-playing');
const prevBtn = document.getElementById('prev-btn');
const playBtn = document.getElementById('play-btn');
const nextBtn = document.getElementById('next-btn');

const clientIdInput = document.getElementById('client-id-input');
const clientSecretInput = document.getElementById('client-secret-input');
const saveSettingsBtn = document.getElementById('save-settings-btn');
const settingsStatus = document.getElementById('settings-status');
const spotifyDashboardLink = document.getElementById('spotify-dashboard-link');

function cleanErrorMessage(message) {
  return (message || '').replace(/^Error invoking remote method '[^']*': (Error: )?/, '');
}

function setStatus(el, message, isError = false) {
  el.textContent = message;
  el.classList.toggle('error', isError);
}

linkAddBtn.addEventListener('click', async () => {
  const url = linkInput.value.trim();
  if (!url) return;
  setStatus(linkStatus, 'Resolving...');
  try {
    const result = await window.controlAPI.resolveLink(url);
    setStatus(linkStatus, `Added ${result.addedCount} track(s).`);
    linkInput.value = '';
  } catch (err) {
    setStatus(linkStatus, cleanErrorMessage(err.message) || 'Failed to add link', true);
  }
});

linkInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') linkAddBtn.click();
});

browseBtn.addEventListener('click', async () => {
  setStatus(linkStatus, 'Opening file dialog...');
  try {
    const result = await window.controlAPI.browseLocalFiles();
    setStatus(linkStatus, `Added ${result.addedCount} file(s).`);
  } catch (err) {
    setStatus(linkStatus, cleanErrorMessage(err.message) || 'Failed to add files', true);
  }
});

prevBtn.addEventListener('click', () => window.controlAPI.prev());
nextBtn.addEventListener('click', () => window.controlAPI.next());
playBtn.addEventListener('click', () => window.controlAPI.togglePlay());

function renderQueue(state) {
  queueListEl.innerHTML = '';
  state.queue.forEach((entry, index) => {
    const li = document.createElement('li');
    li.className = 'queue-item' + (index === state.currentIndex ? ' current' : '');

    const textWrap = document.createElement('div');
    textWrap.className = 'queue-text';

    const title = document.createElement('div');
    title.textContent = entry.title;

    const artist = document.createElement('div');
    artist.className = 'queue-artist';
    artist.textContent = entry.artist || '';

    textWrap.appendChild(title);
    textWrap.appendChild(artist);

    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-btn';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      window.controlAPI.removeQueueItem(index);
    });

    li.addEventListener('click', () => window.controlAPI.playQueueItem(index));
    li.appendChild(textWrap);
    li.appendChild(removeBtn);
    queueListEl.appendChild(li);
  });

  const current = state.currentIndex >= 0 ? state.queue[state.currentIndex] : null;
  nowPlayingEl.textContent = current
    ? `${current.title} — ${current.artist || 'Unknown artist'} (${state.status})`
    : 'Nothing playing';
}

window.controlAPI.onStateUpdate(renderQueue);
window.controlAPI.onError((err) => setStatus(linkStatus, err.message || 'Playback error', true));

spotifyDashboardLink.addEventListener('click', (e) => {
  e.preventDefault();
  window.controlAPI.openExternal('https://developer.spotify.com/dashboard');
});

saveSettingsBtn.addEventListener('click', async () => {
  const settings = await window.controlAPI.saveSettings({
    spotifyClientId: clientIdInput.value.trim(),
    spotifyClientSecret: clientSecretInput.value.trim(),
  });
  setStatus(settingsStatus, settings.spotifyClientId ? 'Settings saved.' : 'Settings cleared.');
});

(async function init() {
  const settings = await window.controlAPI.getSettings();
  clientIdInput.value = settings.spotifyClientId || '';
  clientSecretInput.value = settings.spotifyClientSecret || '';
})();
