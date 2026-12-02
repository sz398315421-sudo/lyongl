const list = document.querySelector('#scenes');
const index = document.querySelector('#scene-index');
const count = document.querySelector('#scene-count');
count.textContent = String(list.children.length);
count.hidden = false;
document.querySelector('.index-link').addEventListener('click', () => { index.open = true; });

const stage = document.querySelector('.city-landscape');
const terrain = stage.querySelector('.terrain');
const ctx = terrain.getContext('2d');
const foreground = stage.querySelector('.greenery').getContext('2d');
const landmarks = stage.querySelector('.landmarks');
// The seven renders use the same isometric projection.
const places = {
  zhongshan: [19,-23,28], railway: [29,3,28], sakura: [-5,-26,25],
  jacaranda: [5,-1,27], construction: [10,24,27], tidal: [-29,-12,31], yoru: [-21,16,27]
};
const project = (x,z,h=0) => [640+(x+z)*7.5,368+(z-x)*4.33-h*8.66];

function fill(context, outline, color) {
  context.fillStyle = color;
  context.fill(new Path2D(outline));
}

function stroke(context, path, color, width, dash = []) {
  context.save();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = color;
  context.lineWidth = width;
  context.setLineDash(dash);
  context.stroke(new Path2D(path));
  context.restore();
}

function gradient(context, from, to, stops) {
  const color = context.createLinearGradient(...from, ...to);
  for (const [position,tone] of stops) color.addColorStop(position,tone);
  return color;
}

let seed = 2087;
function random() {
  seed = (seed*1664525+1013904223) >>> 0;
  return seed/4294967296;
}

function oval(context, x, y, rx, ry, color, angle = 0) {
  context.beginPath();
  context.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
  context.fillStyle = color;
  context.fill();
}

function grove(context, x, y, width, height, count, size = 1) {
  const trees = Array.from({length:count}, () => {
    const angle = random()*Math.PI*2;
    const radius = Math.sqrt(random());
    return [x+Math.cos(angle)*width*radius,y+Math.sin(angle)*height*radius,size*(.65+random()*.58)];
  }).sort((a,b) => a[1]-b[1]);
  const tones = ['#779168','#899b67','#6b885f','#a0aa75'];
  for (const [left,top,scale] of trees) {
    const crown = tones[Math.floor(random()*tones.length)];
    oval(context,left+2*scale,top+.5*scale,5.3*scale,2.25*scale,'#3f524428',-.28);
    stroke(context,'M '+left+' '+top+' l .4 '+(-5.4*scale),'#837258',1.15*scale);
    oval(context,left,top-5.35*scale,3.75*scale,5.25*scale,crown,-.28);
    oval(context,left-1.25*scale,top-7.15*scale,2.15*scale,3.05*scale,'#dce4a654',-.35);
  }
}

function road(path, lanes = false) {
  stroke(ctx,path,'#737c6666',lanes ? 20 : 11);
  stroke(ctx,path,lanes ? '#8a9180' : '#ded3ad',lanes ? 16 : 7);
  if (lanes) stroke(ctx,path,'#dddaca',1,[5,8]);
}

function drawLandscape() {
  const water = gradient(ctx,[490,404],[376,640],[[0,'#77aaa6'],[.64,'#a5c9c1'],[1,'#cde2d900']]);
  fill(ctx,'M 824 389 C 758 442 679 491 601 520 C 564 567 474 615 378 628 C 266 646 164 605 132 553 C 101 503 132 463 195 431 C 340 375 615 370 824 389 Z',water);

  const coast = 'M 137 443 C 132 424 166 410 191 391 C 220 370 213 352 265 329 C 303 310 300 270 342 239 C 398 195 454 196 475 160 C 494 124 530 102 574 91 C 615 80 642 62 680 72 C 726 93 740 115 787 127 C 857 137 872 157 910 175 C 954 198 988 194 1035 227 C 1088 264 1094 284 1120 316 C 1148 352 1136 380 1124 406 C 1122 428 1104 452 1074 471 C 1048 496 1032 516 984 522 C 946 529 927 545 885 554 C 827 565 788 594 739 592 C 683 591 668 575 624 578 C 583 581 550 570 540 543 C 524 522 483 529 451 518 C 413 504 366 525 335 509 C 309 497 282 512 255 498 C 230 482 187 491 163 470 Z';
  ctx.save();
  ctx.shadowColor = '#879c7432';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 4;
  fill(ctx,coast,gradient(ctx,[544,85],[663,589],[[0,'#dce1cb'],[.36,'#c6cfad'],[.76,'#bac49f'],[1,'#cad0a9']]));
  ctx.restore();

  ctx.save();
  ctx.clip(new Path2D(coast));
  const meadows = [
    ['M 140 448 Q 216 396 305 362 T 517 348 Q 438 371 400 430 Q 355 466 242 498 Z','#bec8a5'],
    ['M 444 186 Q 540 106 659 115 T 846 171 Q 797 204 673 214 T 478 225 Z','#bdcaad'],
    ['M 635 258 Q 763 184 862 171 T 1099 261 Q 1004 280 921 298 T 662 314 Z','#c2cba5'],
    ['M 667 431 Q 841 385 1016 325 L 1128 384 Q 1069 463 969 483 T 851 541 L 734 550 Z','#c5cbaa'],
    ['M 491 483 Q 547 433 640 439 T 786 518 Q 742 572 656 582 T 477 534 Z','#aebb96']
  ];
  for (const [outline,tone] of meadows) fill(ctx,outline,tone);
  for (let i=0;i<8500;i++) {
    const x=128+random()*1018,y=71+random()*523;
    const shade = i%3 ? '#f9edbd24' : '#58755318';
    oval(ctx,x,y,.5+random()*1.15,.35+random()*.48,shade);
  }
  ctx.restore();

  const river = 'M 928 267 C 944 299 924 324 901 345 C 877 366 847 365 799 387 C 747 412 731 430 671 443 C 613 458 559 460 519 479 C 475 500 419 529 337 542';
  stroke(ctx,river,gradient(ctx,[921,265],[351,549],[[0,'#d4d9b0'],[.8,'#d4d9b0'],[1,'#d4d9b000']]),50);
  stroke(ctx,river,gradient(ctx,[921,265],[351,549],[[0,'#809e89'],[.8,'#809e89'],[1,'#809e8900']]),43);
  stroke(ctx,river,gradient(ctx,[921,265],[351,549],[[0,'#50999b'],[.64,'#7bb2ab'],[1,'#a2c8bd00']]),37);
  stroke(ctx,'M 924 280 C 934 312 907 335 885 350 M 850 363 C 806 379 785 391 751 413 M 719 426 C 672 448 609 450 573 462 M 550 468 C 496 489 474 511 426 524','#deeee479',1.4,[11,12]);
  for (let i=0;i<74;i++) {
    const x=154+random()*395,y=496+random()*100;
    if (y < 613-Math.abs(x-337)*.29 && y > 491+Math.max(x-369,0)*.38) {
      stroke(ctx,'M '+x+' '+y+' l '+(4+random()*19)+' -2','#eff9e98c',.7);
    }
  }

  road('M 353 297 Q 419 328 456 355 Q 486 377 550 383 Q 611 386 649 421 Q 686 460 722 477 L 765 511',true);
  road('M 989 322 Q 941 351 914 367 L 848 401 Q 796 430 751 446 L 695 478 Q 648 512 613 539 L 564 561',true);
  road('M 621 245 Q 575 272 562 300 Q 560 329 536 355 L 511 379');
  road('M 453 387 L 427 400 Q 385 409 352 440 L 317 467');
  road('M 1024 388 Q 1078 394 1062 423 Q 1050 448 1011 457');

  const rail = 'M 847 214 Q 811 241 796 271 Q 778 305 731 329 L 642 378 Q 598 405 553 411 L 456 425 Q 425 429 386 448';
  stroke(ctx,rail,'#b8af8e',11);
  stroke(ctx,rail,'#786853',8,[1,4]);
  stroke(ctx,rail,'#575d52',5.2);
  stroke(ctx,rail,'#b8af93',2.8);

  for (const [x,y,rx,ry,count,scale] of [
    [493,190,45,19,34,.9],[651,105,39,12,29,.9],[750,147,31,13,22,.85],
    [285,350,40,19,23,.85],[556,323,36,16,26,.85],[1004,289,41,17,33,.88],
    [1064,350,32,16,27,.9],[1045,464,35,16,28,.81],[886,521,31,13,27,.9],
    [796,543,35,13,29,.85],[528,507,31,14,22,.9],[225,418,26,16,24,.85]
  ]) grove(ctx,x,y,rx,ry,count,scale);

  // Smaller foreground groves soften the joins between the renders.
  for (const [x,y,rx,ry,count,scale] of [
    [480,321,19,9,13,.78],[488,261,20,7,13,.9],[546,258,27,9,18,.88],
    [739,252,28,7,16,.8],[816,308,22,8,13,.73],[996,296,21,9,14,.9],
    [787,351,17,6,10,.8],[763,417,23,6,13,.8],[817,465,22,8,14,.84],
    [979,488,21,8,13,.91],[711,547,24,8,15,.85],[524,511,24,8,15,.88],
    [445,497,21,6,15,.74],[283,481,20,7,12,.79]
  ]) grove(foreground,x,y,rx,ry,count,scale);
}

if (ctx && foreground) {
  drawLandscape();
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
    const imageHeight = width/100*terrain.width*540/864;
    link.style.setProperty('--x', (left/terrain.width*100-width/2) + '%');
    link.style.setProperty('--y', ((top-imageHeight/2)/terrain.height*100) + '%');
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
  }
}
