export const maxSvgBytes = 256 * 1024;
const svgNamespace = 'http://www.w3.org/2000/svg';
const rasterSize = 512;
// Some icon exporters include a W3C SVG declaration. Drop it before XML parsing.
const svgDoctype = /^(\uFEFF?(?:<\?xml\s[^?]*\?>)?\s*)<!DOCTYPE\s+svg\s+PUBLIC\s+["']-\/\/W3C\/\/DTD SVG 1\.1\/\/EN["']\s+["']https?:\/\/www\.w3\.org\/Graphics\/SVG\/1\.1\/DTD\/svg11\.dtd["']\s*>/;

function canvas2d(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d');
}

function visibleBounds({data, width, height}) {
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] <= 3) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < left) throw Error('SVG 中没有可显示的图形。');
  return [left, top, right - left + 1, bottom - top + 1];
}

function svgLengths(root) {
  const viewBox = root.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
  if (viewBox?.length === 4 && viewBox.every(Number.isFinite) && viewBox[2] > 0 && viewBox[3] > 0) {
    return viewBox.slice(2);
  }
  return [
    root.width?.baseVal.value || 300,
    root.height?.baseVal.value || 150
  ];
}

export async function loadArrivalSvg(source) {
  const svg = new Blob([source], {type: 'image/svg+xml'});
  if (svg.size > maxSvgBytes) throw Error('SVG 最大支持 256 KB。');
  const parsed = new DOMParser().parseFromString(source.replace(svgDoctype, '$1'), svg.type);
  const root = parsed.documentElement;
  if (parsed.doctype || parsed.querySelector('parsererror') || root.localName !== 'svg' ||
      (root.namespaceURI && root.namespaceURI !== svgNamespace)) {
    throw Error('请选择有效的 SVG 文件。');
  }
  const [width, height] = svgLengths(root);
  const ratio = Math.min(rasterSize / width, rasterSize / height);
  const renderWidth = Math.max(1, Math.round(width * ratio));
  const renderHeight = Math.max(1, Math.round(height * ratio));
  if (!root.namespaceURI) root.setAttribute('xmlns', svgNamespace);
  if (!root.hasAttribute('viewBox')) root.setAttribute('viewBox', `0 0 ${width} ${height}`);
  root.setAttribute('width', renderWidth);
  root.setAttribute('height', renderHeight);
  // Decode as an isolated image. SVG markup is never inserted into the page.
  const normalized = new XMLSerializer().serializeToString(root);
  const url = URL.createObjectURL(new Blob([normalized], {type: svg.type}));
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    const raster = canvas2d(renderWidth, renderHeight);
    raster.drawImage(image, 0, 0, renderWidth, renderHeight);
    const [x, y, w, h] = visibleBounds(raster.getImageData(0, 0, renderWidth, renderHeight));
    const original = canvas2d(w, h);
    original.drawImage(raster.canvas, x, y, w, h, 0, 0, w, h);
    const mask = canvas2d(w, h);
    mask.drawImage(original.canvas, 0, 0);
    mask.globalCompositeOperation = 'source-in';
    mask.fillStyle = '#fff';
    mask.fillRect(0, 0, w, h);
    return {canvas: original.canvas, mask: mask.canvas};
  } finally {
    URL.revokeObjectURL(url);
  }
}
