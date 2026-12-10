const models = document.getElementById('scenes');
const count = document.getElementById('scene-count');
const index = document.getElementById('scene-index');
const scenes = Array.from(models.querySelectorAll('.scene'));
count.textContent = scenes.length + ' 个场景';
count.hidden = false;

const stageWidth = 1040;
const stageHeight = 548;
const tileWidth = 282;
const gap = 24;
const stepX = (tileWidth + gap)/2;
const stepY = stepX/Math.sqrt(3);
// The front corner [2,2] is reserved. Bounds use the original 864 × 540 cutouts.
const pieces = {
  tidal: {
    cell:[2,0], bounds:[146,717,512], frontX:374,
    hit:'14% 70%, 15% 51%, 20% 40%, 42% 19%, 61% 5%, 84% 46%, 85% 60%, 43% 98%'
  },
  jacaranda: {
    cell:[1,1], bounds:[136,727,514],
    hit:'14% 60%, 23% 34%, 50% 5%, 74% 14%, 85% 25%, 87% 62%, 50% 98%, 14% 64%'
  },
  sakura: {
    cell:[0,2], bounds:[155,708,505],
    hit:'16% 32%, 28% 11%, 55% 0%, 63% 0%, 85% 56%, 85% 66%, 50% 96%, 16% 66%'
  },
  zhongshan: {
    cell:[0,1], bounds:[66,797,508],
    hit:'5% 50%, 48% 8%, 55% 10%, 95% 48%, 95% 59%, 50% 98%, 5% 58%'
  },
  yoru: {
    cell:[1,2], bounds:[103,760,500],
    hit:'10% 53%, 15% 24%, 45% 1%, 49% 0%, 91% 53%, 90% 62%, 50% 95%, 10% 60%'
  },
  railway: {
    cell:[1,0], bounds:[43,820,508],
    hit:'4% 50%, 50% 8%, 96% 50%, 96% 55%, 50% 96%, 4% 55%'
  },
  construction: {
    cell:[2,1], bounds:[68,795,508],
    hit:'5% 52%, 50% 11%, 95% 52%, 95% 57%, 50% 97%, 5% 58%'
  },
  quidditch: {
    cell:[0,0], bounds:[123,777,464],
    hit:'13% 49%, 36% 18%, 46% 0%, 51% 2%, 66% 16%, 91% 45%, 91% 54%, 51% 88%, 13% 55%'
  }
};

if (scenes.every(scene => pieces[scene.dataset.model])) {
  for (const scene of scenes) {
    const {cell:[column,row],bounds:[left,right,bottom],frontX=(left+right)/2,hit} = pieces[scene.dataset.model];
    const x = stageWidth/2+(column-row)*stepX;
    const y = 224+(column+row)*stepY;
    const depth = (column+row)*3+column;
    const scale = tileWidth/(right-left);
    const slot = scene.parentElement;
    slot.dataset.cell = column+','+row;
    slot.style.setProperty('--piece-left', (x-frontX*scale)/stageWidth*100+'%');
    slot.style.setProperty('--piece-top', (y-bottom*scale)/stageHeight*100+'%');
    slot.style.setProperty('--piece-width', 864*scale/stageWidth*100+'%');
    slot.style.setProperty('--depth', depth);
    slot.style.setProperty('--hit', 'polygon('+hit+')');

    const link = document.createElement('a');
    link.href = scene.getAttribute('href');
    link.textContent = scene.querySelector('h2').textContent;
    link.addEventListener('pointerenter', () => slot.classList.add('is-lifted'));
    link.addEventListener('pointerleave', () => slot.classList.remove('is-lifted'));
    link.addEventListener('focus', () => slot.classList.add('is-lifted'));
    link.addEventListener('blur', () => slot.classList.remove('is-lifted'));
    index.append(link);
  }
  models.style.setProperty('--stage-aspect', stageWidth+'/'+stageHeight);
  models.classList.add('is-stacked');
  index.hidden = false;
}
