const path = require('path');
const { BrowserWindow } = require('electron');

function createControlPanelWindow() {
  const win = new BrowserWindow({
    width: 480,
    height: 640,
    title: 'Music Player Widget - Control Panel',
    webPreferences: {
      preload: path.join(__dirname, '..', '..', 'preload', 'controlPanelPreload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile(path.join(__dirname, '..', '..', 'renderer', 'control-panel', 'index.html'));

  return win;
}

module.exports = { createControlPanelWindow };
