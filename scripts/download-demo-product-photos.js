const fs = require('fs');
const path = require('path');
const https = require('https');

const assetsDirectory = path.join(__dirname, '..', 'client', 'public', 'assets', 'products');
const photos = [
  {
    filename: 'kreyszig-engineering-mathematics.jpg',
    url: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=1200&q=80',
  },
  {
    filename: 'hero-sprint-26-cycle.jpg',
    url: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=1200&q=80',
  },
  {
    filename: 'study-table-with-drawer.jpg',
    url: 'https://images.unsplash.com/photo-1497215842964-222b430dc094?auto=format&fit=crop&w=1200&q=80',
  },
  {
    filename: 'scientific-calculator-fx-991ex.jpg',
    url: 'https://images.unsplash.com/photo-1587145820266-a5951ee6f620?auto=format&fit=crop&w=1200&q=80',
  },
  {
    filename: 'lab-coat-size-m.jpg',
    url: 'https://images.unsplash.com/photo-1584982751601-97dcc096659c?auto=format&fit=crop&w=1200&q=80',
  },
  {
  filename: 'drawing-board-t-square.jpg',
  url: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=80',
},
];

function download(url, redirects = 0) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'CampusMart demo asset downloader/1.0' } }, (response) => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        response.resume();
        if (redirects >= 5) {
          reject(new Error(`Too many redirects for ${url}`));
          return;
        }
        const nextUrl = new URL(response.headers.location, url).toString();
        download(nextUrl, redirects + 1).then(resolve, reject);
        return;
      }

      if (response.statusCode !== 200 || !/^image\/(jpeg|png|webp)$/.test(response.headers['content-type'] || '')) {
        response.resume();
        reject(new Error(`Expected an image response from ${url}; received HTTP ${response.statusCode} (${response.headers['content-type'] || 'unknown content type'})`));
        return;
      }

      const chunks = [];
      let size = 0;
      response.on('data', (chunk) => {
        size += chunk.length;
        if (size > 8 * 1024 * 1024) {
          response.destroy(new Error(`Image is larger than 8 MB: ${url}`));
          return;
        }
        chunks.push(chunk);
      });
      response.on('end', () => resolve(Buffer.concat(chunks)));
      response.on('error', reject);
    }).on('error', reject);
  });
}

async function main() {
  fs.mkdirSync(assetsDirectory, { recursive: true });

  for (const photo of photos) {
    const contents = await download(photo.url);
    if (!contents.length) throw new Error(`Downloaded an empty image: ${photo.url}`);
    fs.writeFileSync(path.join(assetsDirectory, photo.filename), contents);
    console.log(`Downloaded ${photo.filename} (${contents.length} bytes)`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
