import {
  AdditiveBlending, CanvasTexture, Color, DoubleSide, ExtrudeGeometry, Group, Mesh,
  MeshBasicMaterial, Path, PlaneGeometry, Shape, Sprite, SpriteMaterial, SRGBColorSpace
} from 'three';

export const arrivalColor = '#1ecfff';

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

function makeHalo() {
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
    map: new CanvasTexture(canvas), transparent: true, blending: AdditiveBlending,
    depthWrite: false, toneMapped: false
  }));
  halo.position.z = -.19;
  halo.renderOrder = -1;
  halo.scale.set(4.25, 4.8, 1);
  return halo;
}

export function createArrivalMarker() {
  const root = new Group();
  const content = new Group();
  root.add(content);
  const face = new MeshBasicMaterial({toneMapped: false, transparent: true});
  const bevel = new MeshBasicMaterial({toneMapped: false, transparent: true});
  const pin = new Mesh(new ExtrudeGeometry(pinShapes(), {
    depth: .11, bevelEnabled: true, bevelThickness: .025, bevelSize: .022,
    bevelSegments: 3, curveSegments: 28
  }), [face, bevel]);
  pin.position.z = -.055;
  content.add(pin);

  const image = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({
    side: DoubleSide, transparent: true, toneMapped: false, depthWrite: false,
    alphaTest: .01, visible: false
  }));
  image.renderOrder = 1;
  content.add(image);
  const halo = makeHalo();
  content.add(halo);
  const tint = new Color(arrivalColor);
  let custom;
  let originalColor = false;

  function syncColor() {
    face.color.copy(tint);
    bevel.color.copy(tint).multiplyScalar(.59);
    if (originalColor) image.material.color.set(0xffffff);
    else image.material.color.copy(tint);
    image.material.map = custom?.[originalColor ? 'original' : 'mask'] ?? null;
    image.material.needsUpdate = true;
  }

  return {
    root,
    setColor(color, preserveColor, glowColor) {
      tint.set(color);
      halo.material.color.set(glowColor ?? color);
      originalColor = preserveColor;
      syncColor();
    },
    setIcon(picture) {
      custom?.original.dispose();
      custom?.mask.dispose();
      custom = null;
      if (picture) {
        const original = new CanvasTexture(picture.canvas);
        original.colorSpace = SRGBColorSpace;
        custom = {original, mask: new CanvasTexture(picture.mask)};
        const scale = 2.3 / Math.max(picture.canvas.width, picture.canvas.height);
        image.scale.set(picture.canvas.width * scale, picture.canvas.height * scale, 1);
      }
      pin.visible = !custom;
      image.material.visible = Boolean(custom);
      syncColor();
    },
    draw({pulse, bounce, confirmation}, size, side, rotation) {
      content.position.y = 2.12 + bounce;
      content.scale.setScalar(size);
      content.rotation.set(-.025, side === 'left' ? -.11 : .11, -rotation * Math.PI / 180);
      face.opacity = image.material.opacity = .71 + .29 * pulse + .26 * confirmation;
      bevel.opacity = face.opacity;
      halo.material.opacity = .12 + .30 * pulse + .05 * confirmation;
    }
  };
}
