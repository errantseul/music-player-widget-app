const { contextBridge, ipcRenderer, shell } = require('electron');

contextBridge.exposeInMainWorld('controlAPI', {
  openExternal: (url) => shell.openExternal(url),
  resolveLink: (url) => ipcRenderer.invoke('link:resolve', url),
  browseLocalFiles: () => ipcRenderer.invoke('files:browse'),

  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),

  playQueueItem: (index) => ipcRenderer.invoke('queue:play-index', index),
  removeQueueItem: (index) => ipcRenderer.invoke('queue:remove', index),

  next: () => ipcRenderer.invoke('transport:next'),
  prev: () => ipcRenderer.invoke('transport:prev'),
  togglePlay: () => ipcRenderer.invoke('transport:toggle-play'),

  onStateUpdate: (callback) => ipcRenderer.on('player:state-changed', (_event, data) => callback(data)),
  onProgress: (callback) => ipcRenderer.on('player:progress', (_event, data) => callback(data)),
  onError: (callback) => ipcRenderer.on('player:error', (_event, data) => callback(data)),
});
