(() => {
  const G = HmiGeometry, C = HmiCatalog;
  const $ = id => document.getElementById(id);
  const esc = G.escape;
  const guideCoordinates = Array.from({length:17},(_,i)=>i*3);
  function artboardGuides() {
    const lines=guideCoordinates.map(n=>{
      const className=n===24?'grid-axis':n%12===0?'grid-major':'';
      return `<path class="${className}" d="M${n} 0V48 M0 ${n}H48" vector-effect="non-scaling-stroke"/>`;
    }).join('');
    return `<svg class="artboard-guides" viewBox="0 0 48 48" aria-hidden="true" fill="none">
      <g class="grid-rules">${lines}</g>
      <g class="grid-keylines">
        <circle cx="24" cy="24" r="18" vector-effect="non-scaling-stroke"/>
        <rect x="7.5" y="7.5" width="33" height="33" vector-effect="non-scaling-stroke"/>
        <rect x="9" y="6" width="30" height="36" vector-effect="non-scaling-stroke"/>
        <rect x="6" y="9" width="36" height="30" vector-effect="non-scaling-stroke"/>
      </g>
    </svg>`;
  }
  const key = icon => `${icon.category}/${icon.id}`;
  function availableIconId(icon,used) {
    let id=icon.id, index=1;
    while (used.has(key({...icon,id}))) id=`${icon.id.slice(0,42)}_${++index}`;
    return id;
  }
  const storageKey = 'hmi-icon-workshop-v1';
  const themeKey = 'dn:theme';
  const iconGuidelines='https://github.com/Paxton0209/paxton-design-system/blob/097f097ac271f5d78d0ce9ace359232dbd0b26d1/icons/icon-guideline.en.md';
  const dashlineDesign='https://github.com/Paxton0209/Dashline/blob/bbf4b81c8beae14abe325682ce23f87c2053da29/DESIGN.md';
  const dialog = $('dialog');
  const symbols = {
    info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5m0-8v.2"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    folder:'<path d="M3 7V5h7l2 2h9v12H3z"/>',
    search:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
    download:'<path d="M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5"/>',
    more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    sliders:'<path d="M4 6h4m5 0h7M4 12h9m5 0h2M4 18h4m5 0h7"/><circle cx="10.5" cy="6" r="2.5"/><circle cx="15.5" cy="12" r="2.5"/><circle cx="10.5" cy="18" r="2.5"/>',
    save:'<path d="M5 3h12l3 3v15H4V3zM8 3v6h8V3M8 21v-7h8v7"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    pen:'<path d="m4 16-1 5 5-1L20 8l-4-4zM13 7l4 4"/>',
  };
  const ui = name => `<svg class="ui" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name] ?? ''}</svg>`;
  const fresh = () => ({style:{...G.BASE},preset:'standard',icons:[],parts:[],profiles:[],theme:'light',size:40});

  function shapeOK(shape, ids) {
    const valid = (v,low=-96,high=144) => typeof v === 'number' && Number.isFinite(v) && v >= low && v <= high;
    if (!shape || typeof shape !== 'object' || (shape.fill != null && typeof shape.fill !== 'boolean')
        || (shape.fixed != null && !valid(shape.fixed,0,20)) || (shape.weight != null && !valid(shape.weight,.1,3))
        || (shape.opacity != null && !valid(shape.opacity,0,1))
        || (shape.clearUnder != null && !valid(shape.clearUnder,0,20))) return false;
    if (shape.t === 'part') return Boolean(ids?.has(shape.id)) && valid(shape.x,-48,48) && valid(shape.y,-48,48)
      && valid(shape.scale,.15,2) && valid(shape.rotation,-360,360) && typeof shape.flip === 'boolean';
    if (shape.t === 'poly') return Array.isArray(shape.p) && shape.p.length >= (shape.closed ? 3 : 2) && shape.p.length <= 400
      && shape.p.every(pair=>Array.isArray(pair) && pair.length === 2 && pair.every(v=>valid(v)))
      && (shape.tips == null || Array.isArray(shape.tips) && shape.tips.every(v=>Number.isInteger(v) && v >= 0 && v < shape.p.length));
    if (shape.t === 'path') return typeof shape.d === 'string' && shape.d.length <= 24000 && /^[\d\s,.+\-MmLlHhVvCcSsQqTtAaZzEe]+$/.test(shape.d);
    if (!valid(shape.x) || !valid(shape.y)) return false;
    if (shape.t === 'rect') return valid(shape.w,.05) && valid(shape.h,.05);
    if (shape.t === 'circle') return valid(shape.r,.05);
    return shape.t === 'ellipse' && valid(shape.rx,.05) && valid(shape.ry,.05);
  }

  function validateProject(payload) {
    if (!payload || payload.version !== 1 || !Array.isArray(payload.icons) || payload.icons.length > 500
        || !Array.isArray(payload.profiles) || payload.profiles.length > 50) throw Error('请选择此工坊导出的项目 JSON 文件。');
    const next = fresh();
    next.style = G.profile(payload.style || {});
    next.size = [24,32,40,48].includes(payload.size) ? payload.size : 40;
    next.theme = payload.theme === 'dark' ? 'dark' : 'light';
    const overrides = payload.parts ?? [];
    if (!Array.isArray(overrides) || overrides.length>100) throw Error('项目部件数据无效。');
    const partIds = new Set(C.parts.keys()), partOverrides = new Set();
    next.parts = overrides.map(part=>{
      if (!part || !G.idOK(part.id) || partOverrides.has(part.id) || typeof part.name!=='string' || !part.name.trim() || part.name.length>40
          || (!part.source && (!Array.isArray(part.shapes) || !part.shapes.length || part.shapes.length>100 || !part.shapes.every(s=>shapeOK(s))))) throw Error('项目包含重复或无效的部件图形。');
      partOverrides.add(part.id);
      partIds.add(part.id);
      const geometry=part.source ? {source:G.importSvg(part.source).source,normalize:part.normalize!==false,shapes:[]} : {shapes:part.shapes};
      return {id:part.id,name:part.name.trim(),category:'part',custom:true,...geometry};
    });
    next.profiles = payload.profiles.map(p => {
      if (!p || typeof p.name !== 'string' || !p.name.trim() || p.name.length > 40) throw Error('项目包含无效的造型预设。');
      return {name:p.name.trim(),style:G.profile(p.style || {})};
    });
    const customKeys = new Set();
    for (const icon of payload.icons) {
      if (!icon || !G.idOK(icon.id) || !C.categories.some(c=>c.id===icon.category)
          || typeof icon.name !== 'string' || !icon.name.trim() || icon.name.length > 40 || customKeys.has(key(icon))) throw Error('项目存在重复标识或无效的图标资料。');
      customKeys.add(key(icon));
    }
    const builtInKeys = new Set(C.icons.map(key));
    const used = new Set([...builtInKeys,...customKeys]);
    next.icons = payload.icons.map(icon => {
      // Releases may add a built-in entry whose ID was previously available.
      const id = builtInKeys.has(key(icon)) ? availableIconId(icon,used) : icon.id;
      used.add(key({...icon,id}));
      const clean = {category:icon.category,id,name:icon.name.trim(),tags:String(icon.tags || '').slice(0,100),custom:true};
      if (icon.style) clean.style = G.profile(icon.style);
      if (Array.isArray(icon.offset) && icon.offset.length===2 && icon.offset.every(v=>Number.isFinite(v) && Math.abs(v)<=10)) clean.offset=icon.offset;
      if (icon.source) return {...clean,source:G.importSvg(icon.source).source,normalize:icon.normalize !== false};
      if (!Array.isArray(icon.shapes) || !icon.shapes.length || icon.shapes.length > 100 || !icon.shapes.every(s=>shapeOK(s,partIds))) throw Error('项目包含无效的图形或无法找到的部件。');
      if (Number.isFinite(icon.layoutScale) && icon.layoutScale>=.65 && icon.layoutScale<=1.6) clean.layoutScale=icon.layoutScale;
      return {...clean,shapes:icon.shapes,stroke:[2,3].includes(icon.stroke) ? icon.stroke : 2};
    });
    const presets = ['standard','crisp','soft','current',...next.profiles.map((_,i)=>`user:${i}`)];
    next.preset = presets.includes(payload.preset) ? payload.preset : 'current';
    return next;
  }

  let state;
  let initialWarning = '';
  try {
    const saved = localStorage.getItem(storageKey);
    state = saved ? validateProject(JSON.parse(saved)) : fresh();
  } catch {
    state = fresh();
    initialWarning = '无法读取本地项目，可在项目管理中恢复备份。';
  }
  try {
    const savedTheme = localStorage.getItem(themeKey);
    if (savedTheme === 'light' || savedTheme === 'dark') state.theme = savedTheme;
  } catch {}
  let category = 'all';
  let toastTimer, frame;
  let activeIcon, activeFill = false;
  let restoreFocus;
  const allIcons = () => [...C.icons,...state.icons];
  const partMap = () => new Map([...C.parts,...state.parts.map(part=>[part.id,part])]);
  const partInstances = (icon,filled=false) => icon.reference ? HmiReference.instances(icon,filled) : [
    ...(icon.shapes ?? []).flatMap((layer,index)=>layer.t==='part'?[{layer,index}]:[]),
    ...(icon.knockout?[{layer:icon.knockout,index:-1}]:[]),
  ];
  const partRefs = icon => [...new Set([...partInstances(icon),...partInstances(icon,true)].map(({layer})=>layer.id))];
  const partUsers = part => allIcons().filter(icon=>partRefs(icon).includes(part.id));
  function visibleParts() {
    const used=new Set(allIcons().flatMap(partRefs));
    return [...partMap().values()].filter(part=>part.reference||part.custom||used.has(part.id));
  }
  const renderIcon = (icon,pixels=48,parts=partMap(),options) => G.svg(icon,state.style,pixels,parts,{theme:state.theme,liveTheme:true,...options});
  const exportIcon = (icon,pixels=48,parts=partMap(),filled=false) => G.svg(icon,state.style,pixels,parts,{theme:state.theme,filled,palette:G.PALETTES[state.theme]});
  const hasFill = icon => icon.reference ? Boolean(icon.referenceFilled) : Boolean(icon.fillLayers?.length);
  const categoryLabel = id => C.categories.find(c=>c.id===id)?.label || '全部图标';
  const serialize = () => JSON.stringify({version:1,...state},null,2);

  function toast(message, inModal = false) {
    const el = $('toast');
    if (inModal && dialog.open && $('dialog-feedback')) $('dialog-feedback').textContent = message;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=>{el.hidden = true;},3200);
  }
  function persist() {
    try { localStorage.setItem(storageKey,serialize()); }
    catch { toast('此浏览器无法保存项目，请下载 JSON 备份。',true); }
  }

  function saveFile(filename, data, mime) {
    const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data],{type:mime}));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
  }

  function renderCategories() {
    const all = allIcons();
    const options = [{id:'all',label:'全部图标'},...C.categories,{id:'custom',label:'我的图标'}];
    $('categories').innerHTML = options.map(c => {
      const count = c.id==='all' ? all.length : c.id==='custom' ? state.icons.length : all.filter(icon=>icon.category===c.id).length;
      return `<button type="button" data-category="${c.id}" aria-current="${category===c.id}"><span>${c.label}</span><small>${count}</small></button>`;
    }).join('');
    document.querySelector('[data-category="parts"]').setAttribute('aria-current',category==='parts');
  }

  function results() {
    const terms = $('query').value.trim().toLowerCase().split(/[\s,，]+/).filter(Boolean);
    if (category==='parts') return visibleParts().filter(part=>terms.every(t=>`${part.name} ${part.id} ${part.tags || ''}`.toLowerCase().includes(t)));
    const parts = partMap();
    return allIcons().filter(icon => {
      const inCategory = category==='custom'?icon.custom:terms.length>0 || category==='all' || icon.category===category;
      const variants = hasFill(icon)?'fill filled solid 面性 填充 实心':'';
      return inCategory && terms.every(term=>`${key(icon)} ${icon.name} ${icon.tags} ${categoryLabel(icon.category)} ${variants} ${partRefs(icon).map(id=>parts.get(id)?.name).join(' ')}`.toLowerCase().includes(term));
    });
  }

  const topics = {
    general:[
      ['常用操作','home search apps settings check check_circle close add add_circle subtract lock unlock power user download upload edit delete copy share refresh'],
      ['方向','chevron_right chevron_left chevron_up chevron_down arrow_left arrow_right'],
      ['界面控制','open expand collapse_fullscreen swap sort filter menu more sliders eye eye_off keyboard qr_code screen_lock screen_off split_screen'],
      ['通信与信息','phone phone_incoming phone_outgoing phone_end dialpad mail camera image mic_off privacy link globe hotspot data_collection'],
      ['提醒与时间','clock calendar notification bell_off info alert help favorite bookmark history alarm sunrise sunset sparkles checklist sos'],
    ],
    navigation:[
      ['路线与转向','location destination heading route recenter straight turn_left turn_right u_turn roundabout map_layers search_nearby way_point add_stop city_along_route search_along_route follow_route highway_preferred keep_head_up zoom_in zoom_out view_3d view_2d report voice_mute heading_up north north_compact pron along'],
      ['沿途设施','charging_station traffic_cone traffic_light speed_camera charging_layer service_area parking parking_area parking_reserved parking_mechanical parking_photo toilet workplace work_filled toll_fee restaurant tollgate avoid_toll avoid_highway gas_station'],
      ['驾驶辅助','lane_assist cruise lead_vehicle lane_departure_warning lane_change_left lane_change_right forward_collision_warning obstacle_collision_warning aeb front_cross_traffic_alert blind_spot rear_camera_detection traffic_sign_recognition driver_monitor speed_limiter rear_cross_traffic_alert noa hands_on_wheel'],
      ['天气','weather_cloudy weather_overcast weather_partly_cloudy weather_rain weather_snow weather_fog weather_thunderstorm weather_cloudy_color weather_overcast_color weather_partly_cloudy_color weather_rain_color weather_snow_color weather_fog_color weather_thunderstorm_color'],
      ['车机导航分类','nav_line driving_line energy_line lights_line service_line smart_driving'],
    ],
    maneuver:[
      ['转向与匝道','left_front right_front left_back right_back back_right left_side right_side left_side_ic right_side_ic left_side_main right_side_main left_side_main_2 right_side_main_2 lb_notback lf_notl rf_notr'],
      ['环岛出口','ring_front ring_left ring_right ring_leftfront ring_rightfront ring_leftback ring_rightback ring_turnback'],
      ['分岔路口','branch_center branch_left branch_right branch_left_straight branch_right_straight'],
    ],
    media:[
      ['播放控制','play pause stop previous next playing seek_forward_15 seek_backward_15 playlist repeat repeat_one shuffle queue_reverse sleep_timer'],
      ['音量与音效','volume volume_low volume_off headphones headphones_off microphone equalizer sound_field surround_channels external_speaker karaoke original_vocals singing_score'],
      ['内容与来源','music video radio mv tv hq cloud_download gamepad lyrics usb podcast audiobook phone_projection album subtitles live_broadcast'],
      ['收藏与互动','star favorite_list like dislike subscribe'],
    ],
    vehicle:[
      ['车身与操控','car_front car_side car_top steering seat doors trunk hood seat_position seat_massage mirror mirror_fold window glovebox seatbelt steering_adjust sunroof sunshade mirror_heat air_suspension isofix'],
      ['泊车与显示','rear_camera surround_view front_display rear_display hud dashcam parking_brake auto_hold parking_route_learning parking_exit remote_parking screen_clean rear_display_lock'],
      ['能源与补能','charging charge_port charge_cable fast_charge wireless_charging schedule_charge charge_limit battery_12v battery_preconditioning energy_stats trip_distance regen_braking v2l power_outlet battery_temp ev_ready'],
      ['车灯与雨刷','ambient_light interior_light position_light drl low_beam high_beam auto_headlight auto_high_beam front_fog rear_fog wiper auto_wiper rear_wiper headlight_leveling hazard turn_left turn_right'],
      ['驾驶与场景模式','eco sport snow comfort track range custom normal camping nap pet wash care tow_mode off_road'],
      ['钥匙与舒适功能','card_key phone_key find_car sentry driver_profile child_lock window_lock ota_update air_auto pm25 fragrance'],
      ['车辆故障与提示','tire tire_pressure powertrain_fault esc esc_off washer_fluid hill_descent check_engine oil_pressure coolant_temp fuel_low abs brake_warning airbag passenger_airbag_off power_steering_fault brake_pad_wear'],
    ],
    climate:[
      ['温度与风量','fan temperature cooling heating airflow system_power interior_temperature exterior_temperature temperature_difference temp_sync fan_swing remote climate_off ac ac_max rear_ac_manual'],
      ['送风与除雾','face_air foot_air right_face right_foot front_defog rear_defog left_defrost recirculation fresh_air airflow_face airflow_feet airflow_windshield airflow_windshield_feet max_defrost'],
      ['座椅与空气','seat_heat seat_vent steering_heat humidity air_quality ion pm25_status pm25_good pm25_light pm25_moderate pm25_heavy pm25_severe'],
    ],
    status:[
      ['连接与通知','wifi wifi_off bluetooth bluetooth_audio bluetooth_off signal signal_5g network_4g network_5g no_signal location_active message'],
      ['电源与环境','battery battery_low battery_charging battery_mid battery_mid_charging sun moon cloud'],
      ['车机状态','danger warning favorite assist_active parking_assist turn_left turn_right'],
    ],
  };

  function catalogGroups(matches) {
    if (category==='all') return C.categories.map(c=>[c.label,matches.filter(i=>i.category===c.id)]);
    if (!topics[category]) return [['',matches]];
    const remaining = new Set(matches);
    const groups = topics[category].map(([name, ids])=>{
      const keys = new Set(ids.split(' '));
      const icons = matches.filter(icon=>keys.has(icon.id));
      icons.forEach(icon=>remaining.delete(icon));
      return [name,icons];
    });
    return [...groups,[category==='maneuver'?'两岔与三岔路口':'其他图标',[...remaining]]];
  }

  function renderCatalog() {
    const matches = results();
    const showingParts = category==='parts';
    const add = document.querySelector('.catalog-add');
    add.dataset.action = showingParts?'new-part':'new';
    add.title = showingParts?'添加部件':'添加图标';
    add.lastElementChild.textContent = add.title;
    $('query').placeholder = showingParts?'搜索共享部件':'搜索图标';
    $('query').setAttribute('aria-label',showingParts?'搜索共享部件':'搜索图标');
    $('result-title').textContent = showingParts ? '共享部件' : category==='custom' ? '我的图标' : $('query').value.trim() ? '搜索结果' : categoryLabel(category);
    $('result-count').textContent = `${matches.length} ${showingParts?'个':'枚'}`;
    if (!matches.length) {
      const search = $('query').value.trim();
      const heading = search ? (showingParts?'没有找到匹配的部件':'没有找到匹配的图标') : '还没有自定义图标';
      const hint = search ? '试试其他名称、英文标识或关键词。' : '可以绘制造型，也可以导入已有的 SVG。';
      $('catalog').innerHTML = `<div class="empty">${ui(search?'search':'pen')}<h3>${heading}</h3><p>${hint}</p><button type="button" class="button" data-action="${search?'clear-search':'new'}">${search?'清除搜索':'添加图标'}</button></div>`;
      return;
    }
    const parts = partMap();
    const grid = icons => `<div class="icon-grid">${icons.map(icon=>`<button type="button" class="tile" ${showingParts?`data-part="${icon.id}"`:`data-icon="${key(icon)}"`} aria-label="${esc(icon.name)}"><span class="glyph-icon">${renderIcon(icon,state.size,parts)}</span></button>`).join('')}</div>`;
    $('catalog').innerHTML = $('query').value.trim()
      ? grid(matches)
      : catalogGroups(matches).filter(([,icons])=>icons.length).map(([name,icons],i)=>name
        ? `<section class="icon-section" aria-labelledby="group-${i}"><h3 id="group-${i}">${name}</h3>${grid(icons)}</section>`
        : grid(icons)).join('');
  }

  const fields = {
    stroke:['线宽',.1,'px'],regular:['常规圆角',.25,'px'],acute:['锐角圆角',.25,'px'],
    tip:['方向尖端',.25,'px'],width:['横向比例',1,'%'],height:['纵向比例',1,'%'],
  };
  function range(name, style) {
    const [label,step,unit] = fields[name], [min,max] = G.limits[name];
    return `<div class="range-row" title="${label}（${unit}）"><label for="rule-${name}">${label}</label><input id="rule-${name}" type="range" min="${min}" max="${max}" step="${step}" value="${style[name]}" data-rule="${name}"><input aria-label="${label}（${unit}）" type="number" min="${min}" max="${max}" step="any" value="${style[name]}" data-rule="${name}"></div>`;
  }
  $('style-controls').innerHTML = `<span class="field-label" id="mode-label">轮廓转角</span><div class="mode-row" role="group" aria-labelledby="mode-label">${[['arc','圆弧'],['smooth','柔化'],['sharp','直角']].map(([id,label])=>`<button type="button" data-mode="${id}" aria-pressed="false">${label}</button>`).join('')}</div>
    ${['stroke','regular','acute','tip'].map(n=>range(n,state.style)).join('')}
    <details class="range-extra"><summary>轮廓比例</summary>${['width','height'].map(n=>range(n,state.style)).join('')}</details>`;
  const baseOptions = $('preset').innerHTML;
  function syncStyle(refreshPresets = false, keepInput = null) {
    if (refreshPresets) $('preset').innerHTML = baseOptions + state.profiles.map((p,i)=>`<option value="user:${i}">${esc(p.name)}</option>`).join('');
    $('preset').value = state.preset;
    document.querySelectorAll('[data-rule]').forEach(input => {
      if (input !== keepInput) input.value = state.style[input.dataset.rule];
      input.disabled = state.style.mode==='sharp' && ['regular','acute','tip'].includes(input.dataset.rule);
    });
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode === state.style.mode));
    const standard = Object.keys(G.BASE).every(k=>G.BASE[k]===state.style[k]);
    $('profile-status').innerHTML = `<i></i>${standard?'规范模式':'自定义模式'}`;
  }
  function refreshDrawings() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(renderCatalog);
  }
  function setStyle(next, preset, from) {
    state.style = G.profile(next);
    state.preset = preset;
    syncStyle(false,from);
    refreshDrawings();
  }

  function theme() {
    const root = document.documentElement;
    root.dataset.theme = state.theme;
    HmiReference.applyTheme(state.theme,root.style);
    const palette=G.PALETTES[state.theme];
    for (const [role,color] of Object.entries(palette)) {
      const name=role==='primary'?'--hmi-icon-primary':`--hmi-status-${role}`;
      root.style.setProperty(name,color);
    }
    $('theme').title = state.theme==='dark'?'切换到日间预览':'切换到夜间预览';
    $('theme').setAttribute('aria-label',$('theme').title);
    document.querySelector('meta[name="theme-color"]').content = state.theme==='dark'?'#0b0b0c':'#f7f7f7';
  }

  function toggleTheme() {
    state.theme = state.theme==='dark'?'light':'dark';
    try { localStorage.setItem(themeKey,state.theme); } catch {}
    theme();
    persist();
  }

  window.addEventListener('storage',event=>{
    if (event.key !== themeKey || !['dark','light'].includes(event.newValue)) return;
    state.theme = event.newValue;
    theme();
  });
  function refresh() {
    theme();
    $('size').value = state.size;
    renderCategories();
    syncStyle(true);
    renderCatalog();
  }

  function modal(title, body, actions = '', variant = '', tools = '') {
    const compactActions = $('catalog-actions').matches(':popover-open');
    if (!dialog.open) restoreFocus = compactActions ? document.querySelector('.catalog-more') : document.activeElement;
    if (compactActions) $('catalog-actions').hidePopover();
    if ($('inspector').matches(':popover-open')) $('inspector').hidePopover();
    dialog.className = variant;
    dialog.innerHTML = `<header class="modal-head"><h2 id="dialog-heading">${esc(title)}</h2>${tools}<button type="button" class="button icon-button" data-action="close-dialog" aria-label="关闭窗口">${ui('close')}</button></header><div class="modal-body">${body}</div><p class="form-error" id="dialog-feedback" role="status" style="padding:0 20px 4px"></p>${actions ? `<div class="modal-actions">${actions}</div>`:''}`;
    if (!dialog.open) dialog.showModal();
    else dialog.querySelector('.modal-head button').focus();
    dialog.scrollTop = 0;
  }
  dialog.addEventListener('close',()=>{
    const target=restoreFocus?.isConnected ? restoreFocus : $('query');
    target.focus({preventScroll:true});
  });
  const button = (action,label,classes='') => `<button type="button" class="button ${classes}" data-action="${action}">${label}</button>`;
  const setFeedback = message => { if ($('dialog-feedback')) $('dialog-feedback').textContent = message; };

  function detail(icon, filled = false) {
    activeIcon = icon;
    activeFill = hasFill(icon) && filled;
    const parts = partMap();
    const variantTools=hasFill(icon)?`<div class="variant-toggle" role="group" aria-label="图标样式">${['线性','面性'].map((label,i)=>`<button type="button" data-variant="${i}" aria-label="${label}" title="${label}">${renderIcon(icon,28,parts,{filled:i===1})}</button>`).join('')}</div>`:'';
    const note = icon.reference ? '规范默认使用 Dashline 原始 SVG。自定义规则可调整描边、尺寸及可重算圆角的图形。' : icon.locked ? '此图标使用固定的状态造型。' : icon.source && !icon.normalize ? '保留源路径、描边和颜色。' : icon.style ? '此图标使用独立造型参数。' : '使用当前全库造型参数。';
    modal(icon.name,`<div class="detail-grid">
      <div class="detail-stage"><div class="test-grid">${artboardGuides()}<div class="zoom-ink" id="detail-ink"></div></div></div>
      <div>
      <div class="scale-preview" id="detail-sizes"></div>
      <div id="detail-parts"></div>
      <details class="audit"><summary>墨迹检查</summary><p class="detail-code mono">${key(icon)}</p><p class="muted">${note}</p><div id="audit" aria-live="polite">正在测量实际墨迹…</div></details></div>
    </div>`,`${icon.custom ? button('delete-icon','删除','danger') : ''}${button('edit-icon',icon.custom?'编辑图标':'复制并编辑')}${button('download-svg','下载 SVG')}${button('copy-svg','复制 SVG','primary')}`,'',variantTools);
    const preview = $('detail-ink');
    const variantButtons = [...dialog.querySelectorAll('[data-variant]')];
    function mainInk() {
      preview.innerHTML=renderIcon(icon,preview.clientWidth || 210,parts,{filled:activeFill,inspect:!icon.reference});
    }
    function updatePreview() {
      mainInk();
      $('detail-sizes').innerHTML=[24,32,48].map(px=>`<div>${renderIcon(icon,px,parts,{filled:activeFill})}<small>${px} px</small></div>`).join('');
      for (const b of variantButtons) b.setAttribute('aria-pressed',(b.dataset.variant==='1')===activeFill);
      const refs=partInstances(icon,activeFill).filter(({layer})=>parts.has(layer.id));
      $('detail-parts').innerHTML=refs.length ? `<section class="part-links"><h3>组成部件</h3><div class="relation-grid">${refs.map(({layer,index})=>{
        const item=parts.get(layer.id);
        return `<button type="button" data-part="${item.id}" data-instance="${index}" title="${esc(item.name)}" aria-label="${esc(item.name)}"></button>`;
      }).join('')}</div></section>` : '';
      for (const b of dialog.querySelectorAll('[data-instance]')) {
        const {layer,index}=refs.find(r=>r.index===Number(b.dataset.instance));
        const centered = {...layer,x:0,y:0,scale:1};
        const instance={shapes:[centered],fillLayers:activeFill && icon.fillLayers?.includes(index)?[0]:[]};
        b.innerHTML=renderIcon(icon.reference?parts.get(layer.id):instance,44,parts,{filled:activeFill});
        b.addEventListener('pointerenter',()=>emphasize(index));
        b.addEventListener('pointerleave',()=>{if (!b.matches(':focus-visible')) mainInk();});
        b.addEventListener('focus',()=>emphasize(index));
        b.addEventListener('blur',mainInk);
      }
    }
    function emphasize(index) {
      if (icon.reference) {
        preview.innerHTML=renderIcon(icon,preview.clientWidth || 210,parts,{filled:activeFill,focus:index});
        return;
      }
      mainInk();
      const glyph=preview.querySelector('.glyph');
      const selected=glyph?.querySelector(`[data-layer="${index}"]`);
      if (!selected) return;
      const context=document.createElementNS('http://www.w3.org/2000/svg','g');
      context.setAttribute('opacity','.38');
      context.append(...[...glyph.children].filter(node=>node!==selected));
      glyph.prepend(context);
    }
    for (const b of variantButtons) b.onclick=()=>{
      activeFill=b.dataset.variant==='1';
      updatePreview();
    };
    updatePreview();
    const target = $('audit');
    G.measure(icon,state.style,parts).then(bounds=>{
      if (!bounds) {target.textContent='未测量到可见图形，请检查源 SVG。';return;}
      const {left,right,top,bottom} = bounds;
      const width=right-left, height=bottom-top, dx=Math.abs((left+right)/2-24), dy=Math.abs((top+bottom)/2-24);
      const areaOK=left>=4 && top>=4 && right<=44 && bottom<=44;
      const maxOK=width<=(icon.id==='car_side'?40:38) && height<=36;
      const centerOK=dx<=.6 && dy<=.6;
      const show = (ok,label) => `<li>${ok?'通过':'复核'} · ${label}</li>`;
      const center = `居中偏差 X ${dx.toFixed(2)} / Y ${dy.toFixed(2)} px`;
      const exempt = /^(?:check|close|add|subtract|chevron_|arrow_|straight|turn_|u_turn)/.test(icon.id);
      const optical = exempt ? '<li>光学尺寸 · 单笔画或方向图标，按同类长度比对</li>' : show(bounds.optical>=.75 && bounds.optical<=1.05,`墨迹面积比 ${bounds.optical.toFixed(2)}（参考 0.75–1.05）`);
      target.innerHTML = `<b>可见轮廓</b> · ${width.toFixed(1)} × ${height.toFixed(1)} px<ul>${show(areaOK,'40 × 40 安全区')}${show(maxOK,'最大宽高')}${centerOK || !icon.centerNote ? show(centerOK,center) : `<li>家族或光学例外 · ${center}</li>`}${optical}</ul>${!centerOK && icon.centerNote ? `<div>${esc(icon.centerNote)}</div>` : ''}<span class="muted">光学尺寸按画面墨迹估算；接缝、净空及法规语义仍需结合图形复核。</span>`;
    }).catch(()=>{target.textContent='此浏览器无法测量 SVG 墨迹。';});
  }

  function partDetail(part, origin = null) {
    activeIcon = part;
    activeFill = false;
    const used = partUsers(part);
    const replace = part.custom && C.parts.has(part.id);
    const parts=partMap();
    const view = origin && origin.index>=0 && !origin.icon.reference
      ? {...origin.icon,shapes:[origin.icon.shapes[origin.index]],fillLayers:origin.filled && origin.icon.fillLayers?.includes(origin.index)?[0]:[]}
      : part;
    modal(part.name,`<div class="detail-grid">
      <div class="detail-stage"><div class="test-grid">${artboardGuides()}<div class="zoom-ink" id="part-ink"></div></div></div>
      <div>${origin?`<button type="button" class="text-button" id="part-return">← ${esc(origin.icon.name)}</button>`:''}
      ${used.length?`<section class="part-links"><h3>用于</h3><div class="relation-grid">${used.map(i=>`<button type="button" data-used="${key(i)}" title="${esc(i.name)}" aria-label="预览${esc(i.name)}">${renderIcon(i,44,parts)}</button>`).join('')}</div></section>`:'<p class="muted">尚未用于其他图标</p>'}</div>
    </div>`,`${replace || part.custom && !used.length?button('remove-part',replace?'恢复内置部件':'删除部件','danger'):''}${button('download-svg','下载 SVG')}${button('copy-svg','复制 SVG')}${button('edit-part','编辑部件','primary')}`);
    const ink=$('part-ink');
    const original=()=>{ink.innerHTML=renderIcon(view,ink.clientWidth || 210,parts,{filled:origin?.filled});};
    original();
    if (origin) $('part-return').onclick=()=>detail(origin.icon,origin.filled);
    for (const b of dialog.querySelectorAll('[data-used]')) {
      const preview=()=>{ink.innerHTML=renderIcon(used.find(i=>key(i)===b.dataset.used),ink.clientWidth || 210,parts);};
      b.onclick=preview;
      b.addEventListener('pointerenter',preview);
      b.addEventListener('pointerleave',()=>{if (!b.matches(':focus-visible')) original();});
      b.addEventListener('focus',preview);
      b.addEventListener('blur',original);
    }
  }

  function guide() {
    const rules = [
      ['BASE-01/03','48 × 48 画板，4–44 px 安全区。常规墨迹宽不超过 38 px、高不超过 36 px，侧视车辆宽度允许到 40 px。'],
      ['BASE-04/05','墨迹居中偏差每轴不超过 0.6 px。光学尺寸 0.75–1.05 作为同组对照参考，方向及单笔画按长度和间距复核。'],
      ['BASE-06/08','默认 2 px 线宽、圆端和圆连接。转向导航用 3 px，普通图标用 currentColor，彩色用于状态。'],
      ['CORNER-02/04','非方向角在 75° 及以上用 R2，小于 75° 用 R1.5。方向尖端用 R1，字形及法规尖角保留。几何圆角受相邻短边长度约束。'],
      ['SEAM-01/03','相接线条需要共顶点。分离笔画净空至少 2 px，轮廓内符号至少 3 px，容器里的文本或内容至少 4 px。'],
      ['STATE-01','关闭状态斜线固定为 M13 13L35 35。断点距斜线中心至少 4 px，保留仍能传达含义的线段。'],
      ['FAM-01/03','同一家族共享主体的位置和比例。线性与面性变体共用几何，面性使用线性描边的外轮廓。'],
    ];
    modal('图标规范',`<div class="modal-form"><p class="muted">默认预设按车机图标规范 v1.2 及 Dashline 图标规则设置。</p><dl class="rule-list">${rules.map(([id,text])=>`<div><dt>${id}</dt><dd>${text}</dd></div>`).join('')}</dl><p class="notice">网页可检查可见轮廓。接缝、净空、法规语义和 Figma 矢量结构需要结合原规范复核。</p><div class="box-actions"><a class="button" href="${iconGuidelines}" target="_blank" rel="noopener noreferrer">车机图标规范 v1.2</a><a class="button" href="${dashlineDesign}" target="_blank" rel="noopener noreferrer">Dashline 设计规则</a></div></div>`,button('close-dialog','关闭','primary'));
  }

  function exportDialog() {
    const current = results().length;
    modal('导出图标库',`<div class="modal-form">
      <label><span class="field-label">导出范围</span><select id="export-scope"><option value="all">全部图标（${allIcons().length} 枚）</option><option value="visible" ${!current?'disabled':''}>当前筛选（${current} ${category==='parts'?'个部件':'枚'}）</option><option value="custom" ${!state.icons.length?'disabled':''}>我的图标（${state.icons.length} 枚）</option></select></label>
      <label><span class="field-label">SVG 输出尺寸</span><select id="export-size"><option value="48">48 px</option><option value="24">24 px</option><option value="32">32 px</option><option value="96">96 px</option></select></label>
      <p class="notice">ZIP 收录独立 SVG、共享部件及其引用清单。项目 JSON 可恢复自定义内容和部件关联。</p></div>`,button('close-dialog','取消')+button('download-zip',`${ui('download')} 下载 ZIP`,'primary'),'compact');
  }

  function exportZip() {
    const scope = $('export-scope').value, pixels = Number($('export-size').value);
    const partSelection = scope==='visible' && category==='parts';
    const icons = partSelection ? [] : scope==='custom' ? state.icons : scope==='visible' ? results() : allIcons();
    const parts = partMap();
    const ids = new Set(scope==='all' ? visibleParts().map(part=>part.id) : partSelection ? results().map(p=>p.id) : icons.flatMap(partRefs));
    for (const id of ids) for (const child of partRefs(parts.get(id))) ids.add(child);
    const entries = icons.map(icon=>[`svg/${key(icon)}.svg`,exportIcon(icon,pixels,parts)]);
    const partManifest = [...ids].map(id=>{
      const part=parts.get(id),file=`parts/${id}.svg`;
      entries.push([file,exportIcon(part,pixels,parts)]);
      return {id,name:part.name,file,...(part.reference?{upstream:part.reference}:{})};
    });
    const scopedProject = {...state,icons:icons.filter(icon=>icon.custom),parts:state.parts.filter(p=>ids.has(p.id))};
    const manifest = icons.map(icon=>{
      const files = {outline:`svg/${key(icon)}.svg`};
      if (hasFill(icon)) {
        files.filled=`variants/${key(icon)}_fill.svg`;
        entries.push([files.filled,exportIcon(icon,pixels,parts,true)]);
      }
      return {id:key(icon),name:icon.name,file:files.outline,variants:files,parts:partRefs(icon),source:icon.reference?'dashline':icon.custom?'custom':'built-in',style:icon.reference?'reference':icon.locked?'fixed':icon.source && !icon.normalize?'preserved':icon.style || 'project',
        ...(icon.reference?{upstream:icon.reference,upstreamFilled:icon.referenceFilled}:icon.centerNote?{review:icon.centerNote}:{})};
    });
    const s = state.style;
    const guideText = `# HMI 图标库造型\n\n画板 48 × 48 px，目标安全区 4–44 px。\n\n当前模式 ${({arc:'圆弧',smooth:'柔化',sharp:'直角'})[s.mode]}\n线宽 ${s.stroke} px\n常规角 R${s.regular}，锐角 R${s.acute}，方向尖端 R${s.tip}\n横向比例 ${s.width}% ，纵向比例 ${s.height}%\n\n展开后的图标 SVG 在 svg/；面性变体在 variants/，共享部件在 parts/。状态 SVG 使用导出时的日夜语义色，单色图标使用 currentColor。\n\n[车机图标规范 v1.2](${iconGuidelines}) · [Dashline 设计规则](${dashlineDesign})\n\n项目 JSON 可导回座舱图标工坊。\n`;
    const upstream={repository:'https://github.com/Paxton0209/Dashline',commit:HmiReference.commit,sourceSha256:HmiReference.sha256};
    entries.push(['project.hmi.json',JSON.stringify({version:1,...scopedProject},null,2)],['manifest.json',JSON.stringify({version:1,viewBox:[0,0,48,48],pixels,style:s,upstream,icons:manifest,parts:partManifest},null,2)],['造型说明.md',guideText]);
    for (const [name,notice] of Object.entries(HmiReference.notices)) entries.push([`licenses/Dashline-${name}`,notice]);
    saveFile('HMI图标库.zip',G.zip(entries));
    toast(`已导出 ${icons.length} 枚图标、${ids.size} 个部件。`,true);
  }

  function backups() {
    modal('项目管理',`<div class="modal-form"><p class="muted">项目在当前浏览器内自动保存。JSON 备份包含图标、共享部件、单图规则及造型预设。</p>
      <div class="box-actions">${button('download-project','下载项目 JSON','primary')}${button('choose-project','导入项目 JSON')}</div>
      <input id="project-file" type="file" accept=".json,application/json" hidden>
      <p class="notice">导入时可合并自定义内容，或用备份替换当前项目。</p>
      <div id="saved-profiles"></div></div>`,button('close-dialog','关闭'),'compact');
    if (state.profiles.length) $('saved-profiles').innerHTML = `<span class="field-label">已保存预设</span>${state.profiles.map((p,i)=>`<div class="result-head"><span>${esc(p.name)}</span><button type="button" class="text-button danger" data-remove-profile="${i}">删除预设</button></div>`).join('')}`;
    $('project-file').addEventListener('change',async event=>{
      const file = event.target.files[0];
      if (!file) return;
      try {
        if (file.size > 10_000_000) throw Error('项目文件大于 10 MB。');
        const incoming = validateProject(JSON.parse(await file.text()));
        if (!$('project-file')) return;
        modal('恢复项目',`<p class="muted">备份中有 ${incoming.icons.length} 枚自定义图标、${incoming.parts.length} 个自定义部件和 ${incoming.profiles.length} 套预设。合并会为同名图标和部件分配新标识，并更新导入图标的引用。</p>`,button('close-dialog','取消')+button('restore-replace','替换当前项目')+button('restore-merge','合并到当前项目','primary'),'compact');
        for (const mode of ['replace','merge']) dialog.querySelector(`[data-action="restore-${mode}"]`).onclick = () => {
          if (mode==='replace') state = {...incoming,theme:state.theme};
          else {
            if (state.icons.length+incoming.icons.length>500 || state.profiles.length+incoming.profiles.length>50 || state.parts.length+incoming.parts.length>100) {setFeedback('合并后的内容数量超过项目上限。');return;}
            const used = new Set(allIcons().map(key));
            const ids = new Set(partMap().keys()), remap = new Map();
            for (const part of incoming.parts) {
              let i=1;
              const original=part.id;
              while (ids.has(part.id)) part.id=`${original.slice(0,42)}_${++i}`;
              remap.set(original,part.id);
              ids.add(part.id);
              state.parts.push(part);
            }
            for (const icon of incoming.icons) {
              icon.id=availableIconId(icon,used);
              for (const layer of icon.shapes || []) {
                if (layer.t==='part' && remap.has(layer.id)) layer.id=remap.get(layer.id);
              }
              used.add(key(icon));state.icons.push(icon);
            }
            state.profiles.push(...incoming.profiles);
          }
          persist();refresh();dialog.close();toast('项目已恢复。');
        };
      } catch (error) {
        event.target.value = '';
        setFeedback(error instanceof SyntaxError ? 'JSON 格式无法读取。' : error.message);
      }
    });
  }

  function saveProfileDialog() {
    modal('保存造型预设',`<form id="profile-form" class="modal-form"><label><span class="field-label">预设名称</span><input id="profile-name" required maxlength="40" placeholder="例如：中控台线框" autofocus></label></form>`,`<button type="submit" class="button primary" form="profile-form">保存预设</button>`,'compact');
    $('profile-form').onsubmit = event=>{
      event.preventDefault();
      const name = $('profile-name').value.trim();
      if (!name) {setFeedback('请输入预设名称。');return;}
      const index = state.profiles.findIndex(p=>p.name === name);
      if (index < 0 && state.profiles.length>=50) {setFeedback('最多可保存 50 套预设。');return;}
      const put = index < 0 ? state.profiles.length : index;
      const profile = {name,style:{...state.style}};
      const save = ()=>{state.profiles[put]=profile;state.preset=`user:${put}`;persist();syncStyle(true);dialog.close();toast('造型预设已保存。');};
      if (index >= 0) {
        modal('更新同名预设',`<p class="muted">将用当前参数更新「${esc(name)}」。</p>`,button('close-dialog','取消')+button('overwrite-profile','更新预设','primary'),'compact');
        dialog.querySelector('[data-action="overwrite-profile"]').onclick = save;
      } else save();
    };
    $('profile-name').focus();
  }

  function saveCustom(icon, original) {
    const index = original ? state.icons.findIndex(i=>key(i)===key(original)) : -1;
    if (index < 0 && state.icons.length>=500) throw Error('当前项目最多可保存 500 枚自定义图标。');
    if (allIcons().some(other=>other!==state.icons[index] && key(other)===key(icon))) throw Error('同一分类中已存在这个英文标识。');
    if (index >= 0) state.icons[index] = icon;
    else state.icons.push(icon);
    category = 'custom';
    $('query').value = '';
    persist();
    refresh();
    detail(icon);
    toast('图标已保存到「我的图标」。',true);
  }

  function savePart(part, original) {
    if (!G.idOK(part.id) || (!part.source && !part.shapes.every(s=>shapeOK(s)))) throw Error('部件包含无效的图形。');
    if (!original && partMap().has(part.id)) throw Error('已存在这个部件标识。');
    const index=state.parts.findIndex(p=>p.id===part.id);
    if (index<0 && state.parts.length>=100) throw Error('当前项目最多可保存 100 个部件。');
    if (index>=0) state.parts[index]=part;
    else state.parts.push(part);
    category='parts';
    $('query').value='';
    persist();refresh();
    partDetail(part);
    toast(`部件已保存，${partUsers(part).length} 枚关联图标已更新。`,true);
  }

  async function copySvg() {
    const value = exportIcon(activeIcon,48,partMap(),activeFill);
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
      else throw Error();
    } catch {
      const text = document.createElement('textarea');
      Object.assign(text.style,{position:'absolute',top:'0',opacity:'0'});
      text.value = value;dialog.append(text);text.select();
      const copied = document.execCommand('copy');text.remove();
      if (!copied) {setFeedback('浏览器禁用了剪贴板，可使用「下载 SVG」。');return;}
    }
    toast('SVG 已复制。',true);
  }

  const actions = {
    guide,export:exportDialog,theme:toggleTheme,
    'close-dialog':()=>dialog.close(),'clear-search':()=>{$('query').value='';renderCatalog();$('query').focus();},
    'reset-style':()=>{setStyle(G.BASE,'standard');persist();},'save-profile':saveProfileDialog,
    new:()=>window.HmiEditor.open(null,category),'edit-icon':()=>window.HmiEditor.open(activeIcon,activeIcon.category),
    'new-part':()=>window.HmiEditor.open(null,'part'),'edit-part':()=>window.HmiEditor.open(activeIcon,'part'),
    'copy-svg':copySvg,'download-svg':()=>saveFile(`${activeIcon.id}${activeFill?'_fill':''}.svg`,exportIcon(activeIcon,48,partMap(),activeFill),'image/svg+xml'),
    'remove-part':()=>{
      const item=activeIcon;
      const original=C.parts.get(item.id);
      if (!original && partUsers(item).length) return;
      const label=original?'恢复内置部件':'删除部件';
      modal(label,`<p class="muted">${original?`恢复「${esc(item.name)}」的原始几何，并更新引用图标。`:`从项目删除「${esc(item.name)}」。`}</p>`,button('part-back','取消')+button('part-confirm',label,'danger'),'compact');
      dialog.querySelector('[data-action="part-back"]').onclick=()=>partDetail(item);
      dialog.querySelector('[data-action="part-confirm"]').onclick=()=>{
        state.parts=state.parts.filter(p=>p.id!==item.id);persist();refresh();
        if (original) partDetail(original);
        else dialog.close();
      };
    },
    'delete-icon':()=>{
      const item = activeIcon;
      modal('删除自定义图标',`<p class="muted">从当前项目删除「${esc(item.name)}」？</p>`,button('cancel-delete','取消')+button('confirm-delete','删除图标','danger'),'compact');
      dialog.querySelector('[data-action="cancel-delete"]').onclick=()=>detail(item);
      dialog.querySelector('[data-action="confirm-delete"]').onclick=()=>{
        state.icons=state.icons.filter(i=>i!==item);persist();refresh();dialog.close();toast('图标已删除。');
      };
    },
    'download-zip':exportZip,backup:backups,
    'download-project':()=>saveFile('HMI项目.hmi.json',serialize(),'application/json'),
    'choose-project':()=>$('project-file').click(),
  };

  $('module-nav').innerHTML=DashnoteShell.navigation('icons','../');
  $('module-theme').innerHTML=DashnoteShell.themeButton('data-action="theme"');
  const compactToolbar = matchMedia('(max-width:680px)');
  const stackedSidebar = matchMedia('(max-width:860px)');
  function layoutToolbar() {
    const actions = $('catalog-actions');
    document.querySelector('.catalog-more').hidden = !compactToolbar.matches;
    if (!compactToolbar.matches && actions.matches(':popover-open')) actions.hidePopover();
    actions.toggleAttribute('popover',compactToolbar.matches);
  }
  compactToolbar.addEventListener('change',layoutToolbar);
  layoutToolbar();
  const sidebar=document.querySelector('.sidebar');
  new ResizeObserver(()=>{
    sidebar.closest('.shell').style.setProperty('--icon-sidebar-height',stackedSidebar.matches?`${sidebar.offsetHeight}px`:'0px');
  }).observe(sidebar);
  document.querySelectorAll('[data-ui]').forEach(el=>{el.innerHTML=ui(el.dataset.ui);});
  document.addEventListener('click',event=>{
    const item = event.target.closest('button');
    if (!item) return;
    if (item.dataset.category) {
      category=item.dataset.category;$('query').value='';renderCategories();renderCatalog();
      $('categories').querySelector(`[data-category="${category}"]`)?.focus({preventScroll:true});
      if (window.scrollY) window.scrollTo(0,0);
    }
    if (item.dataset.icon) detail(allIcons().find(icon=>key(icon)===item.dataset.icon));
    if (item.dataset.part) {
      const origin=item.dataset.instance==null?null:{icon:activeIcon,index:Number(item.dataset.instance),filled:activeFill};
      partDetail(partMap().get(item.dataset.part),origin);
    }
    if (item.dataset.mode) {setStyle({...state.style,mode:item.dataset.mode},'current');persist();}
    if (item.dataset.action) actions[item.dataset.action]?.();
    if (item.dataset.removeProfile != null) {
      const i = Number(item.dataset.removeProfile);
      const name = state.profiles[i].name;
      modal('删除造型预设',`<p class="muted">从项目删除「${esc(name)}」？</p>`,button('profile-back','取消')+button('profile-remove','删除预设','danger'),'compact');
      dialog.querySelector('[data-action="profile-back"]').onclick = backups;
      dialog.querySelector('[data-action="profile-remove"]').onclick = ()=>{
        state.profiles.splice(i,1);
        if (state.preset.startsWith('user:')) {
          const selected = Number(state.preset.slice(5));
          state.preset = selected===i ? 'current' : `user:${selected>i ? selected-1 : selected}`;
        }
        persist();syncStyle(true);backups();toast('预设已删除。',true);
      };
    }
  });
  $('query').addEventListener('input',renderCatalog);
  $('size').addEventListener('change',()=>{state.size=Number($('size').value);persist();renderCatalog();});
  $('preset').addEventListener('change',()=>{
    const option=$('preset').value;
    if (option==='current') {setStyle(state.style,'current');persist();return;}
    const value = option.startsWith('user:') ? state.profiles[Number(option.slice(5))]?.style : G.PRESETS[option];
    if (value) {setStyle(value,option);persist();}
  });
  $('style-controls').addEventListener('input',event=>{
    const el=event.target, {rule}=el.dataset;
    if (!rule || !Number.isFinite(el.valueAsNumber)) return;
    setStyle({...state.style,[rule]:el.valueAsNumber},'current',el);
  });
  $('style-controls').addEventListener('change',()=>{syncStyle();persist();});
  document.addEventListener('keydown',event=>{
    if (event.key==='/' && !dialog.open && !event.target.closest('input,textarea,select,[contenteditable]')) {
      event.preventDefault();$('query').focus();
    }
  });
  window.HmiApp = { $, esc, modal, button, setFeedback, detail, partDetail, saveCustom, savePart, partMap, partUsers, visibleParts, artboardGuides, G, C,
    getStyle:()=>state.style,getTheme:()=>state.theme,getActiveFill:()=>activeFill };
  refresh();
  if (initialWarning) toast(initialWarning);
})();
