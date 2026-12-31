const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const output = path.join(__dirname, '..', 'assets');
const colors = { violet: [104, 66, 219], pink: [255, 112, 184], dark: [21, 17, 36] };

function roundedRect(x, y, left, top, width, height, radius) {
  const cx = Math.max(left + radius, Math.min(x, left + width - radius));
  const cy = Math.max(top + radius, Math.min(y, top + height - radius));
  return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2;
}

function brandPixel(x, y, background) {
  if (roundedRect(x, y, 58, 53, 25, 25, 12)) return colors.pink;
  if (roundedRect(x, y, 20, 23, 52, 48, 17)) return colors.violet;
  return background;
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const size = Buffer.alloc(4);
  const checksum = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([size, name, data, checksum]);
}

function renderPng(size, background, scale = 1) {
  const channels = background ? 3 : 4;
  const rows = Buffer.alloc((size * channels + 1) * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sum = [0, 0, 0];
    let count = 0;
    for (const dy of [.25, .75]) for (const dx of [.25, .75]) {
      const color = brandPixel(((x + dx) * 100 / size - 50) / scale + 50,
        ((y + dy) * 100 / size - 50) / scale + 50, background);
      if (color) { count++; color.forEach((value, i) => { sum[i] += value; }); }
    }
    const offset = y * (size * channels + 1) + 1 + x * channels;
    if (count) for (let i = 0; i < 3; i++) rows[offset + i] = Math.round(sum[i] / count);
    if (channels === 4) rows[offset + 3] = Math.round(count * 255 / 4);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = channels === 4 ? 6 : 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

fs.mkdirSync(output, { recursive: true });
for (const [name, size, background, scale] of [
  ['icon.png', 1024, colors.dark],
  ['adaptive-foreground.png', 1024, null, .8],
  ['splash.png', 512, null],
]) fs.writeFileSync(path.join(output, name), renderPng(size, background, scale));
