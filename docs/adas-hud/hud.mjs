import {createHudProjectControls} from './hud-project-controls.mjs?v=2';

const canvas = document.getElementById('scene-canvas');
const immersive = document.getElementById('hud-immersive');
const dialog = document.getElementById('hud-immersive-dialog');
const scenePicker = document.getElementById('scene-picker');
const sceneMenu = document.getElementById('mobile-scene-menu');
const inspector = document.querySelector('.preview-settings');
const sceneOptions = inspector.querySelector('.scene-options');
const vehicleDock = document.getElementById('hud-vehicle-dock');
const sidebar = vehicleDock.parentElement;
const mobile = matchMedia('(max-width: 760px)');
let placeholder;

document.getElementById('hud-scene-basics').append(sceneOptions);

function placeVehicleDock() {
  (mobile.matches ? sceneMenu.querySelector('.mobile-menu-content') : sidebar).append(vehicleDock);
}

function dockVehicle() {
  const vehicle = sceneOptions.querySelector('.vehicle-entry');
  const trigger = vehicle.querySelector('#vehicle-picker-trigger');
  const label = vehicle.querySelector('.vehicle-entry-label');
  const name = document.getElementById('vehicle-current');
  const caption = document.createElement('span');
  caption.className = 'hud-vehicle-caption';
  caption.append(label, name);
  const thumbnail = document.createElement('img');
  thumbnail.className = 'hud-vehicle-thumbnail';
  thumbnail.alt = '';
  thumbnail.width = 44;
  thumbnail.height = 34;
  trigger.prepend(thumbnail, caption);
  vehicleDock.append(vehicle, createHudProjectControls());
  vehicleDock.hidden = false;
  placeVehicleDock();
  mobile.addEventListener('change', placeVehicleDock);

  function syncThumbnail() {
    const selected = document.querySelector('#vehicle-picker .vehicle-option[aria-pressed="true"]');
    const dark = document.documentElement.dataset.theme === 'dark';
    const image = selected?.querySelector(dark ? '.vehicle-picture-dark' : '.vehicle-picture');
    const source = image?.getAttribute('src') ?? `../adas/vehicle-previews/x6${dark ? '-dark' : ''}.png`;
    if (thumbnail.getAttribute('src') !== source) thumbnail.src = source;
  }
  const thumbnailObserver = new MutationObserver(syncThumbnail);
  thumbnailObserver.observe(name, {childList: true});
  thumbnailObserver.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  syncThumbnail();
}

function groupInspectorControls() {
  const driving = document.getElementById('road-assist-control');
  const animation = document.getElementById('scene-animation-control');
  const traffic = document.getElementById('traffic-control');
  if (!driving || !animation || !traffic) return;
  inspectorObserver.disconnect();
  document.getElementById('road-assist-title').textContent = '行驶方向';
  const guidance = document.getElementById('road-guidance').closest('.switches');
  guidance.classList.add('hud-switches');
  document.getElementById('hud-guidance-actions').append(guidance);
  document.getElementById('hud-driving-actions').append(driving, animation);
  groupTrafficControls(traffic);
  dockVehicle();
}

function groupTrafficControls(traffic) {
  const title = traffic.querySelector('#traffic-title');
  title.className = 'hud-group-title';
  title.textContent = '交通流';
  const state = traffic.querySelector('#traffic-state');
  const toggle = traffic.querySelector('.traffic-toggle');
  toggle.classList.remove('traffic-toggle');
  const toggleLabel = toggle.querySelector('.sr-only');
  toggleLabel.className = 'setting-title';
  const switches = document.createElement('div');
  switches.className = 'switches hud-switches';
  switches.append(toggle);

  const detail = document.createElement('details');
  detail.className = 'hud-inspector-detail';
  detail.id = 'hud-traffic-details';
  detail.setAttribute('name', 'hud-inspector');
  const summary = document.createElement('summary');
  summary.textContent = '交通流参数';
  const settings = traffic.querySelector('#traffic-settings');
  detail.append(summary, settings);
  traffic.classList.add('hud-inspector-group');
  traffic.replaceChildren(title, switches, state, detail);
  inspector.querySelector('.hud-inspector-footer').before(traffic);
}

inspector.addEventListener('change', event => {
  if (event.target.checked !== false) return;
  const detailId = {
    'hud-camera': 'hud-camera-details',
    'traffic-enabled': 'hud-traffic-details'
  }[event.target.id];
  const detail = detailId && document.getElementById(detailId);
  if (detail) detail.open = false;
});

// The shared ADAS controls mount themselves while the renderer starts.
const inspectorObserver = new MutationObserver(groupInspectorControls);
inspectorObserver.observe(inspector, {childList: true, subtree: true});
groupInspectorControls();

sceneMenu.addEventListener('click', event => {
  if (event.target.closest('button[data-structure]') && scenePicker.getAttribute('aria-expanded') === 'true') {
    scenePicker.click();
  }
});

immersive.addEventListener('click', () => {
  if (placeholder) return;
  placeholder = document.createComment('HUD canvas');
  canvas.replaceWith(placeholder);
  dialog.append(canvas);
  dialog.showModal();
  document.documentElement.style.overflow = 'hidden';
});

dialog.addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  placeholder.replaceWith(canvas);
  placeholder = null;
  document.documentElement.style.overflow = '';
  immersive.focus({preventScroll: true});
});

function enablePreviewActions() {
  immersive.disabled = false;
}

window.addEventListener('studio:ready', enablePreviewActions);
if (document.getElementById('preview').dataset.vehicleReady === 'true') enablePreviewActions();

window.addEventListener('studio:error', () => {
  if (dialog.open) dialog.close();
  immersive.disabled = true;
});
