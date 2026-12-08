(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const BASE = Object.freeze({ mode:'arc', regular:2, acute:1.5, tip:1, stroke:2, width:100, height:100 });
  const PALETTES = {
    light:{primary:'#1D1D1F',positive:'#1F9D3A',warning:'#B86E00',danger:'#C62828',accent:'#1768BD',cloud:'#929BAA','cloud-fill':'#F0F3F7',contrast:'#FFFFFF',violet:'#7B41A8',rose:'#A9245D',favorite:'#E08206',neutral:'#676B72'},
    dark:{primary:'#FFFFFF',positive:'#32D74B',warning:'#FFB340',danger:'#FF6B60',accent:'#64B5FF',cloud:'#ACB6C6','cloud-fill':'#29313D',contrast:'#FFFFFF',violet:'#7F48AF',rose:'#AC3666',favorite:'#FFA31A',neutral:'#6C7480'},
  };
  const PRESETS = {
    standard: BASE,
    crisp: { ...BASE, regular:1, acute:.75, tip:.5 },
    soft: { ...BASE, mode:'smooth', regular:3, acute:2.25, tip:1.5 },
  };
  const limits = { regular:[0,5], acute:[0,5], tip:[0,4], stroke:[1,3.5], width:[75,125], height:[75,125] };
  const num = n => String(Math.round(n * 10000) / 10000);
  const escape = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const centerScale = (x, y) => `translate(24 24) scale(${num(x)} ${num(y)}) translate(-24 -24)`;
  const idOK = value => typeof value === 'string' && /^[a-z][a-z0-9_]{0,47}$/.test(value);

  function profile(input = {}) {
    const style = { ...BASE, mode:['arc','smooth','sharp'].includes(input.mode) ? input.mode : BASE.mode };
    for (const [name, [min, max]] of Object.entries(limits)) {
      if (typeof input[name] === 'number' && Number.isFinite(input[name])) style[name] = clamp(input[name], min, max);
    }
    return style;
  }

  function corner(points, i, style, tips, fixed, winding) {
    const b = points[i];
    const a = points[(i + points.length - 1) % points.length];
    const c = points[(i + 1) % points.length];
    const ab = [a[0] - b[0], a[1] - b[1]];
    const cb = [c[0] - b[0], c[1] - b[1]];
    const lenA = Math.hypot(...ab), lenC = Math.hypot(...cb);
    if (style.mode === 'sharp' || lenA < .05 || lenC < .05) return { start:b, end:b };
    const u = ab.map(v => v / lenA), v = cb.map(n => n / lenC);
    const angle = Math.acos(clamp(u[0] * v[0] + u[1] * v[1], -1, 1));
    if (angle < .005 || angle > Math.PI - .005) return { start:b, end:b };
    const cross = u[1] * v[0] - u[0] * v[1];
    const reflex = winding && cross * winding < 0;
    const target = fixed ?? (tips.includes(i) ? style.tip : reflex || angle >= 75 * Math.PI / 180 - 1e-7 ? style.regular : style.acute);
    const halfEdge = Math.min(lenA, lenC) / 2;
    const radius = Math.min(target, halfEdge, Math.max(0,halfEdge-.025) * Math.tan(angle / 2));
    if (radius < .001) return { start:b, end:b };
    const distance = radius / Math.tan(angle / 2);
    const start = b.map((n, axis) => n + u[axis] * distance);
    const end = b.map((n, axis) => n + v[axis] * distance);
    return { start, end, point:b, radius, sweep: cross > 0 ? 1 : 0 };
  }

  function polygon(points, closed, style, tips = [], fixed) {
    if (!points.length) return '';
    const xy = pair => pair.map(num).join(' ');
    const winding = closed ? points.reduce((area,[x,y],i)=>{
      const [nx,ny]=points[(i+1)%points.length];
      return area+x*ny-y*nx;
    },0) : 0;
    const corners = points.map((p,i) => !closed && (i === 0 || i === points.length - 1)
      ? {start:p,end:p} : corner(points,i,style,tips,fixed,winding));
    return corners.map(({start,end,point,radius,sweep}, i) => {
      const lead = `${i === 0 ? 'M' : 'L'}${xy(start)}`;
      if (!radius) return lead;
      if (style.mode === 'smooth') {
        const into = a => xy(a.map((n, axis) => n + (point[axis] - n) * .82));
        return `${lead}C${into(start)} ${into(end)} ${xy(end)}`;
      }
      return `${lead}A${num(radius)} ${num(radius)} 0 0 ${sweep} ${xy(end)}`;
    }).join('') + (closed ? 'Z' : '');
  }

  function appearance(shape) {
    const tone = shape.tone;
    const color = PALETTE_ROLES.includes(tone)
      ? ` color="var(--hmi-status-${tone},${PALETTES.light[tone]})"` : '';
    const opacity = Number.isFinite(shape.opacity) ? ` opacity="${num(clamp(shape.opacity,0,1))}"` : '';
    return color + opacity;
  }

  function paint(shape, thickness, nonScaling, solid) {
    const fill = shape.fill || solid ? ' fill="currentColor"' : '';
    const stroke = shape.fill ? ' stroke="none"' : `${nonScaling ? ' vector-effect="non-scaling-stroke"' : ''} stroke-width="${num(thickness)}"`;
    return fill + stroke + appearance(shape);
  }

  function drawShape(shape, style, thickness, nonScaling, solid) {
    const closed = ['rect','circle','ellipse'].includes(shape.t) || shape.closed || (shape.t==='path' && /z\s*$/i.test(shape.d));
    const p = paint(shape, thickness * (shape.weight ?? 1),nonScaling,solid && closed);
    if (shape.t === 'poly') return `<path d="${polygon(shape.p,shape.closed,style,shape.tips,shape.fixed)}"${p}/>`;
    if (shape.t === 'rect') {
      const { x,y,w,h } = shape;
      return `<path d="${polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],true,style,[],shape.fixed)}"${p}/>`;
    }
    if (shape.t === 'circle') return `<circle cx="${num(shape.x)}" cy="${num(shape.y)}" r="${num(shape.r)}"${p}/>`;
    if (shape.t === 'ellipse') return `<ellipse cx="${num(shape.x)}" cy="${num(shape.y)}" rx="${num(shape.rx)}" ry="${num(shape.ry)}"${p}/>`;
    if (shape.t === 'path') return `<path d="${escape(shape.d)}"${shape.fill ? ' fill-rule="evenodd"' : ''}${p}/>`;
    return '';
  }

  function drawLayer(shape, parts, style, thickness, preserveStroke, solid, options = {}) {
    if (shape.t !== 'part') return drawShape(shape,style,thickness,preserveStroke,solid);
    const part = parts?.get(shape.id);
    if (!part) return '';
    const {x=0,y=0,rotation=0,scale=1,flip=false} = shape;
    const localStyle = {...style,regular:style.regular/scale,acute:style.acute/scale,tip:style.tip/scale};
    const body = part.reference ? HmiReference.fragment(part,localStyle,options.theme) :
      part.source ? drawImported(part,localStyle,thickness,`h${++serial}-`,parts) : part.shapes.map(item=>{
      const layer = item.fixed == null ? item : {...item,fixed:item.fixed/scale};
      return drawShape(layer,localStyle,preserveStroke ? thickness : thickness/scale,preserveStroke,solid);
    }).join('');
    return `<g transform="translate(${num(x)} ${num(y)}) translate(24 24) rotate(${num(rotation)}) scale(${num(flip?-scale:scale)} ${num(scale)}) translate(-24 -24)"${appearance(shape)}>${body}</g>`;
  }

  const tags = new Set(['g','path','rect','circle','ellipse','polygon','polyline','line','defs','mask','clippath','lineargradient','radialgradient','stop']);
  const svgTagCase = {clippath:'clipPath',lineargradient:'linearGradient',radialgradient:'radialGradient'};
  const attributes = new Set(('id d x y x1 y1 x2 y2 cx cy r rx ry fx fy fr width height points transform fill stroke color fill-rule clip-rule stroke-width stroke-linecap stroke-linejoin stroke-opacity fill-opacity opacity clip-path mask mask-type maskUnits maskContentUnits clipPathUnits gradientUnits gradientTransform offset stop-color stop-opacity').split(' '));
  const paintAttrs = new Set(['fill','stroke','color','stop-color']);
  const number = '[+-]?(?:[0-9]*\\.[0-9]+|[0-9]+\\.?[0-9]*)(?:[eE][+-]?[0-9]+)?';
  const numeric = new RegExp('^' + number + '(px|%)?$');
  const PALETTE_ROLES = Object.keys(PALETTES.light).filter(role=>role!=='primary');
  const statusColor = `var\\(--hmi-status-(${PALETTE_ROLES.join('|')}),\\s*#[\\da-f]{6}\\)`;
  const statusPaint = new RegExp(statusColor,'gi');
  const statusValue = new RegExp(`^${statusColor}$`,'i');
  const simpleColor = /^(?:none|inherit|currentcolor|transparent|#[\da-f]{3,8}|[a-z]{1,25}|rgba?\([\d.,%\s]+\)|hsla?\([\d.,%\s]+\))$/i;
  const sourceId = /^[a-zA-Z_][\w.-]{0,79}$/;
  const localRef = /^url\(\s*#([\w.-]+)\s*\)$/;

  function safeAttribute(name, value) {
    if (value.length > 100000) return false;
    if (name === 'id') return sourceId.test(value);
    if (name === 'mask' || name === 'clip-path') return localRef.test(value);
    if (paintAttrs.has(name)) return simpleColor.test(value) || statusValue.test(value)
      || (['fill','stroke'].includes(name) && localRef.test(value));
    if (name === 'd') return /^[\d\s,.+\-MmLlHhVvCcSsQqTtAaZzEe]+$/.test(value);
    if (name === 'points') return /^[\d\s,.+eE-]+$/.test(value);
    if (name==='transform'||name==='gradientTransform') return /^(?:(?:matrix|translate|scale|rotate|skewX|skewY)\([\d\s,.+eE-]+\)[\s,]*)+$/.test(value);
    if (['fill-rule','clip-rule'].includes(name)) return /^(nonzero|evenodd|inherit)$/.test(value);
    if (name === 'stroke-linecap') return /^(butt|round|square|inherit)$/.test(value);
    if (name === 'stroke-linejoin') return /^(miter|round|bevel|inherit)$/.test(value);
    if (name === 'mask-type') return /^(alpha|luminance)$/.test(value);
    if (name.endsWith('Units')) return /^(objectBoundingBox|userSpaceOnUse)$/.test(value);
    return numeric.test(value);
  }

  function parseSvg(source) {
    if (typeof source !== 'string' || source.length > 180000 || /<!DOCTYPE|<!ENTITY/i.test(source)) throw Error('请输入小于 180 KB 的独立 SVG。');
    const root = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
    if (root.localName !== 'svg' || (root.namespaceURI && root.namespaceURI !== NS)) throw Error('SVG 格式有误，请粘贴完整的 <svg>…</svg>。');
    return root;
  }

  function importSvg(source) {
    const root = parseSvg(source);
    const clean = document.implementation.createDocument(NS, 'svg');
    const el = clean.documentElement;
    const rawView = root.getAttribute('viewBox');
    let view = rawView ? rawView.trim().split(/[\s,]+/).map(Number) : [0,0,parseFloat(root.getAttribute('width')) || 48,parseFloat(root.getAttribute('height')) || 48];
    if (view.length !== 4 || !view.every(v=>Number.isFinite(v) && Math.abs(v) <= 1e7) || view[2] <= .01 || view[3] <= .01) throw Error('SVG 的 viewBox 必须包含有效的坐标和正尺寸。');
    el.setAttribute('viewBox',view.map(num).join(' '));
    let removed = 0, count = 0, drawCount = 0;
    const ids = new Set();
    function copyAttrs(src, dest, isRoot = false) {
      const map = new Map(Array.from(src.attributes,a=>[a.name,a.value.trim()]));
      for (const declaration of (map.get('style') || '').split(';')) {
        const i = declaration.indexOf(':');
        if (i > 0) map.set(declaration.slice(0,i).trim(),declaration.slice(i+1).trim());
      }
      for (const [key, value] of map) {
        if (['xmlns','viewBox','style'].includes(key) || (isRoot && ['width','height','id'].includes(key))) continue;
        if (!attributes.has(key) || !safeAttribute(key,value) || (key === 'id' && ids.has(value))) { removed++; continue; }
        if (key === 'id') ids.add(value);
        dest.setAttribute(key,value);
      }
    }
    function copyChildren(src, dest, depth = 0, hidden = false) {
      if (depth > 20) throw Error('SVG 分组嵌套过深，请先整理图层。');
      for (const child of src.children) {
        if (++count > 700) throw Error('SVG 图层太多，请简化后导入。');
        const tag = child.localName.toLowerCase();
        if (!tags.has(tag) || (child.namespaceURI && child.namespaceURI !== NS)) { removed++; continue; }
        const destChild = clean.createElementNS(NS,svgTagCase[tag] || tag);
        const insideDefinition = hidden || ['defs','mask','clippath','lineargradient','radialgradient','stop'].includes(tag);
        if (!insideDefinition && tag !== 'g') drawCount++;
        copyAttrs(child, destChild);
        copyChildren(child, destChild, depth + 1, insideDefinition);
        dest.append(destChild);
      }
    }
    el.setAttribute('fill','#000');
    el.setAttribute('stroke','none');
    el.setAttribute('stroke-linecap','butt');
    el.setAttribute('stroke-linejoin','miter');
    copyAttrs(root, el, true);
    copyChildren(root, el);
    if (!drawCount) throw Error('SVG 没有可用图形。请将文本、位图或引用转换为矢量路径。');
    return { source:new XMLSerializer().serializeToString(el), removed };
  }

  function linearPath(d) {
    if (!d) return null;
    const command = /^[MLHVZ]$/i;
    const tokens = d.match(new RegExp(`[MLHVZmlhvz]|${number}`,'g')) || [];
    if (d.replace(new RegExp(`[MLHVZmlhvz]|${number}|[\\s,]`,'g'),'') || !tokens.length) return null;
    const paths = [];
    let current = [0,0], start = [0,0], part, cmd;
    for (let i = 0; i < tokens.length;) {
      if (command.test(tokens[i])) cmd = tokens[i++];
      if (!cmd) return null;
      const type = cmd.toUpperCase(), relative = type !== cmd;
      if (type === 'Z') {
        if (!part) return null;
        part.closed = true;
        current = start;
        part = null;
        cmd = null;
        continue;
      }
      const count = type === 'H' || type === 'V' ? 1 : 2;
      const args = tokens.slice(i,i+count).map(Number);
      if (args.length !== count || args.some(n=>!Number.isFinite(n) || Math.abs(n) > 1e7)) return null;
      i += count;
      if (type === 'H') current = [args[0] + (relative ? current[0] : 0),current[1]];
      else if (type === 'V') current = [current[0],args[0] + (relative ? current[1] : 0)];
      else current = args.map((n,axis)=>n + (relative ? current[axis] : 0));
      if (type === 'M') {
        part = {p:[],closed:false};
        paths.push(part);
        start = current;
        cmd = relative ? 'l' : 'L';
      }
      if (!part) return null;
      part.p.push(current);
    }
    return paths.every(p=>p.p.length >= 2) ? paths : null;
  }

  function drawImported(icon, style, thickness, uid, parts) {
    const source = icon.knockout
      ? icon.source.replace('<!--charge-bolt-->',`<g color="#000" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${drawLayer(icon.knockout,parts,BASE,1,false,true)}</g>`)
      : icon.source;
    const root = parseSvg(source);
    const [x,y,w,h] = root.getAttribute('viewBox').split(' ').map(Number);
    const scale = w === 48 && h === 48 ? 1 : 36 / Math.max(w,h);
    const normalized = icon.normalize !== false;
    const elements = [root,...root.querySelectorAll('*')];
    for (const el of elements) {
      if (el.hasAttribute('id')) el.setAttribute('id',uid + el.getAttribute('id'));
      for (const attr of ['clip-path','mask','fill','stroke']) {
        const ref = el.getAttribute(attr)?.match(localRef);
        if (ref) el.setAttribute(attr,`url(#${uid}${ref[1]})`);
      }
      if (!normalized || el.closest('defs,mask,clipPath')) continue;
      for (const color of ['fill','stroke']) {
        const value = el.getAttribute(color);
        if (value && !localRef.test(value) && !/^(none|transparent|inherit)$/i.test(value)) el.setAttribute(color,'currentColor');
      }
      el.removeAttribute('color');
      if (el.localName === 'rect' && !['x','y','width','height'].some(a=>el.getAttribute(a)?.includes('%'))) {
        const [px,py,rw,rh] = ['x','y','width','height'].map(a=>parseFloat(el.getAttribute(a)) || 0);
        if (rw > 0 && rh > 0) {
          const path = root.ownerDocument.createElementNS(root.namespaceURI || NS, 'path');
          for (const attr of el.attributes) if (!['x','y','width','height','rx','ry'].includes(attr.name)) path.setAttribute(attr.name,attr.value);
          path.setAttribute('d',polygon([[px,py],[px+rw,py],[px+rw,py+rh],[px,py+rh]],true,{...style,regular:style.regular/scale}));
          el.replaceWith(path);
        }
      } else if (['polygon','polyline','path'].includes(el.localName)) {
        const coords = el.getAttribute('points')?.match(new RegExp(number,'g'))?.map(Number);
        const paths = el.localName === 'path' ? linearPath(el.getAttribute('d'))
          : coords && coords.length >= 4 && coords.length % 2 === 0 ? [{closed:el.localName === 'polygon',p:coords.filter((_,i)=>i%2===0).map((n,i)=>[n,coords[i*2+1]])}] : null;
        if (paths) {
          const path = el.localName === 'path' ? el : root.ownerDocument.createElementNS(root.namespaceURI || NS,'path');
          if (path !== el) {
            for (const attr of el.attributes) if (attr.name !== 'points') path.setAttribute(attr.name,attr.value);
            el.replaceWith(path);
          }
          const mapped = {...style,regular:style.regular/scale,acute:style.acute/scale,tip:style.tip/scale};
          path.setAttribute('d',paths.map(p=>polygon(p.p,p.closed,mapped)).join(''));
        }
      }
    }
    if (normalized) {
      for (const el of [root,...root.querySelectorAll('*')]) {
        if (el.closest('defs,mask,clipPath')) continue;
        el.removeAttribute('stroke-width');
        el.setAttribute('stroke-linecap','round');
        el.setAttribute('stroke-linejoin','round');
        if (!['g','svg'].includes(el.localName)) el.setAttribute('vector-effect','non-scaling-stroke');
      }
      root.setAttribute('stroke-width',num(thickness));
    }
    root.removeAttribute('viewBox');
    const attrs = Array.from(root.attributes,a=>a.name.startsWith('xmlns') ? '' : ` ${a.name}="${escape(a.value)}"`).join('');
    const body = Array.from(root.children,child=>new XMLSerializer().serializeToString(child)).join('');
    return `<g transform="translate(24 24) scale(${num(scale)}) translate(${num(-x-w/2)} ${num(-y-h/2)})"><g${attrs}>${body}</g></g>`;
  }

  let serial = 0;
  function reformReferenceBody(body, style) {
    const corners = ['mode','regular','acute','tip'].some(key=>style[key]!==BASE[key]);
    const stroke = style.stroke/BASE.stroke;
    if (!corners && stroke===1) return body;
    const root=parseSvg(`<svg xmlns="${NS}">${body}</svg>`);
    for (const el of root.querySelectorAll('g,path,rect,circle,ellipse,line,polygon,polyline')) {
      if (el.closest('defs,mask,clipPath')) continue;
      if (stroke!==1 && el.hasAttribute('stroke-width')) {
        el.setAttribute('stroke-width',num(Number(el.getAttribute('stroke-width'))*stroke));
      }
      if (!corners) continue;
      if (el.localName==='path') {
        const paths=linearPath(el.getAttribute('d'));
        if (paths) el.setAttribute('d',paths.map(p=>polygon(p.p,p.closed,style)).join(''));
      } else if (el.localName==='rect') {
        const [w,h]=['width','height'].map(name=>Number(el.getAttribute(name)));
        if (w>0 && h>0) {
          const radius=style.mode==='sharp'?0:Math.min(style.regular,w/2,h/2);
          el.setAttribute('rx',num(radius));
          el.setAttribute('ry',num(radius));
        }
      }
    }
    return root.innerHTML;
  }

  function svg(icon, baseStyle, pixels = 48, parts = window.HmiCatalog?.parts, options = {}) {
    if (icon.reference) return HmiReference.render(icon,profile(icon.style ?? baseStyle),pixels,parts,options);
    const style = icon.locked ? BASE : profile(icon.style ?? baseStyle);
    const scaled = !icon.source || icon.normalize !== false;
    const x = scaled ? style.width/100 : 1, y = scaled ? style.height/100 : 1;
    const layoutScale = icon.layoutScale ?? 1;
    const localStyle = layoutScale===1 ? style : {
      ...style,regular:style.regular/layoutScale,acute:style.acute/layoutScale,tip:style.tip/layoutScale,
    };
    const preserveStroke = Boolean(icon.source) || x !== 1 || y !== 1;
    const strokeFactor = preserveStroke ? pixels / 48 : 1/layoutScale;
    const thickness = ((icon.stroke || 2) + style.stroke - 2) * strokeFactor;
    const uid = `h${++serial}-`;
    const cutterIndex = icon.source ? -1 : icon.shapes.findLastIndex(shape=>shape.clearUnder>0);
    const cutter = cutterIndex>0 ? icon.shapes[cutterIndex] : undefined;
    const cutId = `${uid}clearance`;
    const defs = cutter
      ? `<defs><mask id="${cutId}" maskUnits="userSpaceOnUse" x="-24" y="-24" width="96" height="96"><rect x="-24" y="-24" width="96" height="96" fill="#fff" stroke="none"/><g color="#000">${drawLayer({...cutter,tone:undefined,opacity:undefined},parts,localStyle,cutter.clearUnder*strokeFactor,preserveStroke,false)}</g></mask></defs>`
      : '';
    let body = icon.source ? drawImported(icon,style,thickness,uid,parts) : icon.shapes.map((shape,i)=>{
      const drawing = drawLayer(shape,parts,localStyle,thickness,preserveStroke,options.filled && icon.fillLayers?.includes(i),options);
      const layer = options.inspect ? ` data-layer="${i}"` : '';
      const mask = i<cutterIndex ? ` mask="url(#${cutId})"` : '';
      return layer||mask ? `<g${layer}${mask}>${drawing}</g>` : drawing;
    }).join('');
    if (options.palette) body = body.replace(statusPaint,(_,name)=>options.palette[name.toLowerCase()]);
    const offset = icon.offset ? ` translate(${icon.offset.map(num).join(' ')})` : '';
    const fit = layoutScale===1 ? '' : ` ${centerScale(layoutScale,layoutScale)}`;
    return `<svg xmlns="${NS}" width="${pixels}" height="${pixels}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${defs}<g class="glyph" transform="${centerScale(x,y)}${offset}${fit}">${body}</g></svg>`;
  }

  function hullArea(points) {
    const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    const half=rows=>{
      const hull=[];
      for (const p of rows) {
        while (hull.length>=2 && cross(hull.at(-2),hull.at(-1),p)<=0) hull.pop();
        hull.push(p);
      }
      return hull.slice(0,-1);
    };
    const hull=[...half(points),...half([...points].reverse())];
    return Math.abs(hull.reduce((sum,[x,y],i)=>{
      const [nx,ny]=hull[(i+1)%hull.length];
      return sum+x*ny-y*nx;
    },0))/2;
  }

  async function measure(icon, style, parts, options) {
    const resolution = 384;
    const blob = new Blob([svg(icon,style,resolution,parts,options)],{type:'image/svg+xml'});
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
      const context = Object.assign(document.createElement('canvas'),{width:resolution,height:resolution}).getContext('2d',{willReadFrequently:true});
      context.drawImage(img,0,0);
      const { data } = context.getImageData(0,0,resolution,resolution);
      let left=resolution, right=-1, top=resolution, bottom=-1;
      const edges=[];
      for (let x=0;x<resolution;x++) {
        let upper=resolution, lower=-1;
        for (let y=0;y<resolution;y++) {
          if (data[(y*resolution+x)*4+3] < 70) continue;
          upper=Math.min(upper,y); lower=y;
        }
        if (lower<0) continue;
        left=Math.min(left,x);right=x;top=Math.min(top,upper);bottom=Math.max(bottom,lower);
        edges.push([x+.5,upper+.5],[x+.5,lower+.5]);
      }
      if (right === -1) return null;
      const scale = resolution/48;
      return { left:left/scale, top:top/scale, right:(right+1)/scale, bottom:(bottom+1)/scale, optical:hullArea(edges)/(scale*scale*Math.PI*14**2) };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  const crcTable = Array.from({length:256},(_,i) => {
    for (let bit=0;bit<8;bit++) i = (i >>> 1) ^ (i & 1 ? 0xedb88320 : 0);
    return i >>> 0;
  });
  function zip(entries) {
    const encoder = new TextEncoder(), locals=[], central=[];
    let offset = 0, centralSize = 0;
    const block = bytes => {
      const array = new Uint8Array(bytes), view = new DataView(array.buffer);
      return { array, u16:(i,n)=>view.setUint16(i,n,true), u32:(i,n)=>view.setUint32(i,n,true) };
    };
    for (const [filename,content] of entries) {
      const name = encoder.encode(filename), data = encoder.encode(content);
      let crc = 0xffffffff;
      for (const byte of data) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
      crc = (crc ^ 0xffffffff) >>> 0;
      const local = block(30), record = block(46);
      local.u32(0,0x04034b50); local.u16(4,20); local.u16(6,0x0800); local.u16(12,33);
      local.u32(14,crc); local.u32(18,data.length); local.u32(22,data.length); local.u16(26,name.length);
      record.u32(0,0x02014b50); record.u16(4,20); record.u16(6,20); record.u16(8,0x0800); record.u16(14,33);
      record.u32(16,crc); record.u32(20,data.length); record.u32(24,data.length); record.u16(28,name.length); record.u32(42,offset);
      locals.push(local.array,name,data); central.push(record.array,name);
      offset += 30 + name.length + data.length; centralSize += 46 + name.length;
    }
    const end = block(22);
    end.u32(0,0x06054b50); end.u16(8,entries.length); end.u16(10,entries.length); end.u32(12,centralSize); end.u32(16,offset);
    return new Blob([...locals,...central,end.array],{type:'application/zip'});
  }
  window.HmiGeometry = { BASE, PALETTES, PRESETS, limits, profile, svg, importSvg, idOK, escape, measure, zip, reformReferenceBody };
})();
