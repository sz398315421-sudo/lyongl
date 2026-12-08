(() => {
  const { $,esc,modal,button,setFeedback,detail,partDetail,saveCustom,savePart,partMap,partUsers,visibleParts,artboardGuides,G,C,getStyle,getTheme,getActiveFill } = HmiApp;
  const numberInput = (key,value,min,max) => `<input type="number" data-coordinate="${key}" value="${value}" min="${min}" max="${max}" step="any" aria-label="${key}">`;
  const labeled = (label,control) => `<label><span class="field-label">${label}</span>${control}</label>`;
  const modeNames = {arc:'圆弧',smooth:'柔化',sharp:'直角'};
  const shapeNames = {poly:'折线',rect:'矩形',circle:'圆形',ellipse:'椭圆',path:'原始曲线'};

  function open(item, chosenCategory) {
    const partMode=chosenCategory==='part';
    const editing = item && (item.custom || partMode) ? item : null;
    const category = item?.category || (C.categories.some(c=>c.id===chosenCategory) ? chosenCategory : 'general');
    const shapes = structuredClone(item?.reference ? [] : item?.shapes || []);
    const stroke = item?.stroke || 2;
    const offset = item?.reference ? undefined : item?.offset;
    const layoutScale = item?.reference ? 1 : item?.layoutScale ?? 1;
    const drawnIcon = () => ({shapes,stroke,offset,layoutScale});
    let tab = item?.source || item?.reference ? 'svg' : 'draw';
    let selected = shapes.length ? 0 : -1;
    let draft = [];
    let drawing = false;
    let dragging = null;
    const originalSource=item?.reference ? G.svg(item,G.BASE,48,partMap(),{theme:getTheme(),filled:getActiveFill(),palette:G.PALETTES[getTheme()]}) :
      item?.knockout ? G.svg(item,getStyle(),48,partMap()) : item?.source;
    let imported = originalSource ? G.importSvg(originalSource) : null;
    let reparseTimer;
    const spec = item?.style || getStyle();
    const label = partMode ? (editing?'编辑部件':'添加部件') : editing ? '编辑图标' : item ? '复制并编辑图标' : '添加图标';
    const parts=partMap();
    modal(label,`<form class="modal-form" id="icon-form">
      <div class="field-pair">
        ${labeled('中文名称',`<input id="icon-name" maxlength="40" required value="${esc(item ? editing ? item.name : item.name+'副本' : '')}" placeholder="例如：语音快捷入口">`)}
        ${labeled('英文标识',`<input id="icon-id" required maxlength="48" pattern="[a-z][a-z0-9_]{0,47}" value="${item ? editing ? item.id : item.id.slice(0,43)+'_copy' : ''}" placeholder="${partMode?'例如 seat_shell':'voice_shortcut'}"${partMode&&editing?' readonly':''}>`)}
        ${partMode?'':`
        ${labeled('分类',`<select id="icon-category">${C.categories.map(c=>`<option value="${c.id}"${c.id===category?' selected':''}>${c.label}</option>`).join('')}</select>`)}
        ${labeled('搜索关键词',`<input id="icon-tags" maxlength="100" value="${esc(item?.tags || '')}" placeholder="可填写同义词或英文关键词">`)}
        `}
      </div>
      ${partMode?`<p class="notice">${editing?`修改后将更新 ${partUsers(editing).length} 枚引用此部件的图标。`:'绘制可重复使用的造型，保存后可在图标编辑器中添加。'}</p>`:''}
      <div class="editor-tools" role="group" aria-label="图形来源">
        <button type="button" class="button" data-tab="draw">绘制造型</button>
        <button type="button" class="button" data-tab="svg">导入或编辑 SVG</button>
      </div>
      <div class="editor-grid">
        <div class="draw-column">
          <div class="draw-stage"><div class="test-grid">${artboardGuides()}<div class="zoom-ink" id="editor-ink"></div>
            <svg class="drawing-layer" id="drawing-layer" viewBox="0 0 48 48" aria-hidden="true"></svg>
          </div></div>
          <p class="notice" id="editor-hint"></p>
        </div>
        <div>
          <div class="modal-form" id="draw-fields">
            <div class="editor-tools">
              <button type="button" class="button" id="draw-poly">画折线</button><button type="button" class="button" id="draw-rect">加矩形</button><button type="button" class="button" id="draw-circle">加圆形</button><button type="button" class="button" id="draw-ellipse">加椭圆</button>
            </div>
            ${partMode?'':`<div class="preset-row"><select id="insert-part" aria-label="选择共享部件">${visibleParts().map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select><button type="button" class="button" id="add-part-layer">添加部件</button></div>`}
            <div id="finish-drawing" class="editor-tools" hidden>
              <button type="button" class="button" id="finish-open">结束折线</button><button type="button" class="button" id="finish-closed">闭合轮廓</button><button type="button" class="button" id="cancel-path">取消</button>
            </div>
            ${labeled('图层','<select id="shape-picker"></select>')}
            <div id="shape-fields"></div>
            <div class="editor-tools"><button type="button" class="button danger" id="remove-shape">移除图层</button></div>
          </div>
          <div class="modal-form" id="svg-fields" hidden>
            <label class="field-label">选择 SVG 文件<input id="svg-file" type="file" accept=".svg,image/svg+xml"></label>
            ${labeled('SVG 源代码',`<textarea id="svg-source" class="mono" spellcheck="false" placeholder="&lt;svg viewBox=&quot;0 0 48 48&quot;&gt;…&lt;/svg&gt;">${esc(originalSource || '')}</textarea>`)}
            <label><input id="svg-normalize" type="checkbox"${item?.reference || item?.normalize===false?'':' checked'}> 应用造型规范</label>
            <p class="notice">支持路径、框、圆、分组及内部蒙版。导入后换算到 48 画板。结构化折线和矩形可重算圆角，复杂曲线路径保留。</p>
          </div>
        </div>
      </div>
      <div${partMode?' hidden':''}>
        <label><input id="use-own-style" type="checkbox"${item?.style?' checked':''}> 此图标使用独立造型参数</label>
        <div class="field-pair range-extra" id="own-style">
          ${labeled('轮廓转角',`<select id="own-mode">${Object.entries(modeNames).map(([k,v])=>`<option value="${k}"${k===spec.mode?' selected':''}>${v}</option>`).join('')}</select>`)}
          ${Object.entries({stroke:'线宽（px）',regular:'常规圆角（px）',acute:'锐角圆角（px）',tip:'方向尖端（px）',width:'横向比例（%）',height:'纵向比例（%）'}).map(([k,v])=>{
            const [min,max]=G.limits[k];
            return labeled(v,`<input data-own="${k}" type="number" min="${min}" max="${max}" step="any" value="${spec[k]}">`);
          }).join('')}
        </div>
      </div>
    </form>`,`${button('editor-cancel','取消')}<button type="submit" class="button primary" form="icon-form">${partMode?'保存部件':'保存图标'}</button>`,'wide');
    const layer = $('drawing-layer');

    function style() {
      if (!$('use-own-style').checked) return getStyle();
      return G.profile({mode:$('own-mode').value,...Object.fromEntries([...$('own-style').querySelectorAll('[data-own]')].map(el=>[el.dataset.own,el.valueAsNumber]))});
    }

    function updateStyleFields() {
      const enabled = $('use-own-style').checked && (tab==='draw' || $('svg-normalize').checked);
      $('own-style').hidden = !enabled;
      $('own-style').querySelectorAll('input,select').forEach(el=>{el.disabled=!enabled;});
      $('use-own-style').disabled = tab==='svg' && !$('svg-normalize').checked;
    }

    function shapeHandles(shape) {
      if (!shape) return [];
      if (shape.t==='part') return [{x:24+shape.x,y:24+shape.y,i:0}];
      if (shape.t==='poly') return shape.p.map(([x,y],i)=>({x,y,i}));
      if (shape.t==='rect') return [{x:shape.x,y:shape.y,i:0},{x:shape.x+shape.w,y:shape.y+shape.h,i:1}];
      if (shape.t==='circle') return [{x:shape.x,y:shape.y,i:0},{x:shape.x+shape.r,y:shape.y,i:1}];
      if (shape.t==='ellipse') return [{x:shape.x,y:shape.y,i:0},{x:shape.x+shape.rx,y:shape.y+shape.ry,i:1}];
      return [];
    }
    function preview() {
      const formStyle = style();
      const incoming = tab==='draw' ? drawnIcon() : imported && {source:imported.source,normalize:$('svg-normalize').checked,...(item?.source?{offset}:{})};
      const ink=$('editor-ink');
      ink.innerHTML = incoming ? G.svg(incoming,formStyle,ink.clientWidth || 300,parts,{theme:getTheme(),liveTheme:true}) : '';
      if (tab!=='draw') {layer.innerHTML='';return;}
      const display = point=>point.map((value,axis)=>{
        const scale=(axis?formStyle.height:formStyle.width)/100;
        return 24+((value-24)*layoutScale+(offset?.[axis] || 0))*scale;
      });
      if (drawing) {
        const coords = draft.map(display);
        layer.innerHTML = `<polyline class="draft" points="${coords.map(p=>p.join(',')).join(' ')}"/>${coords.map(([x,y])=>`<circle class="handle" cx="${x}" cy="${y}" r=".62"/>`).join('')}`;
      } else {
        layer.innerHTML = shapeHandles(shapes[selected]).map(({x,y,i})=>{
          const p = display([x,y]);
          return `<circle class="handle" data-handle="${i}" cx="${p[0]}" cy="${p[1]}" r=".9"/>`;
        }).join('');
      }
    }

    function updateShapeFields() {
      const shape=shapes[selected];
      $('shape-picker').innerHTML = shapes.length ? shapes.map((s,i)=>`<option value="${i}">${i+1} · ${s.t==='part'?`部件：${esc(parts.get(s.id)?.name || s.id)}`:shapeNames[s.t]}${s.closed?'（闭合）':''}</option>`).join('') : '<option value="-1">暂无图层</option>';
      $('shape-picker').value=selected;
      $('remove-shape').disabled=!shape;
      $('shape-picker').disabled=!shape;
      if (!shape) {$('shape-fields').innerHTML='';return;}
      const fill = `<label><input id="shape-fill" type="checkbox"${shape.fill?' checked':''}> 实心填充</label>`;
      if (shape.t==='part') {
        const props={x:['水平位移',-48,48],y:['垂直位移',-48,48],scale:['比例',.15,2],rotation:['旋转（度）',-360,360]};
        $('shape-fields').innerHTML = `<div class="field-pair">${Object.entries(props).map(([k,[name,min,max]])=>labeled(name,numberInput(k,shape[k],min,max))).join('')}</div>
          <label><input id="part-flip" type="checkbox"${shape.flip?' checked':''}> 水平镜像</label>`;
      } else if (shape.t==='poly') {
        $('shape-fields').innerHTML = `<div class="field-label">顶点 X / Y · 勾选方向尖端</div><div class="point-list">${shape.p.map(([x,y],i)=>`<label>${i+1}${numberInput(`x${i}`,x,-96,144)}${numberInput(`y${i}`,y,-96,144)}<input type="checkbox" data-tip="${i}" aria-label="顶点 ${i+1} 为方向尖端"${shape.tips?.includes(i)?' checked':''}${!shape.closed && (i===0 || i===shape.p.length-1)?' disabled':''}></label>`).join('')}</div><label><input id="shape-close" type="checkbox"${shape.closed?' checked':''}${shape.p.length<3?' disabled':''}> 闭合轮廓</label> ${shape.closed ? fill : ''}`;
      } else if (shape.t==='path') {
        $('shape-fields').innerHTML = `${labeled('路径 d',`<textarea id="shape-path" class="mono" spellcheck="false">${esc(shape.d)}</textarea>`)}${fill}`;
      } else {
        const props = shape.t==='rect' ? {x:'起点 X',y:'起点 Y',w:'宽度',h:'高度'} : shape.t==='circle'
          ? {x:'圆心 X',y:'圆心 Y',r:'半径'} : {x:'中心 X',y:'中心 Y',rx:'横向半径',ry:'纵向半径'};
        $('shape-fields').innerHTML=`<div class="field-pair">${Object.entries(props).map(([k,v])=>labeled(v,numberInput(k,shape[k],k==='x'||k==='y'?-96:.05,144))).join('')}</div>${fill}`;
      }
    }

    function setTab(next) {
      if (next==='svg' && tab!=='svg' && !imported && !$('svg-source').value && shapes.length) {
        $('svg-source').value=G.svg(drawnIcon(),style(),48,parts);
        imported=G.importSvg($('svg-source').value);
      }
      tab=next;
      $('draw-fields').hidden=tab!=='draw';
      $('svg-fields').hidden=tab!=='svg';
      layer.hidden=tab!=='draw';
      document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));
      updateStyleFields();
      setFeedback('');
      refreshDrawing();
    }
    function refreshDrawing() {
      $('finish-drawing').hidden=!drawing;
      $('finish-open').disabled=draft.length<2;
      $('finish-closed').disabled=draft.length<3;
      $('draw-poly').setAttribute('aria-pressed',drawing);
      $('editor-hint').textContent = tab==='svg' ? '网格和几何框用于校准轮廓。源文件有位图、文本或外部引用时，请先转换为路径。'
        : drawing ? '在画板点选顶点，再选择结束折线或闭合轮廓。'
          : '在右侧添加基本图形。可拖动当前图层的控制点，或在右侧输入坐标。';
      preview();
    }
    function updateSelection() {updateShapeFields();refreshDrawing();}
    function addShape(shape) {
      if (shapes.length>=100) {setFeedback('单个图标最多包含 100 个图层。');return;}
      shapes.push(shape); selected=shapes.length-1; updateSelection();
    }
    function point(event) {
      const pt=layer.createSVGPoint();pt.x=event.clientX;pt.y=event.clientY;
      const p=pt.matrixTransform(layer.getScreenCTM().inverse()), s=style();
      return [p.x,p.y].map((n,i)=>{
        const scale=(i?s.height:s.width)/100;
        const position=24+((n-24)/scale-(offset?.[i] || 0))/layoutScale;
        return Math.max(0,Math.min(48,Math.round(position*2)/2));
      });
    }
    function finish(closed) {
      if (draft.length < (closed?3:2)) return;
      if (closed && Math.hypot(draft[0][0]-draft.at(-1)[0],draft[0][1]-draft.at(-1)[1])<.05) draft.pop();
      if (draft.length<3 && closed) {setFeedback('闭合轮廓需要至少三个不同的顶点。');return;}
      const shape={t:'poly',p:draft,closed,tips:[]};
      draft=[];drawing=false;addShape(shape);
    }
    function updateSvg(showError = true) {
      const source = $('svg-source').value.trim();
      try {
        imported=source ? G.importSvg(source) : null;
        setFeedback(imported?.removed ? '已移除不支持的属性或元素，请对照源图检查预览。' : '');
      } catch (error) {
        imported=null;
        if (showError) setFeedback(error.message);
      }
      preview();
    }

    $('dialog').querySelector('[data-action="editor-cancel"]').onclick=()=>item ? (partMode?partDetail(item):detail(item)) : $('dialog').close();
    document.querySelectorAll('[data-tab]').forEach(b=>{b.onclick=()=>setTab(b.dataset.tab);});
    $('draw-poly').onclick=()=>{drawing=true;draft=[];setFeedback('');refreshDrawing();};
    $('draw-rect').onclick=()=>addShape({t:'rect',x:11,y:11,w:26,h:26});
    $('draw-circle').onclick=()=>addShape({t:'circle',x:24,y:24,r:14});
    $('draw-ellipse').onclick=()=>addShape({t:'ellipse',x:24,y:24,rx:16,ry:12});
    if (!partMode) $('add-part-layer').onclick=()=>addShape({t:'part',id:$('insert-part').value,x:0,y:0,scale:1,rotation:0,flip:false});
    $('finish-open').onclick=()=>finish(false);
    $('finish-closed').onclick=()=>finish(true);
    $('cancel-path').onclick=()=>{drawing=false;draft=[];refreshDrawing();};
    $('shape-picker').onchange=()=>{selected=Number($('shape-picker').value);updateSelection();};
    $('remove-shape').onclick=()=>{shapes.splice(selected,1);selected=Math.min(selected,shapes.length-1);updateSelection();};
    $('shape-fields').oninput=event=>{
      const shape = shapes[selected], el=event.target, key=el.dataset.coordinate;
      if (!shape) return;
      if (key && Number.isFinite(el.valueAsNumber)) {
        const n=Math.max(Number(el.min),Math.min(Number(el.max),el.valueAsNumber));
        if (shape.t==='poly') shape.p[Number(key.slice(1))][key[0]==='x'?0:1]=n;
        else shape[key]=n;
      }
      if (el.dataset.tip!=null) {
        const i=Number(el.dataset.tip), tips=shape.tips || [];
        shape.tips=el.checked?[...tips,i]:tips.filter(t=>t!==i);
      }
      if (el.id==='shape-close') {shape.closed=el.checked;if (!shape.closed) shape.fill=false;updateShapeFields();}
      if (el.id==='shape-fill') shape.fill=el.checked;
      if (el.id==='part-flip') shape.flip=el.checked;
      if (el.id==='shape-path') {
        if (!/^[\d\s,.+\-MmLlHhVvCcSsQqTtAaZzEe]+$/.test(el.value)) {setFeedback('路径 d 含有无效字符。');return;}
        shape.d=el.value;
      }
      setFeedback('');preview();
    };
    $('shape-fields').onchange=event=>{
      if (!event.target.dataset.coordinate) return;
      const value=Number(event.target.value);
      if (!Number.isFinite(value) || value<Number(event.target.min) || value>Number(event.target.max) || !event.target.value) updateShapeFields();
    };
    layer.onpointerdown=event=>{
      if (tab!=='draw' || event.button!==0) return;
      const p=point(event);
      if (drawing && draft.length<400 && !draft.some((q,i)=>i===draft.length-1 && p[0]===q[0] && p[1]===q[1])) {
        draft.push(p);refreshDrawing();
      } else if (!drawing && event.target.dataset.handle!=null) {
        dragging=Number(event.target.dataset.handle);
        layer.setPointerCapture(event.pointerId);
      }
    };
    layer.onpointermove=event=>{
      if (dragging==null) return;
      const [x,y]=point(event), s=shapes[selected];
      if (s.t==='poly') s.p[dragging]=[x,y];
      else if (s.t==='part') {s.x=x-24;s.y=y-24;}
      else if (!dragging) {s.x=x;s.y=y;}
      else if (s.t==='rect') {s.w=Math.max(.5,x-s.x);s.h=Math.max(.5,y-s.y);}
      else if (s.t==='circle') s.r=Math.max(.5,Math.abs(x-s.x));
      else if (s.t==='ellipse') {s.rx=Math.max(.5,Math.abs(x-s.x));s.ry=Math.max(.5,Math.abs(y-s.y));}
      preview();
    };
    function release() {if (dragging!=null) {dragging=null;updateShapeFields();}}
    layer.onpointerup=release;layer.onpointercancel=release;layer.onlostpointercapture=release;
    $('svg-source').oninput=()=>{
      clearTimeout(reparseTimer);
      const input=$('svg-source');
      reparseTimer=setTimeout(()=>{if (input.isConnected && tab==='svg') updateSvg();},180);
    };
    $('svg-file').onchange=async event=>{
      const file=event.target.files[0];
      if (!file) return;
      if (file.size>180000) {setFeedback('SVG 文件大于 180 KB。');event.target.value='';return;}
      try {
        const source=await file.text();
        if (!event.target.isConnected) return;
        $('svg-source').value=source;
        updateSvg();
      } catch {if (event.target.isConnected) setFeedback('无法读取 SVG 文件。');}
      event.target.value='';
    };
    $('svg-normalize').onchange=()=>{updateStyleFields();preview();};
    $('use-own-style').onchange=()=>{updateStyleFields();preview();};
    $('own-style').oninput=preview;
    $('icon-form').onsubmit=async event=>{
      event.preventDefault();
      setFeedback('');
      try {
        const name=$('icon-name').value.trim(), id=$('icon-id').value.trim();
        if (!name || !G.idOK(id)) throw Error('请填写中文名称和有效的英文标识。');
        const own=$('use-own-style').checked && !$('use-own-style').disabled ? style() : null;
        const icon={name,id,category:partMode?'part':$('icon-category').value,tags:partMode?'':$('icon-tags').value.trim(),custom:true,...(own?{style:own}:{})};
        if (tab==='draw') {
          if (drawing) throw Error('请先完成正在绘制的折线。');
          if (!shapes.length) throw Error('请在画板中添加至少一个图形。');
          if (shapes.some(s=>s.t==='poly' && s.p.some((p,i,a)=>(i || s.closed) && Math.hypot(p[0]-a.at(i-1)[0],p[1]-a.at(i-1)[1])<.05))) throw Error('折线包含重复的相邻顶点，请移动顶点。');
          Object.assign(icon,{shapes,stroke,...(offset?{offset}:{}),...(layoutScale!==1?{layoutScale}:{})});
        } else {
          const sanitized = G.importSvg($('svg-source').value.trim());
          Object.assign(icon,{source:sanitized.source,normalize:$('svg-normalize').checked,...(partMode?{shapes:[]}:{}),...(item?.source&&offset?{offset}:{})});
        }
        const form=event.currentTarget, submit=$('dialog').querySelector('[type="submit"]');
        submit.disabled=true;
        try {
          if (!await G.measure(icon,getStyle(),parts)) throw Error('画板内没有可见的 SVG 图形，请检查路径、位置和颜色。');
          if (form.isConnected && $('dialog').open) (partMode?savePart:saveCustom)(icon,editing);
        } finally {submit.disabled=false;}
      } catch (error) {setFeedback(error.message);}
    };
    updateShapeFields();
    setTab(tab);
    $('icon-name').focus();
  }
  window.HmiEditor = {open};
})();
