import {
  AdditiveBlending, NormalBlending, BackSide, BufferGeometry, CanvasTexture, Color, DoubleSide, ExtrudeGeometry,
  Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, Path, PlaneGeometry, Shape, Sprite, SpriteMaterial, SRGBColorSpace
} from 'three';
import {svgSideWalls} from './arrival-svg-depth.mjs';

export const arrivalColor = '#1ecfff';
export const arrivalThickness = .16;
const sideShade = .59;

export function defaultDepthColor(color) {
  return '#' + new Color(color).multiplyScalar(sideShade).getHexString();
}

const pinDepth = .11;
const bevelThickness = .025;
const radians = Math.PI / 180;

function pinPath(path, inner) {
  if (inner) {
    path.moveTo(0, -.88);
    path.bezierCurveTo(-.28, -.64, -.68, -.21, -.68, .26);
    path.bezierCurveTo(-.68, .64, -.38, .94, 0, .94);
    path.bezierCurveTo(.38, .94, .68, .64, .68, .26);
    path.bezierCurveTo(.68, -.21, .28, -.64, 0, -.88);
  } else {
    path.moveTo(-.08, -1.12);
    path.bezierCurveTo(-.35, -.91, -.89, -.39, -.89, .26);
    path.bezierCurveTo(-.89, .76, -.50, 1.15, 0, 1.15);
    path.bezierCurveTo(.50, 1.15, .89, .76, .89, .26);
    path.bezierCurveTo(.89, -.39, .35, -.91, .08, -1.12);
    path.quadraticCurveTo(0, -1.18, -.08, -1.12);
  }
  path.closePath();
  return path;
}

function pinShapes() {
  const outline = pinPath(new Shape(), false);
  outline.holes.push(pinPath(new Path(), true));
  const dot = new Shape().absarc(0, .28, .345, 0, Math.PI * 2);
  dot.holes.push(new Path().absarc(0, .28, .155, 0, Math.PI * 2, true));
  return [outline, dot];
}

function makeHalo(transparent) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(48, 48, 0, 48, 48, 48);
  gradient.addColorStop(0, 'rgba(255,255,255,.76)');
  gradient.addColorStop(.48, 'rgba(255,255,255,.23)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 96, 96);
  const halo = new Sprite(new SpriteMaterial({
    map: new CanvasTexture(canvas), transparent: true, blending: transparent ? NormalBlending : AdditiveBlending,
    depthWrite: false, toneMapped: false
  }));
  halo.position.z = -.19;
  halo.renderOrder = -1;
  halo.scale.set(4.25, 4.8, 1);
  return halo;
}

function makeSvgWalls(canvas, width, height) {
  const profile = document.createElement('canvas');
  const scale = Math.min(1, 192 / Math.max(canvas.width, canvas.height));
  profile.width = Math.max(1, Math.round(canvas.width * scale));
  profile.height = Math.max(1, Math.round(canvas.height * scale));
  const context = profile.getContext('2d');
  context.drawImage(canvas, 0, 0, profile.width, profile.height);
  const edges = svgSideWalls(context.getImageData(0, 0, profile.width, profile.height), width, height);
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(edges.positions, 3))
    .setAttribute('color', new Float32BufferAttribute(edges.colors, 3));
}

export function createArrivalMarker(transparent = false) {
  const root = new Group();
  const content = new Group();
  const icon = new Group();
  root.add(content);
  content.add(icon);
  const face = new MeshBasicMaterial({toneMapped: false, transparent: true});
  const bevel = new MeshBasicMaterial({toneMapped: false, transparent: true});
  const pin = new Mesh(new ExtrudeGeometry(pinShapes(), {
    depth: pinDepth, bevelEnabled: true, bevelThickness, bevelSize: .022,
    bevelSegments: 3, curveSegments: 28
  }), [face, bevel]);
  pin.geometry.translate(0, 0, -pinDepth / 2);
  icon.add(pin);

  const svg = new Group();
  svg.visible = false;
  icon.add(svg);
  const capGeometry = new PlaneGeometry(1, 1);
  const front = new Mesh(capGeometry, new MeshBasicMaterial({
    transparent: true, toneMapped: false, alphaTest: .01
  }));
  const back = new Mesh(capGeometry, front.material.clone());
  back.material.side = BackSide;
  const walls = new Mesh(new BufferGeometry(), new MeshBasicMaterial({
    side: DoubleSide, transparent: true, toneMapped: false
  }));
  const caps = [front, back];
  for (const cap of caps) cap.renderOrder = 1;
  svg.add(walls, ...caps);
  const halo = makeHalo(transparent);
  content.add(halo);
  const tint = new Color(arrivalColor);
  let custom;
  let depthColor;
  let originalColor = false;

  function syncColor() {
    face.color.copy(tint);
    if (depthColor) bevel.color.set(depthColor);
    else bevel.color.copy(tint).multiplyScalar(sideShade);
    for (const {material} of caps) {
      if (originalColor) material.color.set(0xffffff);
      else material.color.copy(tint);
      const map = custom?.[originalColor ? 'original' : 'mask'] ?? null;
      if (Boolean(material.map) !== Boolean(map)) material.needsUpdate = true;
      material.map = map;
    }
    const {material} = walls;
    const useSvgColors = originalColor && !depthColor;
    if (material.vertexColors !== useSvgColors) {
      material.vertexColors = useSvgColors;
      material.needsUpdate = true;
    }
    if (useSvgColors) material.color.setScalar(sideShade);
    else material.color.copy(bevel.color);
  }

  return {
    root,
    setColor(color, preserveColor, glowColor, sideColor) {
      depthColor = sideColor;
      tint.set(color);
      halo.material.color.set(glowColor ?? color);
      originalColor = preserveColor;
      syncColor();
    },
    setIcon(picture) {
      custom?.original.dispose();
      custom?.mask.dispose();
      walls.geometry.dispose();
      walls.geometry = new BufferGeometry();
      custom = null;
      if (picture) {
        const original = new CanvasTexture(picture.canvas);
        original.colorSpace = SRGBColorSpace;
        custom = {original, mask: new CanvasTexture(picture.mask)};
        const scale = 2.3 / Math.max(picture.canvas.width, picture.canvas.height);
        const width = picture.canvas.width * scale, height = picture.canvas.height * scale;
        for (const cap of caps) cap.scale.set(width, height, 1);
        walls.geometry = makeSvgWalls(picture.canvas, width, height);
      }
      pin.visible = !custom;
      svg.visible = Boolean(custom);
      syncColor();
    },
    draw({pulse, bounce, confirmation}, {size, side, rotationX, rotationY, rotation, thickness, steadyGlow}) {
      content.position.y = 2.12 + bounce;
      const scale = size / 100;
      const depth = thickness / scale;
      content.scale.setScalar(scale);
      content.rotation.set(-.025, side === 'left' ? -.11 : .11, 0);
      icon.rotation.set(rotationX * radians, rotationY * radians, -rotation * radians);
      pin.scale.z = Math.max(.0001, depth) / arrivalThickness;
      front.position.z = depth / 2;
      back.position.z = -depth / 2;
      walls.visible = thickness > 0;
      walls.scale.z = Math.max(.0001, depth);
      const opacity = steadyGlow ? 1 : .71 + .29 * pulse + .26 * confirmation;
      face.opacity = bevel.opacity = front.material.opacity = back.material.opacity = walls.material.opacity = opacity;
      halo.material.opacity = steadyGlow ? .42 : .12 + .30 * pulse + .05 * confirmation;
    }
  };
}
