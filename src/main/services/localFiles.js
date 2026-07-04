const path = require('path');
const { dialog } = require('electron');

const AUDIO_EXTENSIONS = ['mp3', 'wav', 'flac', 'm4a', 'ogg'];

async function readTags(filePath) {
  const { parseFile } = await import('music-metadata');
  try {
    const metadata = await parseFile(filePath);
    const { common } = metadata;
    let artworkUrl = null;
    if (common.picture && common.picture.length) {
      const pic = common.picture[0];
      artworkUrl = `data:${pic.format};base64,${Buffer.from(pic.data).toString('base64')}`;
    }
    return {
      title: common.title || path.basename(filePath, path.extname(filePath)),
      artist: common.artist || '',
      artworkUrl,
      durationSec: metadata.format.duration ? Math.round(metadata.format.duration) : null,
    };
  } catch {
    return {
      title: path.basename(filePath, path.extname(filePath)),
      artist: '',
      artworkUrl: null,
      durationSec: null,
    };
  }
}

async function browseLocalFiles(parentWindow) {
  const { canceled, filePaths } = await dialog.showOpenDialog(parentWindow, {
    title: 'Add local audio files',
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Audio files', extensions: AUDIO_EXTENSIONS }],
  });
  if (canceled) return [];

  const entries = [];
  for (const filePath of filePaths) {
    const tags = await readTags(filePath);
    entries.push({
      source: 'local',
      filePath,
      title: tags.title,
      artist: tags.artist,
      artworkUrl: tags.artworkUrl,
      durationSec: tags.durationSec,
    });
  }
  return entries;
}

module.exports = { browseLocalFiles };
