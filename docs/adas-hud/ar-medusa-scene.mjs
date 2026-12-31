export async function loadArMedusa(clip) {
  const folder = new URL('./assets/ar-medusa/', import.meta.url);
  const version = clip.atlasVersion ? `?v=${clip.atlasVersion}` : '';
  const response = await fetch(new URL(`${clip.baked}.json${version}`, folder));
  if (!response.ok) throw Error('无法加载章鱼动画。');
  const data = await response.json();
  const sheets = await Promise.all(data.sheets.map(async name => {
    const sheet = new Image();
    sheet.src = new URL(`${name}${version}`, folder).href;
    await sheet.decode();
    return sheet;
  }));
  return {...data, sheets};
}

function atlasFrame(asset, index) {
  const sheetSize = asset.columns * asset.rows;
  const tile = index % sheetSize;
  return [asset.sheets[Math.floor(index / sheetSize)],
    tile % asset.columns * asset.width, Math.floor(tile / asset.columns) * asset.height];
}

function clearFrame(context, transparent, width, height) {
  if (transparent) context.clearRect(0, 0, width, height);
  else {
    context.fillStyle = '#000';
    context.fillRect(0, 0, width, height);
  }
}

export function createArMedusaScene(canvas, asset, {transparent = false} = {}) {
  const context = canvas.getContext('2d', {alpha: transparent});
  if (!context) throw Error('无法创建章鱼动画预览。');
  return {
    resize(width, height) {
      canvas.width = width;
      canvas.height = height;
    },
    dispose() {},
    draw(elapsed) {
      const {width, height} = canvas;
      clearFrame(context, transparent, width, height);
      const frame = Math.max(0, Math.min(asset.frameCount - 1, Math.floor(elapsed * asset.fps / 1000)));
      const [image, left, top] = atlasFrame(asset, frame);
      const [x, y, tileWidth, tileHeight] = asset.bounds[frame];
      const scale = Math.min(width / asset.sourceWidth, height / asset.sourceHeight);
      const offsetX = (width - asset.sourceWidth * scale) / 2;
      const offsetY = (height - asset.sourceHeight * scale) / 2;
      context.drawImage(image, left, top, tileWidth, tileHeight, offsetX + x * scale, offsetY + y * scale,
        tileWidth * scale, tileHeight * scale);
    }
  };
}
