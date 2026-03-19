const sharp = require('sharp');

async function main() {
  const { data, info } = await sharp('public/media/logo.png').raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => {
    const i = (y * info.width + x) * info.channels;
    return [data[i], data[i+1], data[i+2], info.channels > 3 ? data[i+3] : 255];
  };
  console.log('Size:', info.width, 'x', info.height, 'channels:', info.channels);
  console.log('Top-Left:', px(0, 0));
  console.log('Top-Right:', px(info.width - 1, 0));
  console.log('Bottom-Left:', px(0, info.height - 1));
  console.log('Bottom-Right:', px(info.width - 1, info.height - 1));
  console.log('Center:', px(Math.floor(info.width/2), Math.floor(info.height/2)));
}
main();
