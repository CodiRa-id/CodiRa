const fs = require('fs');
const zlib = require('zlib');

// Create a 64x64 PNG
const width = 64;
const height = 64;

// CRC32 implementation
const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = ((c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1));
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let crc = -1;
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xff];
  }
  return (crc ^ (-1)) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData), 0);
  return Buffer.concat([len, typeAndData, crc]);
}

// Generate raw RGBA bitmap for 64x64 icon
// White rounded card with border, "C" (black) + "R" (blue #2eb5fa) + dot
const rgba = Buffer.alloc(width * height * 4);

// Background: rounded rectangle
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const idx = (y * width + x) * 4;
    
    // Check distance to rounded corner (radius 14)
    let inCard = true;
    let isBorder = false;
    
    const r = 12;
    const minX = 2, maxX = 61, minY = 2, maxY = 61;
    
    if (x < minX || x > maxX || y < minY || y > maxY) {
      inCard = false;
    } else {
      let cornerX = 0, cornerY = 0;
      if (x < minX + r && y < minY + r) { cornerX = minX + r; cornerY = minY + r; }
      else if (x > maxX - r && y < minY + r) { cornerX = maxX - r; cornerY = minY + r; }
      else if (x < minX + r && y > maxY - r) { cornerX = minX + r; cornerY = maxY - r; }
      else if (x > maxX - r && y > maxY - r) { cornerX = maxX - r; cornerY = maxY - r; }
      
      if (cornerX !== 0) {
        const dx = x - cornerX;
        const dy = y - cornerY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > r) inCard = false;
        else if (dist > r - 2) isBorder = true;
      } else {
        if (x <= minX + 2 || x >= maxX - 2 || y <= minY + 2 || y >= maxY - 2) {
          isBorder = true;
        }
      }
    }
    
    if (!inCard) {
      rgba[idx] = 0;
      rgba[idx + 1] = 0;
      rgba[idx + 2] = 0;
      rgba[idx + 3] = 0; // Transparent
    } else if (isBorder) {
      rgba[idx] = 15;     // Ink black
      rgba[idx + 1] = 23;
      rgba[idx + 2] = 42;
      rgba[idx + 3] = 255;
    } else {
      rgba[idx] = 255;   // White
      rgba[idx + 1] = 255;
      rgba[idx + 2] = 255;
      rgba[idx + 3] = 255;
    }
  }
}

// Draw 'C' (black) and 'R.' (sky blue #2eb5fa = rgb(46, 181, 250))
// Pixel font drawing inside 64x64
const C_pixels = [
  "  ##### ",
  " ##   ##",
  "##      ",
  "##      ",
  "##      ",
  "##      ",
  "##      ",
  " ##   ##",
  "  ##### "
];

const R_pixels = [
  "######  ",
  "##   ## ",
  "##   ## ",
  "######  ",
  "##  ##  ",
  "##   ## ",
  "##   ## ",
  "##   ## ",
  "##    ##"
];

const dot_pixels = [
  "##",
  "##"
];

function drawGlyph(matrix, startX, startY, scale, r, g, b) {
  for (let row = 0; row < matrix.length; row++) {
    const line = matrix[row];
    for (let col = 0; col < line.length; col++) {
      if (line[col] === '#') {
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            const px = startX + col * scale + dx;
            const py = startY + row * scale + dy;
            if (px >= 0 && px < width && py >= 0 && py < height) {
              const idx = (py * width + px) * 4;
              rgba[idx] = r;
              rgba[idx + 1] = g;
              rgba[idx + 2] = b;
              rgba[idx + 3] = 255;
            }
          }
        }
      }
    }
  }
}

// Scale = 2
// C at (10, 23)
drawGlyph(C_pixels, 10, 23, 2, 15, 23, 42); // Black
// R at (30, 23)
drawGlyph(R_pixels, 30, 23, 2, 46, 181, 250); // Sky blue #2eb5fa
// Dot at (49, 37)
drawGlyph(dot_pixels, 49, 37, 2, 46, 181, 250); // Sky blue #2eb5fa

// Prepare scanlines for PNG (each row prefixed by 0 for filter None)
const scanlines = Buffer.alloc(height * (width * 4 + 1));
let p = 0;
for (let y = 0; y < height; y++) {
  scanlines[p++] = 0; // Filter: None
  const rowStart = y * width * 4;
  rgba.copy(scanlines, p, rowStart, rowStart + width * 4);
  p += width * 4;
}

const idatData = zlib.deflateSync(scanlines);

// IHDR
const ihdrData = Buffer.alloc(13);
ihdrData.writeUInt32BE(width, 0);
ihdrData.writeUInt32BE(height, 4);
ihdrData[8] = 8; // 8 bit
ihdrData[9] = 6; // Color type 6: RGBA
ihdrData[10] = 0; // Compression
ihdrData[11] = 0; // Filter
ihdrData[12] = 0; // Interlace

const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const ihdrChunk = makeChunk('IHDR', ihdrData);
const idatChunk = makeChunk('IDAT', idatData);
const iendChunk = makeChunk('IEND', Buffer.alloc(0));

const pngBuffer = Buffer.concat([pngSignature, ihdrChunk, idatChunk, iendChunk]);
fs.writeFileSync('favicon.png', pngBuffer);
console.log('favicon.png created successfully (size: ' + pngBuffer.length + ' bytes)');
