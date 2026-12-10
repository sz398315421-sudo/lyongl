import {setScreenFormat, sizeLabel} from '../adas/screen-format.js';
import {hudPreferences, readHudLastSettings, saveHudLastSettings} from './hud-storage.mjs';
import {createHudProjectControls} from './hud-project-controls.mjs?v=2';

export function initHudSubpageHeader(projectOptions) {
  const themeButton = document.getElementById('theme-toggle');
  const {dataset} = document.documentElement;
  const syncTheme = theme => {
    dataset.theme = theme;
    const dark = theme === 'dark';
    themeButton.title = dark ? '切换为浅色主题' : '切换为深色主题';
    themeButton.setAttribute('aria-label', themeButton.title);
    themeButton.setAttribute('aria-pressed', String(dark));
  };
  syncTheme(dataset.theme);
  themeButton.addEventListener('click', () => {
    const theme = dataset.theme === 'dark' ? 'light' : 'dark';
    syncTheme(theme);
    try { hudPreferences.setItem('sr-theme', theme); } catch {}
    // The HUD home page restores its last URL, including the theme.
    const saved = readHudLastSettings();
    if (saved) {
      const query = new URLSearchParams(saved.query);
      query.set('mode', theme);
      saveHudLastSettings(query.toString(), saved.controls);
    }
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    try {
      const theme = hudPreferences.getItem('sr-theme');
      if (theme === 'dark' || theme === 'light') syncTheme(theme);
    } catch {}
  });

  const picker = document.getElementById('scene-picker');
  const menu = document.getElementById('mobile-scene-menu');
  const nav = document.getElementById('scenes');
  const mobileNav = document.getElementById('mobile-scene-nav');
  const mobile = matchMedia('(max-width: 760px)');
  const projectControls = createHudProjectControls(projectOptions);
  const showMenu = open => {
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    menu.setAttribute('aria-hidden', String(!open));
    picker.setAttribute('aria-expanded', String(open));
    picker.setAttribute('aria-label', open ? '关闭场景菜单' : '选择场景');
  };
  const placeNavigation = () => {
    showMenu(false);
    (mobile.matches ? mobileNav : menu.parentElement).append(nav);
    (mobile.matches ? mobileNav.parentElement : menu.parentElement).append(projectControls);
  };
  picker.addEventListener('click', () => showMenu(menu.inert));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || menu.inert) return;
    showMenu(false);
    picker.focus();
  });
  mobile.addEventListener('change', placeNavigation);
  placeNavigation();
}

export function initHudSubpageFormats(dimensions, onChange, {storageKey, defaultFormat} = {}) {
  const formats = [...document.querySelectorAll('[data-screen-format]')];
  const group = formats[0].parentElement;
  const syncIndicator = () => {
    const active = formats.find(button => button.getAttribute('aria-pressed') === 'true');
    group.style.setProperty('--selection-x', `${active.offsetLeft}px`);
    group.style.setProperty('--selection-width', `${active.offsetWidth}px`);
  };
  const applyFormat = id => {
    const format = setScreenFormat(id);
    document.documentElement.style.setProperty('--screen-aspect', String(format.width / format.height));
    dimensions.textContent = sizeLabel();
    for (const item of formats) item.setAttribute('aria-pressed', String(item.dataset.screenFormat === format.id));
    syncIndicator();
    onChange(format);
    if (storageKey) {
      try { hudPreferences.setItem(storageKey, format.id); } catch {}
    }
  };
  for (const button of formats) button.addEventListener('click', () => applyFormat(button.dataset.screenFormat));
  new ResizeObserver(syncIndicator).observe(group);
  if (storageKey) {
    let saved;
    try { saved = hudPreferences.getItem(storageKey); } catch {}
    applyFormat(saved ?? defaultFormat);
  }
  return applyFormat;
}

export function initHudSubpageImmersive(canvas) {
  const button = document.getElementById('hud-immersive');
  const dialog = document.getElementById('hud-immersive-dialog');
  const placeholder = document.createComment('HUD canvas');
  button.addEventListener('click', () => {
    canvas.replaceWith(placeholder);
    dialog.append(canvas);
    dialog.showModal();
  });
  dialog.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    placeholder.replaceWith(canvas);
    button.focus({preventScroll: true});
  });
}
