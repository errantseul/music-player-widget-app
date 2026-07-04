const fs = require('fs');
const path = require('path');
const https = require('https');
const { app } = require('electron');

const YT_DLP_DOWNLOAD_URL = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe';

function getYtDlpPath() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'bin', 'yt-dlp.exe');
  }
  return path.join(__dirname, '..', '..', '..', 'resources', 'bin', 'yt-dlp.exe');
}

function downloadFile(url, destPath, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        if (redirectsLeft <= 0) {
          reject(new Error('Too many redirects while downloading yt-dlp.exe'));
          return;
        }
        res.resume();
        downloadFile(res.headers.location, destPath, redirectsLeft - 1).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) {
        reject(new Error(`Failed to download yt-dlp.exe: HTTP ${res.statusCode}`));
        res.resume();
        return;
      }
      const fileStream = fs.createWriteStream(destPath);
      res.pipe(fileStream);
      fileStream.on('finish', () => fileStream.close(() => resolve()));
      fileStream.on('error', reject);
    });
    request.on('error', reject);
  });
}

async function ensureYtDlpBinary() {
  const binPath = getYtDlpPath();
  if (fs.existsSync(binPath)) {
    return binPath;
  }
  fs.mkdirSync(path.dirname(binPath), { recursive: true });
  const tmpPath = `${binPath}.download`;
  await downloadFile(YT_DLP_DOWNLOAD_URL, tmpPath);
  fs.renameSync(tmpPath, binPath);
  return binPath;
}

module.exports = { getYtDlpPath, ensureYtDlpBinary };
