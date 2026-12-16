import {arrivalColor, arrivalThickness, defaultDepthColor, createArrivalMarker} from './arrival-marker.mjs';
import {bindArrivalSettings} from './arrival-settings.mjs';
import {sampleArrival} from './arrival-motion.mjs';
import {bindHudRangeNumber} from './hud-range.mjs';
import {hudPreferences} from './hud-storage.mjs';
import {carpetRoute, createCarpetTrip} from './hud-carpet-trip.mjs';

const get = id => document.getElementById(id);
const key = 'arrival-icon-v2';
function storedIcon() {
  try { return JSON.parse(hudPreferences.getItem(key)) ?? JSON.parse(hudPreferences.getItem('arrival-icon-v1')); }
  catch { return null; }
}

export function initCarpetControls(world) {
  const marker = createArrivalMarker(true);
  marker.root.visible = false;
  world.scene.add(marker.root);
  const settings = world.hudSettings;
  const playback = () => world.hudPlayback;
  const draw = () => {
    if (world.state && !world.suspended && settings.preset === 'carpet') world.renderFrame();
  };
  function restart() {
    playback()?.reset({render: false});
    draw();
    world.hudSaveScene?.();
    world.hudRefreshPlayback?.();
  }
  const editor = bindArrivalSettings({
    saved: storedIcon(), arrivalColor, arrivalThickness, defaultDepthColor, draw, seek: restart,
    setIcon: picture => marker.setIcon(picture),
    setAppearance: a => marker.setColor(a.color, a.originalColor, a.glowColor, a.depthColor),
    save() {
      try { hudPreferences.setItem(key, JSON.stringify({...storedIcon(), appearance: editor.appearance})); } catch {}
    }
  });
  const time = get('carpet-time');
  const syncTime = bindHudRangeNumber(time);
  const stop = get('carpet-stop');
  const syncStop = bindHudRangeNumber(stop);
  const change = get('carpet-change');
  const arrive = get('carpet-arrive');
  const icon = get('carpet-icon');
  const directions = [...document.querySelectorAll('[data-carpet-direction]')];
  const beamOnly = get('hud-beam-only');
  beamOnly.addEventListener('change', () => {
    const guidance = get('road-guidance');
    if (beamOnly.checked && !guidance.checked) guidance.click();
    icon.disabled = beamOnly.checked;
  });
  document.addEventListener('change', event => {
    if (event.target.id === 'road-guidance' && !event.target.checked && beamOnly.checked) beamOnly.click();
  });
  change.onchange = () => {
    settings.route.change = change.checked;
    restart();
  };
  arrive.onchange = () => {
    settings.route.arrive = arrive.checked;
    restart();
  };
  icon.onchange = () => {
    settings.route.icon = icon.checked;
    if (icon.checked) settings.beamOnly = get('hud-beam-only').checked = false;
    draw();
    world.hudSaveScene?.();
  };
  stop.oninput = () => {
    settings.route.stop = stop.valueAsNumber;
    restart();
  };
  for (const button of directions) button.onclick = () => {
    settings.route.direction = button.dataset.carpetDirection;
    restart();
  };
  time.oninput = () => {
    const ms = time.valueAsNumber * 1000;
    const player = playback();
    if (!player.active) player.play(world.hudCarpetJunction ? 'junction' : 'elevated');
    player.seek(ms);
  };

  function sync(scene, state, ready) {
    const active = scene === 'elevated' || state.carpetJunction;
    for (const id of ['carpet-marker', 'carpet-route', 'carpet-timeline']) get(id).hidden = !active;
    if (!active || !world.state || !world.hudArrival || (state.carpetJunction && !world.junctionDimensions)) return;
    const route = settings.route;
    const plan = carpetRoute(world, playback()?.basePose?.carPosition ?? world.car.position);
    change.closest('label').hidden = scene !== 'elevated';
    change.checked = route.change;
    arrive.checked = route.arrive;
    icon.checked = route.icon;
    get('carpet-direction').hidden = !route.change || scene !== 'elevated';
    for (const button of directions) {
      button.disabled = !ready || (button.dataset.carpetDirection === 'left' ? plan.from === 0 : plan.from === 2);
      button.setAttribute('aria-pressed', String(button.dataset.carpetDirection === plan.direction));
    }
    for (const input of [time, change, arrive, icon, stop]) input.disabled = !ready;
    icon.disabled = !ready || settings.beamOnly;
    time.max = state.durationMs / 1000;
    time.value = state.elapsedMs / 1000;
    time.style.setProperty('--range-fill', (state.progress * 100) + '%');
    syncTime();
    stop.max = Math.min(30, editor.appearance.startDistance - 1);
    stop.value = plan.stop;
    stop.style.setProperty('--range-fill', ((stop.valueAsNumber - stop.min) / (stop.max - stop.min) * 100) + '%');
    syncStop();
    get('arrival-start-distance').closest('label').querySelector('span').textContent =
      state.carpetJunction ? '转弯后图标距离' : '图标起始距离';
    const status = get('carpet-status');
    const remaining = state.durationMs - state.elapsedMs;
    const trip = route.arrive ? createCarpetTrip(world, playback()?.basePose ?? {carPosition: world.car.position}) : null;
    const label = remaining <= 2000 ? '已到达' : trip && state.elapsedMs >= trip.arrival.brakeAt * 1000 ? '减速靠近目的地' : '驶向目的地';
    const adjusted = plan.approach + plan.stop > editor.appearance.startDistance;
    const text = route.arrive || route.icon ? (route.arrive ? label + ' · ' : '') +
      (adjusted ? '已预留行驶空间，' : '') + (state.carpetJunction ? '转弯后 ' : '起始距离 ') + (plan.approach + plan.stop) + ' 米' : '';
    if (status.textContent !== text) status.textContent = text;
    status.hidden = !text;
  }

  function update() {
    const active = settings.preset === 'carpet' && (world.state?.id === '03' || world.hudCarpetJunction && world.junctionDimensions);
    marker.root.visible = false;
    world.hudArrivalRange = null;
    if (!active) return;
    const player = playback();
    const base = player?.basePose ?? {carPosition: world.car.position};
    const route = settings.route;
    const plan = carpetRoute(world, base.carPosition);
    const elapsed = player?.snapshot().elapsedMs ?? 0;
    const trip = route.arrive ? createCarpetTrip(world, base) : null;
    const stopMs = trip ? trip.durationMs - 2000 : Infinity;
    const remaining = stopMs - elapsed;
    if (trip) {
      const distance = world.roadGuidePath?.arrivalTravel ?? 0;
      world.hudArrivalRange = {far: Math.max(0, plan.distance + plan.stop - distance),
        opacity: Math.min(1, Math.max(0, 1 + remaining / 700))};
    }
    if (!route.icon && !['icon', 'both'].includes(world.hudExportLayer)) return;
    const frame = sampleArrival(elapsed, false, editor.appearance, stopMs);
    marker.root.position.set(...plan.marker);
    marker.root.rotation.y = plan.rightTurn ? -Math.PI / 2 : 0;
    marker.root.visible = true;
    marker.draw(frame, editor.appearance);
  }
  editor.restore();
  return {root: marker.root, appearance: editor.appearance, sync, update};
}
