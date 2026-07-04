const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('widgetAPI', {
  onLoadTrack: (callback) => ipcRenderer.on('player:load-track', (_event, data) => callback(data)),
  onCommand: (callback) => ipcRenderer.on('player:command', (_event, data) => callback(data)),
  onStateChanged: (callback) => ipcRenderer.on('player:state-changed', (_event, data) => callback(data)),
  onError: (callback) => ipcRenderer.on('player:error', (_event, data) => callback(data)),

  reportProgress: (currentSec, durationSec) => ipcRenderer.send('player:progress-report', { currentSec, durationSec }),
  reportStatus: (status) => ipcRenderer.send('player:status-report', status),
  reportEnded: () => ipcRenderer.send('player:ended'),

  requestNext: () => ipcRenderer.invoke('transport:next'),
  requestPrev: () => ipcRenderer.invoke('transport:prev'),
  requestTogglePlay: () => ipcRenderer.invoke('transport:toggle-play'),

  minimize: () => ipcRenderer.send('widget:minimize'),
});
