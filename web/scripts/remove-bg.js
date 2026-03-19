const sharp = require('sharp');

async function main() {
  const input = 'public/media/logo.png';
  const output = 'public/media/logo-transparent.png';

  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const result = Buffer.from(data);

  // Background color from corners
  const bgR = 238, bgG = 237, bgB = 233;

  // Threshold: how close to bg color = fully transparent
  const hardThreshold = 30;   // distance < this => fully transparent
  const softThreshold = 60;   // distance < this => partially transparent (feather)

  for (let i = 0; i < width * height; i++) {
    const off = i * channels;
    const r = data[off], g = data[off + 1], b = data[off + 2];

    // Euclidean distance from background color
    const dist = Math.sqrt((r - bgR) ** 2 + (g - bgG) ** 2 + (b - bgB) ** 2);

    if (dist < hardThreshold) {
      // Fully transparent
      result[off + 3] = 0;
    } else if (dist < softThreshold) {
      // Feathered edge — gradual transparency
      const alpha = Math.round(((dist - hardThreshold) / (softThreshold - hardThreshold)) * 255);
      result[off + 3] = Math.min(data[off + 3], alpha);
    }
    // else: keep original alpha
  }

  await sharp(result, { raw: { width, height, channels } })
    .png()
    .toFile(output);

  console.log(`Done! Saved transparent logo to ${output}`);

  // Also get new dimensions info
  const meta = await sharp(output).metadata();
  console.log(`Output: ${meta.width}x${meta.height}, ${meta.channels} channels`);
}

main().catch(console.error);
