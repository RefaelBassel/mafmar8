// One-time PNG generator for the PWA icons.
// Run with: node scripts/generate-icons.mjs
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const svgPath = join(root, 'public', 'icon.svg');
const svg = await readFile(svgPath);

for (const size of [192, 512]) {
  const out = join(root, 'public', `icon-${size}.png`);
  await sharp(svg).resize(size, size).png({ compressionLevel: 9 }).toFile(out);
  console.log(`✔ wrote ${out}`);
}

// Apple touch icon — Safari uses this for "Add to Home Screen". 180x180 is the
// canonical size; iOS adds rounded corners itself, so we keep the full bleed.
await sharp(svg).resize(180, 180).png({ compressionLevel: 9 }).toFile(join(root, 'public', 'apple-touch-icon.png'));
console.log('✔ wrote apple-touch-icon.png');
