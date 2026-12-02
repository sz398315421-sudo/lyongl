const HMI_CONTROLS = (() => {
  const icons = {
    minus: '<path d="M13 24h22"/>',
    plus: '<path d="M13 24h22m-11-11v22"/>',
    front: '<path d="M7 15q17-7 34 0l-5 18H12z"/><path d="M18 29v-9m6 9v-11m6 11v-9m-14 2 2-2 2 2m2-2 2-2 2 2m2 2 2-2 2 2"/>',
    rear: '<rect x="8" y="13" width="32" height="22" rx="3"/><path d="M17 30V19m7 11V19m7 11V19m-16 2 2-2 2 2m3 0 2-2 2 2m3 0 2-2 2 2"/>',
    sound: '<path d="M10 20v8h6l8 6V14l-8 6zm19-1a7 7 0 0 1 0 10m4-14a12 12 0 0 1 0 18"/>',
    mute: '<path d="M10 20v8h6l8 6V14l-8 6zM29 16l9 16"/>',
    check: '<path d="m14 24 7 7 13-14"/>',
  };
  const icon = name => `<svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const button = (cover, className, attrs, content) => cover
    ? `<span class="${className}">${content}</span>`
    : `<button type="button" class="${className}" ${attrs}>${content}</button>`;
  const panel = (key, title, content, cover, extra = '') =>
    `<div class="nv hmi-control hmi-${key}"${cover ? ' aria-hidden="true"' : ''}>
      <div class="hmi-heading"><h3>${title}</h3>${extra}</div>${content}
    </div>`;
  const before = (key, title, content) =>
    `<div class="hmi-before hmi-${key}"><b>${title}</b>${content}</div>`;
  const zones = [{ name: '主驾', value: 21.5 }, { name: '副驾', value: 23 }];
  const number = value => value.toFixed(1);
  const defrosters = [
    { label: '前风挡', glyph: 'front', on: true },
    { label: '后风窗', glyph: 'rear', on: false },
  ];
  const views = ['跟随车头', '北向固定', '3D 视角'];
  const sources = ['蓝牙音乐', '在线音乐', '电台'];

  const cards = {
    ZT: {
      name: '双区温度', W: 816, cover: true, fullStage: true,
      ask: '设计一个车载双区温度控件，显示主驾 21.5 °C、副驾 23.0 °C，提供各自的加减键和同步按钮。',
      prompt: `设计 680 × 224 px 车载双区温度面板。四周内边距 24 px，浮层圆角 24 px，沿用日间与夜间的面板、文字和功能蓝变量。
顶栏为 32/44 半粗体标题「双区温度」，右侧为 116 × 56 px 的「同步」按钮。开启时才使用功能蓝和 2 px 高光内描边。
顶栏下间隔 16 px，并排两组宽 308 px 的控件，组间隔 16 px。组名「主驾」「副驾」为 20/28，下面留 8 px，依次放 68 × 68 px 减键、140 px 数值区、68 × 68 px 加键，间隔 16 px。加减键圆角 16 px，图标 48 px 画板、2 px 描边。数值 48/56 等宽，单位 °C 为 24/32。
默认 21.5 °C 与 23.0 °C，16–30 °C，每次 0.5 °C。同步以主驾值为准，主驾再次调节带动两区，副驾单独调节解除同步。边界处禁用对应按钮。`,
      wrong: [['两个温区挤在同一行'], ['加减键热区太小'], ['同步状态只靠小字']],
      notes: [['主驾和副驾各占一组', '两组等宽对齐，读数与所属温区始终在一起。'], ['68 px 加减键', '控制间留 16 px 空隙，温度采用等宽数字。'], ['同步有独立状态', '同步按钮激活后用功能蓝，副驾调节时自动解除。']],
      html: (_variant, cover) => panel('temperature', '双区温度', `
        <div class="hmi-zones">${zones.map(({ name, value }, index) => `
          <section class="hmi-zone" data-zone="${index}" aria-label="${name}">
            <p>${name}</p>
            <div class="hmi-stepper">
              ${button(cover, 'hmi-key', `data-step="-1" aria-label="${name}降温"`, icon('minus'))}
              <span class="hmi-temperature-reading"${cover ? '' : ' aria-live="polite"'}><span data-temperature>${number(value)}</span><small>°C</small></span>
              ${button(cover, 'hmi-key', `data-step="1" aria-label="${name}升温"`, icon('plus'))}
            </div>
          </section>`).join('')}</div>`,
        cover, button(cover, 'hmi-sync', 'data-sync aria-pressed="false"', '<span>同步</span>')),
      before: () => before('temperature', '双区温度', `
        <div class="hmi-before-row hmi-before-zone">${zones.map(({ name, value }) => `
          <span>${name} <i>−</i><strong>${number(value)} °C</strong><i>+</i></span>`).join('')}<em>同步</em></div>`),
    },
    DF: {
      name: '玻璃除雾', W: 712, cover: true, fullStage: true,
      ask: '设计车载空调的玻璃除雾控件，可分别控制前风挡和后风窗，默认前风挡开启。',
      prompt: `设计 560 × 220 px 的玻璃除雾面板，圆角 24 px，内边距 24 px。标题「玻璃除雾」为 32/44，标题下方留 16 px。
两枚磁贴各 248 × 112 px，圆角 16 px，间距 16 px。左侧用 48 px、2 px 描边的前风挡／后风窗图标，距文字 12 px。名称为 28/40，4 px 后显示 20/28 的「已开启」或「已关闭」。
默认前风挡开启，两键独立切换。未开启用中性填充；开启用日间／夜间功能蓝、2 px 高光内描边和白字。标签和图标在两种状态下保持同一位置。启用落点铺色反馈并支持减少动态效果。`,
      wrong: [['开关挤到卡片边缘'], ['前后玻璃形状相近'], ['开关状态只用小色点']],
      notes: [['整张磁贴可按', '每个区域都有 248 × 112 px 的独立触控目标。'], ['用轮廓标明位置', '弧形前风挡和矩形后风窗分别配上文字。'], ['状态写进磁贴', '开启时用功能蓝，同时直接写出「已开启」。']],
      html: (_variant, cover) => panel('defrost', '玻璃除雾', `
        <div class="hmi-defrost-grid">${defrosters.map(({ label, glyph, on }) =>
          button(cover, `hmi-tile${on ? ' is-on' : ''}`, `data-defrost aria-label="${label}除雾" aria-pressed="${on}"`,
            `${icon(glyph)}<span>${label}<small data-state>${on ? '已开启' : '已关闭'}</small></span>`)).join('')}</div>`, cover),
      before: () => before('defrost', '玻璃除雾', `
        <div class="hmi-before-stack">${defrosters.map(({ label, glyph, on }) =>
          `<div>${icon(glyph)}<span>${label}</span><i class="hmi-before-toggle${on ? ' is-on' : ''}"></i><small>${on ? '已开启' : '已关闭'}</small></div>`).join('')}</div>`),
    },
    MV: {
      name: '媒体音量', W: 712, cover: true, fullStage: true,
      ask: '设计车载媒体音量浮层，显示 40%，用滑块调节并提供静音。',
      prompt: `设计 560 × 176 px 的车载媒体音量浮层。采用日夜色值，圆角和内边距为 24 px。标题「媒体音量」为 32/44，右侧以相同层级显示等宽数字，单位 % 为 24/32。
顶栏下留 16 px。左侧静音键为 68 × 68 px、圆角 16 px，设 48 px 线性扬声器图标。右侧滑块操作区 428 × 68 px，间隔 16 px。视觉轨道高 8 px，圆形滑块直径 24 px，已填区以当前主题的功能蓝显示。
初始音量 40%，范围 0–100%，步长 5%。静音和拖至 0% 均显示带斜线的扬声器，取消静音恢复上一次非零值。支持拖动、点按轨道和方向键；按键调整音量时保持在当前详情。`,
      wrong: [['音量读数混在标题里'], ['滑块只有细线能点'], ['静音与当前音量分离']],
      notes: [['音量数字独立对齐', '百分比始终在右上角同一位置。'], ['68 px 滑动热区', '保留细轨道的视觉重量，扩大交互区域。'], ['静音保留原音量', '静音清零读数，解除后恢复上一次非零值。']],
      html: (_variant, cover) => panel('volume', '媒体音量', `
        <div class="hmi-volume-row">
          ${button(cover, 'hmi-key hmi-mute', 'data-mute aria-label="静音" aria-pressed="false"',
            `<span class="hmi-sound-icon">${icon('sound')}</span><span class="hmi-mute-icon">${icon('mute')}</span>`)}
          <div class="hmi-range">
            <div class="hmi-range-track" aria-hidden="true"><span></span><i></i></div>
            ${cover ? '' : '<input type="range" aria-label="媒体音量" aria-valuetext="40%" min="0" max="100" step="5" value="40">'}
          </div>
        </div>`, cover, '<span class="hmi-volume-reading"><span data-volume>40</span><small>%</small></span>'),
      before: () => before('volume', '媒体音量 · 40%', `
        <div class="hmi-before-row hmi-before-volume"><i>${icon('sound')}</i><span></span><em>静音</em></div>`),
    },
    MO: {
      name: '地图视角', W: 720, cover: true, fullStage: true,
      ask: '为车载地图设计视角选择控件，包含跟随车头、北向固定和 3D 视角，默认跟随车头。',
      prompt: `设计 568 × 172 px 的车载地图视角面板。外壳圆角 24 px，内边距 24 px，标题「地图视角」为 32/44 与半粗体，距分段控件 16 px。
分段轨道 520 × 64 px、圆角 16 px，内边距 4 px，选项间距 4 px。三个等宽选项均为 168 × 56 px，选中项圆角 12 px。标签为 24/32，分别写「跟随车头」「北向固定」「3D 视角」。
选中项用日间白色、夜间中性亮面，比轨道略亮。默认跟随车头；任意时刻只选一项。指示器使用现有横向分段形变，减少动态效果时直接落位。支持方向键与 Home／End。`,
      wrong: [['三个按钮没有共同轨道'], ['选中描边抢过文字'], ['选项标签偏小']],
      notes: [['一条轨道包含三个选项', '等宽分段把三个互斥视角放在同一组。'], ['选中用中性底面', '移动的是同一块指示器，文字和控件尺寸保持稳定。'], ['标签和热区同步放大', '24/32 文字居中，单个选项高 56 px。']],
      html: (_variant, cover) => panel('view', '地图视角', choices(cover, '地图视角', views, false), cover),
      before: () => before('view', '地图视角', `
        <div class="hmi-before-row hmi-before-view">${views.map((view, i) => `<i class="${i ? '' : 'is-on'}">${view}</i>`).join('')}</div>`),
    },
    AU: {
      name: '音源选择', W: 712, cover: true, fullStage: true,
      ask: '为车载媒体设计音源列表，可在蓝牙音乐、在线音乐和电台之间单选。',
      prompt: `设计 560 × 352 px 的车载音源选择面板。采用 24 px 浮层圆角和内边距，标题「音源选择」为 32/44 半粗体，距列表 16 px。
三行依次是「蓝牙音乐」「在线音乐」「电台」。每行高 76 px、圆角 16 px、左右内边距 24 px。行间距 8 px，用间距分组，文字为 28/40。
默认选中蓝牙音乐，整行用中性选中底色，右侧显示 48 px 画板、2 px 描边的功能蓝对勾。整行可按，任意时刻一个来源选中。支持方向键与 Home／End，选择之后焦点留在选中行。`,
      wrong: [['单选圆点的目标太小'], ['分隔线压缩了行距'], ['只有圆点显示选中']],
      notes: [['点击整行即可切换', '整行高 76 px，文字和行末都能点。'], ['用间距分隔音源', '行间留 8 px，不用横线抢层级。'], ['用行底和对勾交代状态', '中性底色与右侧功能蓝对勾一起指出当前音源。']],
      html: (_variant, cover) => panel('source', '音源选择', choices(cover, '音源选择', sources, true), cover),
      before: () => before('source', '音源选择', `
        <div class="hmi-before-stack hmi-before-source">${sources.map((source, i) =>
          `<div><span>${source}</span><i class="${i ? '' : 'is-on'}"></i></div>`).join('')}</div>`),
    },
  };

  function choices(cover, label, items, list) {
    return `<div class="hmi-choices ${list ? 'hmi-source-list' : 'hmi-segments'}"${cover ? '' : ` role="radiogroup" aria-label="${label}"`}>
      ${items.map((item, i) => button(cover, `hmi-choice${i ? '' : ' is-on'}`, `role="radio" aria-checked="${!i}" tabindex="${i ? -1 : 0}"`,
        `<span>${item}</span>${list ? icon('check') : ''}`)).join('')}
    </div>`;
  }

  function paintSelection(control, update) {
    const fromFill = getComputedStyle(control).backgroundColor;
    const fromEdge = getComputedStyle(control, '::after').boxShadow;
    update();
    const toFill = getComputedStyle(control).backgroundColor;
    const toEdge = getComputedStyle(control, '::after').boxShadow;
    dnTriggerColorWash(control, fromFill, toFill, 560, fromEdge, toEdge);
  }

  function wireTemperature(root) {
    const temperatures = zones.map(zone => zone.value);
    const sync = root.querySelector('[data-sync]');
    const groups = [...root.querySelectorAll('[data-zone]')];
    let synced = false;
    const render = () => {
      sync.setAttribute('aria-pressed', String(synced));
      sync.classList.toggle('is-on', synced);
      groups.forEach((zone, index) => {
        const temperature = temperatures[index];
        const reading = zone.querySelector('[data-temperature]');
        if (reading.textContent !== number(temperature)) reading.textContent = number(temperature);
        zone.querySelector('[data-step="-1"]').disabled = temperature <= 16;
        zone.querySelector('[data-step="1"]').disabled = temperature >= 30;
      });
    };
    dnAttachColorWash(sync);
    sync.addEventListener('click', () => {
      synced = !synced;
      if (synced) temperatures[1] = temperatures[0];
      paintSelection(sync, render);
    });
    groups.forEach((group, index) => group.querySelectorAll('[data-step]').forEach(key => {
      dnAttachTouchBloom(key, true);
      key.addEventListener('click', () => {
        const leavingSync = index === 1 && synced;
        temperatures[index] += Number(key.dataset.step) * 0.5;
        if (index === 1) synced = false;
        if (synced) temperatures[1] = temperatures[0];
        if (leavingSync) paintSelection(sync, render);
        else render();
      });
    }));
  }

  function wireDefrost(root) {
    root.querySelectorAll('[data-defrost]').forEach(tile => {
      dnAttachColorWash(tile);
      tile.addEventListener('click', () => {
        const on = tile.getAttribute('aria-pressed') !== 'true';
        paintSelection(tile, () => {
          tile.setAttribute('aria-pressed', String(on));
          tile.classList.toggle('is-on', on);
          tile.querySelector('[data-state]').textContent = on ? '已开启' : '已关闭';
        });
      });
    });
  }

  function wireVolume(root) {
    const mute = root.querySelector('[data-mute]');
    const range = root.querySelector('input');
    const reading = root.querySelector('[data-volume]');
    let lastAudible = Number(range.value);
    const render = () => {
      const value = Number(range.value);
      reading.textContent = range.value;
      range.setAttribute('aria-valuetext', `${value}%`);
      range.parentElement.style.setProperty('--level', `${value}%`);
      mute.setAttribute('aria-pressed', String(value === 0));
      if (value > 0) lastAudible = value;
    };
    dnAttachTouchBloom(mute, true);
    mute.addEventListener('click', () => {
      range.value = Number(range.value) ? 0 : lastAudible;
      render();
    });
    range.addEventListener('input', render);
    range.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') event.stopPropagation();
    });
  }

  function wireChoices(root) {
    const group = root.querySelector('[role="radiogroup"]');
    const items = [...group.querySelectorAll('[role="radio"]')];
    const segmented = group.classList.contains('hmi-segments');
    let current = 0;
    if (segmented) dnMorphSegment(group, items[current], 'hmi-indicator', true);

    const select = index => {
      if (current === index) return;
      current = index;
      for (const [i, item] of items.entries()) {
        item.setAttribute('aria-checked', String(i === current));
        item.classList.toggle('is-on', i === current);
        item.tabIndex = i === current ? 0 : -1;
      }
      if (segmented) dnMorphSegment(group, items[current], 'hmi-indicator');
    };

    items.forEach((item, index) => {
      item.addEventListener('click', () => select(index));
      item.addEventListener('keydown', event => {
        const { key } = event;
        let target;
        if (key === 'Home') target = 0;
        else if (key === 'End') target = items.length - 1;
        else if (key === 'ArrowRight' || key === 'ArrowDown') target = (index + 1) % items.length;
        else if (key === 'ArrowLeft' || key === 'ArrowUp') target = (index + items.length - 1) % items.length;
        else return;
        event.preventDefault();
        event.stopPropagation();
        select(target);
        items[target].focus();
      });
    });
  }

  const handlers = {
    ZT: wireTemperature, DF: wireDefrost, MV: wireVolume, MO: wireChoices, AU: wireChoices,
  };
  return {
    cards,
    wire(key, stage) {
      if (handlers[key]) handlers[key](stage.querySelector('.cs.a .hmi-control'));
    },
  };
})();
