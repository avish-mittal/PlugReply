const fs = require('fs');
const path = require('path');
const https = require('https');

const TESSERACT_DIR = path.join(__dirname, '..', 'public', 'tesseract');

const FILES = [
  {
    url: 'https://unpkg.com/tesseract.js@5.1.0/dist/worker.min.js',
    dest: 'worker.min.js'
  },
  {
    url: 'https://unpkg.com/tesseract.js-core@5.1.0/tesseract-core.wasm.js',
    dest: 'tesseract-core.wasm.js'
  },
  {
    url: 'https://unpkg.com/tesseract.js-core@5.1.0/tesseract-core.wasm',
    dest: 'tesseract-core.wasm'
  },
  {
    url: 'https://raw.githubusercontent.com/naptha/tessdata/gh-pages/4.0.0/eng.traineddata.gz',
    dest: 'eng.traineddata.gz'
  }
];

// Ensure directory exists
if (!fs.existsSync(TESSERACT_DIR)) {
  fs.mkdirSync(TESSERACT_DIR, { recursive: true });
}

function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destPath);
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download ${url}: Status Code ${response.statusCode}`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        console.log(`Downloaded ${path.basename(destPath)}`);
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(destPath, () => {});
      reject(err);
    });
  });
}

async function main() {
  console.log('Downloading local OCR assets for Manifest V3 compliance...');
  for (const item of FILES) {
    const destPath = path.join(TESSERACT_DIR, item.dest);
    try {
      await downloadFile(item.url, destPath);
    } catch (err) {
      console.error(`Error downloading ${item.dest}:`, err.message);
      process.exit(1);
    }
  }
  console.log('All local OCR assets downloaded successfully!');
}

main();
