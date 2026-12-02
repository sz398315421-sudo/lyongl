(() => {
  const body = document.body;
  const layout = document.getElementById('weiwu-layout');
  const scene = body.dataset.weiwuScene;
  const configurations = {
    'tidal-station': {
      root: '.stage', ready: '[data-view]', sound: '[data-sound]', quiet: '[data-quiet]', reset: '[data-view]',
      views: '#view-options', settings: '#scene-settings', clock: '.clock-panel',
      hide: '.stage-masthead,.scene-heading,.scene-tools',
      native: { view: '[data-view-menu]', settings: '[data-panel-button]' }
    },
    'jacaranda-stop': {
      root: '#experience', ready: '#reset', sound: '#sound', quiet: '#quiet', reset: '#reset',
      views: '.views,.toolbar-actions', settings: '.times', clock: '.time-panel',
      hide: '.masthead,.editorial,.toolbar,.views #reset'
    },
    'sakura-biyori': {
      root: '#garden', ready: '#reset', sound: '#sound', quiet: '#quiet', reset: '#reset',
      views: '', settings: '.presets', clock: '.time-panel',
      hide: '.masthead,.title-block,.scene-tools'
    },
    zhongshan: {
      root: '#folio', ready: '[data-action=reset]', sound: '[data-action=sound]', quiet: '[data-action=immersive]', reset: '[data-action=reset]',
      views: '.views,.tools,#guide,.playback', settings: '.conditions,[data-action=about]', clock: '.clock-control',
      hide: '.top,.intro,.bottom,.map-guide,.scene-hint,.tools [data-action=immersive],.tools [data-action=reset]'
    },
    'yoru-mart': {
      ready: '#view-reset', sound: '#sound', quiet: '#quiet', reset: '#view-reset',
      views: '#freeze', settings: '.rail', clock: '.time-control',
      hide: '.masthead,.title,.view-footer'
    },
    'living-construction': {
      root: '#app', ready: '#reset', sound: '#sound', quiet: '#immersive', reset: '#reset',
      views: '.camera-tools', settings: '.activities,#stage-description', clock: '.timeline',
      hide: '.masthead,.intro,.stage-scrim,.stage-tag,.live,.stage-controls,.hint'
    },
    'railway-desk': {
      ready: '[aria-label="回到全景"]', sound: '.global-tools [aria-pressed]', reset: '[aria-label="回到全景"]',
      views: '', settings: '', clock: '',
      hide: '.site-header,.intro,.stage-top,.stage-bottom,.workspace-foot'
    }
  };
  const config = configurations[scene];
  if (!layout || !config) return;
  const select = selector => selector ? document.querySelector(selector) : null;
  const ready = () => Boolean(select(config.ready));
  const createButton = (title, handler) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.addEventListener('click', handler);
    return button;
  };

  function mount() {
    const root = select(config.root);
    if (root) root.append(layout);
    const views = select('#weiwu-views');
    const settings = select('#weiwu-settings');
    const clock = select('#weiwu-clock');
    const viewButton = select('[data-weiwu-view]');
    const settingsButton = select('[data-weiwu-settings]');
    const soundButton = select('[data-weiwu-sound]');
    const quietButton = select('[data-weiwu-quiet]');
    const nativeSound = select(config.sound);
    const nativeQuiet = select(config.quiet);
    const nativeReset = select(config.reset);
    const viewNativeButton = select(config.native?.view);
    const settingsNativeButton = select(config.native?.settings);
    const viewNative = viewNativeButton && select(config.views);
    const settingsNative = settingsNativeButton && select(config.settings);

    for (const [selector, parent] of [[config.views, views], [config.settings, settings], [config.clock, clock]]) {
      if (selector) parent.append(...document.querySelectorAll(selector));
    }
    document.querySelectorAll(config.hide).forEach(element => element.classList.add('weiwu-original'));
    viewButton.addEventListener('click', event => {
      event.stopPropagation();
      chooseTab(views.hidden ? 'view' : '');
    });
    settingsButton.addEventListener('click', event => {
      event.stopPropagation();
      chooseTab(settings.hidden ? 'settings' : '');
    });

    function syncNativePanel(panel, button, native) {
      if (!native) return;
      const sync = () => {
        panel.hidden = native.hidden;
        button.setAttribute('aria-expanded', String(!panel.hidden));
      };
      new MutationObserver(sync).observe(native, {attributes:true, attributeFilter:['hidden']});
      sync();
    }

    function chooseTab(tab) {
      for (const [key, panel, button, native, trigger] of [
        ['view', views, viewButton, viewNative, viewNativeButton],
        ['settings', settings, settingsButton, settingsNative, settingsNativeButton]
      ]) {
        const open = key === tab;
        if (trigger && native.hidden === open) trigger.click();
        panel.hidden = native ? native.hidden : !open;
        button.setAttribute('aria-expanded', String(!panel.hidden));
      }
    }
    syncNativePanel(views, viewButton, viewNative);
    syncNativePanel(settings, settingsButton, settingsNative);

    const commonViews = document.createElement('div');
    commonViews.className = 'weiwu-options';
    commonViews.append(createButton('回到全景', () => {
      chooseTab('');
      nativeReset?.click();
    }));
    if (!viewNative) {
      const fullscreen = createButton('全屏', async () => {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen?.().catch(() => {});
        chooseTab('');
      });
      const markers = createButton('隐藏互动点', () => {
        const hidden = body.classList.toggle('weiwu-no-markers');
        markers.textContent = hidden ? '显示互动点' : '隐藏互动点';
        markers.setAttribute('aria-pressed', String(hidden));
      });
      markers.setAttribute('aria-pressed','false');
      if (scene !== 'railway-desk') commonViews.append(markers);
      if (document.fullscreenEnabled) commonViews.append(fullscreen);
      views.prepend(commonViews);
    }
    if (!settingsNative && ['jacaranda-stop','sakura-biyori'].includes(scene)) {
      const label = document.createElement('h2');
      label.textContent = '时刻预设';
      settings.prepend(label);
    }

    function refreshToggles() {
      const on = nativeSound?.getAttribute('aria-pressed') === 'true';
      soundButton.setAttribute('aria-pressed', String(on));
      soundButton.textContent = on ? '关闭声音' : '开启声音';
      if (nativeQuiet) body.classList.toggle('weiwu-quiet', nativeQuiet.getAttribute('aria-pressed') === 'true');
      const quiet = body.classList.contains('weiwu-quiet');
      quietButton.setAttribute('aria-pressed', String(quiet));
      quietButton.textContent = quiet ? '退出纯享' : '纯享模式';
    }
    for (const control of [nativeSound, nativeQuiet]) {
      if (control) new MutationObserver(refreshToggles).observe(control, {attributes:true,attributeFilter:['aria-pressed']});
    }
    soundButton.addEventListener('click', () => { nativeSound?.click(); refreshToggles(); });
    quietButton.addEventListener('click', () => {
      chooseTab('');
      if (nativeQuiet) nativeQuiet.click();
      else body.classList.toggle('weiwu-quiet');
      refreshToggles();
    });
    select('[data-weiwu-reset]').addEventListener('click', () => nativeReset?.click());
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (!nativeQuiet && body.classList.contains('weiwu-quiet')) body.classList.remove('weiwu-quiet');
      chooseTab('');
      refreshToggles();
    });
    document.addEventListener('click', event => {
      if (!layout.contains(event.target) && !event.target.closest('dialog, [role=dialog]')) chooseTab('');
    });
    refreshToggles();
    body.classList.add('weiwu-active');
    layout.hidden = false;
  }

  if (ready()) mount();
  else {
    const observer = new MutationObserver(() => {
      if (!ready()) return;
      observer.disconnect();
      mount();
    });
    observer.observe(body, {childList:true,subtree:true});
  }
})();
