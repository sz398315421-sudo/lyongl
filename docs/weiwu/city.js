const list = document.querySelector('#scenes');
const index = document.querySelector('#scene-index');
const count = document.querySelector('#scene-count');
count.textContent = String(list.children.length);
count.hidden = false;
document.querySelector('.index-link').addEventListener('click', () => { index.open = true; });

const stage = document.querySelector('.city-scroll');
const ctx = stage.querySelector('canvas').getContext('2d');
const landmarks = stage.querySelector('.landmarks');
const places = {
  zhongshan: [20,-25,27], railway: [31,3,27], sakura: [-5,-28,24],
  jacaranda: [5,-3,26], construction: [12,27,25], tidal: [-31,-10,30], yoru: [-21,23,25]
};
const project = (x, z, h = 0) => [640 + (x + z) * 7.5, 368 + (z - x) * 4.33 - h * 8.66];

function shape(points, color) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function tile(x, z, width, depth, color, top = 0) {
  shape([project(x,z,top),project(x+width,z,top),project(x+width,z+depth,top),project(x,z+depth,top)],color);
}

function block(x, z, width, depth, top, colors, base = 0) {
  shape([project(x,z,base),project(x,z+depth,base),project(x,z+depth,top),project(x,z,top)],colors[1]);
  shape([project(x,z+depth,base),project(x+width,z+depth,base),project(x+width,z+depth,top),project(x,z+depth,top)],colors[2]);
  tile(x,z,width,depth,colors[0],top);
}

function street(axis, p, width) {
  const road = '#777c70';
  if (axis === 'x') {
    tile(-42,p-width/2,84,width,road);
    for (let x=-40; x<40; x+=3) tile(x,p-.065,1.3,.13,'#dad1af',.02);
  } else {
    tile(p-width/2,-39,width,78,road);
    for (let z=-38; z<39; z+=3) tile(p-.065,z,.13,1.3,'#dad1af',.02);
  }
}

function drawCity() {
  block(-42,-39,84,78,0,['#c8cca9','#a29373','#958365'],-2.7);
  tile(-41,-38,82,76,'#babe94',.02);
  tile(-42,-39,13,78,'#719d9e',.04);
  for (let z=-38; z<39; z+=3.6) {
    const x=-40 + 2.2 * (1 + Math.sin(z * 9));
    tile(x,z,2.2,.13,'#a3bab0',.05);
  }
  tile(-29,-39,1.0,78,'#e2d6b8',.06);
  for (const [x,z,w,d] of [[-26,-30,19,17],[-24,-8,18,17],[-22,18,16,15],[1,0,14,17],[18,-31,18,14],[24,19,11,13]]) {
    tile(x,z,w,d,'#d0ccb0',.07);
    tile(x+.6,z+.6,w-1.2,d-1.2,'#d9d3b8',.08);
  }
  street('x',-13,2.9);
  street('x',13,3.4);
  street('z',-11,3.1);
  street('z',19,3.2);
  tile(15,-39,1.5,78,'#8c7764',.07);
  for (let z=-38; z<39; z+=1.35) tile(14.92,z,1.66,.24,'#a49178',.12);
  for (const x of [15.16,16.2]) tile(x,-39,.12,78,'#ddd3c1',.19);

  const trees = [[-25,-38],[-24,-34],[-25,-29],[-23,-16],[-24,1],[-24,5],[-25,23],[-25,29],[-25,34],[-16,-34],[-15,4],[-16,33],[-8,11],[-4,11],[1,35],[6,33],[7,-35],[9,-31],[9,-20],[17,-27],[19,-24],[20,-20],[23,17],[30,-35],[34,-35],[36,4],[39,0],[40,12],[40,28]];
  trees.sort((a,b) => (a[1]-a[0])-(b[1]-b[0]));
  for (const [x,z] of trees) {
    const [px,py] = project(x,z);
    const [, crown] = project(x,z,1.3);
    ctx.fillStyle = '#7d6b51';
    ctx.fillRect(px-1, crown, 2, py-crown);
    ctx.beginPath();
    ctx.ellipse(px, crown-2, 7.2, 9.5, -.35, 0, Math.PI*2);
    ctx.fillStyle = '#6e875f';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(px-2, crown-5, 4, 6, -.35, 0, Math.PI*2);
    ctx.fillStyle = '#92a779';
    ctx.fill();
  }
  const homes = [[-22,-24,3,2,1.6],[-19,-25,2,2,1.9],[-16,-25,1.9,3,2.1],[-16,30,3,2,1.65],[-12,-34,2,3,2.8],[3,16,3,2,2.4],[7,16,3,2,2.1],[25,32,4,3,2.4],[30,31,3,3,2.9],[33,28,3,2,1.8],[36,-17,3,3,2.1]];
  homes.sort((a,b) => (a[1]-a[0])-(b[1]-b[0]));
  for (const [x,z,w,d,h] of homes) {
    block(x,z,w,d,h,['#ded5bc','#b4a693','#a1927f']);
    block(x-.14,z-.14,w+.28,d+.28,h+.33,['#9a7963','#805f50','#795b4d'],h);
  }
}

if (ctx) {
  drawCity();
  for (const card of list.querySelectorAll('.scene')) {
    const slug = card.querySelector('h2').id.replace(/-title$/, '');
    const place = places[slug];
    if (!place) continue;
    const [x,z,width] = place;
    const [left,top] = project(x,z,3.2);
    const link = document.createElement('a');
    link.className = 'landmark';
    link.dataset.place = slug;
    link.href = card.getAttribute('href');
    link.style.setProperty('--x', (left/1280*100) + '%');
    link.style.setProperty('--y', (top/760*100) + '%');
    link.style.setProperty('--width', width + '%');
    link.style.setProperty('--depth', Math.round(top));
    const image = new Image();
    image.src = card.querySelector('img').src.replace('/images/', '/images/map-');
    image.alt = '';
    image.width = 864;
    image.height = 540;
    const title = document.createElement('span');
    title.textContent = card.querySelector('h2').textContent;
    link.append(image,title);
    landmarks.append(link);
  }
  if (landmarks.children.length) {
    stage.hidden = false;
    index.open = false;
    stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
  }
}
