(() => {
  const data = window.HmiDashlineAssets;
  const catalog = window.HmiCatalog;
  const {entries, mappings, variants} = data;
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const partId = key => `dashline_${key.slice(5)}`;
  const names = {
    car_front:'车辆正视',seat:'座椅',car_side:'车辆侧视',steering_wheel:'方向盘',mirror:'外后视镜',car_top:'车辆俯视',
    climate_occupant:'空调乘员',climate_occupant_outline:'空调乘员轮廓',car_rear:'车辆后视',pedestrian:'行人',
    child_symbol:'儿童',chevron:'折角箭头',lane_lines:'车道线',repeat_arrows:'循环箭头',direction_arrow:'方向箭头',
    curved_airflow_arrow:'弯曲气流箭头',lane_change_arrow:'变道箭头',lane_change_markings:'变道标记',navigation_pointer:'导航指针',
    turn_signal_arrow:'转向灯箭头',maneuver_arrowhead:'路口导航箭头',maneuver_stem:'直行箭杆',heart:'心形',
    badge_check:'确认徽标',badge_ban:'禁止徽标',brake_ring:'制动环',parking_letter:'泊车字母 P',feedback_ring:'反馈圆环',
    toll_currency:'收费货币符号',collision_flash:'碰撞闪光',recognition_frame:'识别框',off_slash:'关闭状态斜线',
    pm25_label:'PM2.5 标签',air_quality_badge:'空气质量徽标',thermometer:'温度计',heat:'暖风',fan:'空调风扇',moon:'月亮',
    z:'睡眠字母 Z',weather_cloud:'天气云朵',sun_on_horizon:'地平线太阳',windshield_airflow:'前风挡',heat_wave:'热流曲线',
    pin:'地图标记',speaker:'扬声器',lock:'挂锁',phone:'电话听筒',bluetooth:'蓝牙',parking_corners:'泊车框角',screen:'屏幕',
    transfer_tray:'上传下载托盘',media_badge_frame:'媒体徽标框',lock_body:'锁身',phone_frame:'手机边框',lock_shackle:'锁梁',
    speaker_wave:'扬声器声波',signal_arc:'无线信号弧',card_frame:'卡片边框',bell:'铃铛',wifi:'无线网络',mic:'麦克风',
    eye:'可见性眼睛',headphones:'耳机',message:'消息气泡',zoom_lens:'缩放镜头',bolt:'充电闪电',headlamp:'车灯',
    plug:'充电插头',battery_shell:'电池外壳',wiper:'雨刷',low_beam_rays:'近光灯光线',high_beam_rays:'远光灯光线',
    camera:'相机',video_camera:'摄像机',play_triangle:'播放三角',pause_bar:'播放条',plus_mark:'加号',
  };
  const icons = new Map(catalog.icons.map(icon=>[`${icon.category}/${icon.id}`,icon]));
  for (const [key,local] of Object.entries(mappings)) {
    const icon=icons.get(local);
    if (!icon) throw Error(`未知的 Dashline 图标映射 ${local}`);
    Object.assign(icon,{reference:key,referenceFilled:variants[key]});
  }
  for (const [key,entry] of Object.entries(entries)) {
    if (!entry.bounds) continue;
    const id=partId(key);
    catalog.parts.set(id,{id,name:names[key.slice(5)],tags:entry.title,category:'part',reference:key,shapes:[]});
  }

  const entryFor = (icon,filled) => entries[filled && icon.referenceFilled || icon.reference];
  const instances = (icon,filled) => (entryFor(icon,filled)?.instances || []).map((item,index)=>({
    layer:{t:'part',id:partId(item.key)},index,
  }));
  let serial=0;

  function uniqueIds(markup,uid) {
    return markup.replace(/\bid="([\w.-]+)"/g,(_,id)=>`id="${uid}${id}"`)
      .replace(/url\(#([\w.-]+)\)/g,(_,id)=>`url(#${uid}${id})`);
  }

  const themeColors = theme => data.colors[theme] || data.colors.light;
  const colorVariable = key => `--hmi-dashline-${key}`;

  function applyTheme(theme,style) {
    for (const [key,color] of Object.entries(themeColors(theme))) style.setProperty(colorVariable(key),color);
  }

  function paint(key,{theme,liveTheme}) {
    const color=themeColors(theme)[key];
    return color && liveTheme ? `var(${colorVariable(key)},${color})` : color;
  }

  function colors(markup,options) {
    return markup.replace(/style="(stroke|fill|color):var\(--([\w-]+)\)"/g,(match,attr,key)=>{
      const color=paint(key,options);
      return color ? `${attr}="${color}"` : match;
    }).replace(/var\(--([\w-]+)\)/g,(match,key)=>paint(key,options) || match);
  }

  function exactPreview(icon,style,parts,options) {
    const asset=entryFor(icon,options.filled);
    const references=asset.instances || [];
    const edited=references.some(item=>parts?.get(partId(item.key))?.custom);
    if (!edited && options.focus==null) return asset.body;
    if (!asset.assembly) return asset.body;

    const root=new DOMParser().parseFromString(`<svg xmlns="${svgNamespace}">${asset.assembly}</svg>`,'image/svg+xml').documentElement;
    const find = index=>root.querySelector(`[data-hmi-instance="${index}"]`);
    if (edited) references.forEach((item,index)=>{
      const replacement=parts.get(partId(item.key));
      const node=find(index);
      if (!replacement?.custom || !node) return;
      const [x,y,w,h]=item.box, [a,b,c,d]=entries[item.key].bounds;
      const sx=c && w ? w/c : d && h ? h/d : 1;
      const sy=d && h ? h/d : sx;
      const {theme,liveTheme,palette}=options;
      const svg=HmiGeometry.svg(replacement,style,48,parts,{theme,liveTheme,palette});
      const body=svg.replace(/^<svg[^>]*>|<\/svg>$/g,'');
      node.innerHTML=`<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" transform="translate(${x} ${y}) scale(${sx} ${sy}) translate(${-a} ${-b})">${body}</g>`;
    });
    const active=find(options.focus);
    if (active && !active.closest('defs,mask,clipPath')) fadeUnselected(root,active);
    return root.innerHTML;
  }

  function fadeUnselected(node,active) {
    for (const child of node.children) {
      if (child===active || child.matches('defs,mask,clipPath,linearGradient')) continue;
      if (child.contains(active)) fadeUnselected(child,active);
      else child.setAttribute('opacity',Number(child.getAttribute('opacity') || 1)*.38);
    }
  }

  function fragment(icon,style,options) {
    const body=HmiGeometry.reformReferenceBody(entryFor(icon).body,style);
    return `<g fill="none" stroke="none">${uniqueIds(colors(body,options),`dr${++serial}-`)}</g>`;
  }

  function render(icon,style,pixels,parts,options) {
    const ink=colors(exactPreview(icon,style,parts,options),options);
    const body=uniqueIds(HmiGeometry.reformReferenceBody(ink,style),`dr${++serial}-`);
    const transform=style.width===100 && style.height===100 ? '' :
      ` transform="translate(24 24) scale(${style.width/100} ${style.height/100}) translate(-24 -24)"`;
    const color=options.palette ? '' : ` style="color:${paint('icon',options)}"`;
    return `<svg xmlns="${svgNamespace}" width="${pixels}" height="${pixels}" viewBox="0 0 48 48" fill="none" aria-hidden="true"${color}><g class="glyph"${transform}>${body}</g></svg>`;
  }

  window.HmiReference = {render,fragment,instances,applyTheme,notices:data.notices,commit:data.commit,sha256:data.sha256};
})();
