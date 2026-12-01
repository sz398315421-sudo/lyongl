/* 017–019 Voice. Covers are Figma's still frames; the detail plays the state on a loop
   with the ambient glow drifting and, for the assistant, the orb's fluid turning. */
/* orb art exported from the Figma voice-orb instances at 4× */
const VO_ORB = { user: 'voice/orb-user.png', thinking: 'voice/orb-thinking.png', reply: 'voice/orb-reply.png', ask: 'voice/orb-ask.png' };
const voOrb = kind => {
  const src = VO_ORB[kind], img = `<img src="${src}" alt="" width="48" height="48">`;
  /* base art stays still; reply/ask turn two screen-blended copies + front luminous core filament; thinking drifts three grain layers */
  const flow = kind === 'user' ? '' : `<span class="vo-flow">${img.repeat(kind === 'thinking' ? 3 : 2)}</span>`;
  const core = (kind === 'reply' || kind === 'ask') ? '<span class="vo-core"></span>' : '';
  return `<span class="vo-orb${kind === 'reply' || kind === 'ask' ? ' is-fluid' : ''} is-${kind}" aria-hidden="true">${img}${flow}${core}</span>`;
};
const voHalo = kind => (kind === 'reply' || kind === 'ask') ? `<span class="vo-halo" aria-hidden="true"><img src="${VO_ORB[kind]}" alt=""></span>` : '';
const voPill = (kind, text, textW, cover, script) =>
  `<div class="vo-pill" data-kind="${kind}"${cover ? '' : ` data-live data-script="${script}" data-text="${text}"`} role="status">
    ${voHalo(kind)}<span class="vo-glow"><i></i><i></i><i></i><i></i><i></i></span>${voOrb(kind)}
    <span class="vo-text"><span class="vo-line">${text}</span></span>
  </div>`;
const voStage = (w, pill) => `<div class="vo-stage" style="width:548px">${pill}</div>`;   /* one 548 × 72 canvas for every voice card, covers included */

/* scripts: [kind, words, word gap ms (0 = whole line at once), hold ms, continues the previous line?] */
const VO_SCRIPTS = {
  user: [
    ['user', '打开所有车窗', 230, 700],
    ['user', '，把后窗降到一半。再把车内温度调到 22°，打开座椅加热。', 230, 1800, true],
  ],
  thinking: [
    ['thinking', '正在分析目标餐厅', 0, 2200],
    ['thinking', '正在理解你的请求', 0, 2200],
    ['thinking', '正在查找相关功能', 0, 2200],
    ['thinking', '正在查看历史记录', 0, 2200],
  ],
  reply: [
    ['reply', '正在打开所有车窗', 170, 600],
    ['reply', '，后窗降到一半，车内温度设为 22°', 170, 2200, true],
  ],
  /* proactive: the assistant starts the conversation, so the pill grows out of the orb and then waits */
  ask: [['问', '要打开车窗吗？', 200, 3600, false, '输入']],
};
/* thinking palettes, one per step of the work, all inside the assistant's blue–violet family */
const VO_THINK = {
  light: [
    ['#2e9bea, #00b7ff 22%, #007aff 45%, #4f6bff 70%, #2e9bea', 'rgb(0 60 255 / .35)'],     /* analysing: clear blue */
    ['#5b5bff, #7b61ff 25%, #af52de 50%, #6e5bff 75%, #5b5bff', 'rgb(90 0 200 / .3)'],      /* understanding: indigo → violet */
    ['#af52de, #e055c8 25%, #ff5fa2 50%, #a35bff 75%, #af52de', 'rgb(200 0 120 / .28)'],    /* finding: violet → pink */
    ['#00a0b8, #00b7ff 25%, #2e9bea 50%, #3a7bff 75%, #00a0b8', 'rgb(0 110 160 / .32)'],    /* browsing history: teal → blue */
  ],
  dark: [
    ['#c2edff, #64d2ff 22%, #50a7ff 45%, #7d8cff 70%, #c2edff', 'rgb(255 255 255 / .95)'],
    ['#b9b4ff, #8f86ff 25%, #c35ce6 50%, #9b8cff 75%, #b9b4ff', 'rgb(255 255 255 / .95)'],
    ['#e7a8ff, #ff7ab8 25%, #ff9ad0 50%, #c38cff 75%, #e7a8ff', 'rgb(255 255 255 / .95)'],
    ['#9ff3ff, #5ee0f0 25%, #64d2ff 50%, #6fa8ff 75%, #9ff3ff', 'rgb(255 255 255 / .95)'],
  ],
};
const voTint = (el, i) => {
  const [g, hi] = VO_THINK[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'][i % 4];
  el.style.setProperty('--vo-tg', `linear-gradient(90deg, ${g})`);
  el.style.setProperty('--vo-tg-hi', hi);
};
const VO_MAX = 448, VO_EASE = 'cubic-bezier(.33, 0, .2, 1)';
const voSleep = ms => new Promise(r => setTimeout(r, ms));
/* group appended segments into runs: one sentence, one schedule */
const voRuns = script => script.reduce((runs, seg) => { if (seg[4] && runs.length) runs[runs.length - 1].push(seg); else runs.push([seg]); return runs; }, []);
function voSetKind(pill, kind) {
  if (pill.dataset.kind === kind) return;
  pill.dataset.kind = kind;
  pill.querySelector('.vo-orb').outerHTML = voOrb(kind);
  const h = pill.querySelector('.vo-halo'), nh = voHalo(kind);
  if (h) h.outerHTML = nh; else if (nh) pill.insertAdjacentHTML('afterbegin', nh);
}
/* ---------- speech engine ----------
   Visuals follow a simulated voice, not a timer: every word becomes syllable pulses (vowel groups),
   stressed words (numbers, capitals, long words) push harder, pitch drifts down through a statement
   and lifts on a question. The level drives the glow slices, the orb's flow and halo; a spring drives width. */
const voSegmenter = new Intl.Segmenter('zh-CN', { granularity: 'word' });
const voWords = text => Array.from(voSegmenter.segment(text), ({ segment }) => segment).filter(word => word.trim());
const voSyllables = w => Math.max(1, (w.match(/\p{Script=Han}|[aeiouy]+/giu) || []).length);
const voStress = w => /\d/.test(w) ? 1 : /^[A-Z]/.test(w) ? .85 : w.length > 6 ? .7 : w.length < 4 ? .3 : .5;
function voEngine(pill) {
  const box = pill.querySelector('.vo-text'), line = pill.querySelector('.vo-line');
  const E = { think: 0, pulses: [], wT: line.offsetWidth, w: line.offsetWidth, vw: 0, xT: 0, x: 0, vx: 0, lv: 0, pitch: .5, rot: 0, waiting: false, t0: performance.now() };
  /* words: [{w, at(ms from now), dur}]; question lifts pitch at the end */
  E.speak = (words, question) => {
    const now = performance.now();
    words.forEach(({ w, at, dur }, i) => {
      const n = voSyllables(w), st = voStress(w), last = i === words.length - 1;
      const decl = 1 - i / Math.max(words.length, 1) * .5;          /* declination through the sentence */
      for (let k = 0; k < n; k++) {
        const pitch = Math.min(1, Math.max(0, .35 * decl + st * .3 + (question && last ? .35 * (k + 1) / n : 0)));
        E.pulses.push({ t: now + at + k * dur / n, a: .25 + .75 * st * (k === 0 ? 1 : .6), p: pitch, len: dur / n });
      }
      if (/[,.，。！？]$/.test(w)) E.pulses.push({ t: now + at + dur, a: 0, p: .3, len: 260 });   /* a breath after punctuation */
    });
  };
  let last = performance.now(), raf;
  const tick = now => {
    if (!pill.isConnected) return;
    const dt = Math.min(50, now - last) / 1000; last = now;
    if (!pill.closest('[data-closing]')) {
      /* raw level and pitch from active syllables: fast attack, decaying tail */
      let raw = 0, pit = E.pitch;
      for (const p of E.pulses) {
        const u = now - p.t; if (u < 0 || u > p.len + 220) continue;
        const env = u < 40 ? u / 40 : Math.exp(-(u - 40) / 120);
        if (p.a * env > raw) { raw = p.a * env; pit = p.p; }
      }
      E.pulses = E.pulses.filter(p => now - p.t < p.len + 400);
      if (E.waiting) raw = Math.max(raw, .1 + .08 * Math.sin((now - E.t0) / 900));
      const tau = raw > E.lv ? .06 : .22;                       /* attack 60 ms, release 220 ms */
      E.lv += (raw - E.lv) * (1 - Math.exp(-dt / tau));
      E.pitch += (pit - E.pitch) * (1 - Math.exp(-dt / .18));
      E.rot += dt * (8 + 102 * E.lv);                             /* the fluid turns with the voice, nearly still in silence */
      /* glow: energy centred where the pitch sits (low pitch left, high pitch right) */
      const c = .2 + .6 * E.pitch;
      for (let j = 0; j < 5; j++) {
        const d = j / 4 - c, g = .82 + E.lv * .85 * Math.exp(-(d * d) / .09);
        pill.style.setProperty('--g' + (j + 1), g.toFixed(3));
      }
      pill.style.setProperty('--lv', E.lv.toFixed(3));
      pill.style.setProperty('--rot', E.rot.toFixed(1));
      /* width and scroll: a soft, critically damped spring (no overshoot) toward the words spoken so far */
      const k = 210, cdamp = 2 * Math.sqrt(k);
      E.vw += (k * (E.wT - E.w) - cdamp * E.vw) * dt; E.w += E.vw * dt;
      E.vx += (k * (E.xT - E.x) - cdamp * E.vx) * dt; E.x += E.vx * dt;
      box.style.width = E.w.toFixed(2) + 'px';
      line.style.transform = `translateX(${E.x.toFixed(2)}px)`;
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return E;
}

async function voPlay(pill) {
  pill.dataset.run = '1';
  const box = pill.querySelector('.vo-text'), line = pill.querySelector('.vo-line');
  const runs = voRuns(VO_SCRIPTS[pill.dataset.script]);
  const alive = () => pill.isConnected && !pill.closest('[data-closing]');
  const E = voEngine(pill);
  const fade = (to, ms) => line.animate([{ opacity: to ? 0 : 1, filter: `blur(${to ? 10 : 0}px)` }, { opacity: to, filter: `blur(${to ? 0 : 10}px)` }], { duration: ms, easing: to ? 'cubic-bezier(.2, .6, .2, 1)' : 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' });
  let firstThink = true;
  while (alive()) {
    for (const r of runs) {
      if (!alive()) return;
      /* On initial open of Thinking, the first phrase is already visible on screen — hold it calmly instead of flashing/re-entering it. */
      if (firstThink && r[0][0] === 'thinking' && !r[0][2] && line.textContent.trim() === r[0][1]) {
        firstThink = false;
        voTint(line, runs.indexOf(r));
        E.wT = Math.min(Math.ceil(line.scrollWidth) + 2, VO_MAX);
        await voSleep(r[0][3]);
        continue;
      }
      firstThink = false;
      /* thinking → thinking: words hand over in place (see below); everything else fades the old line first */
      const handover = r[0][0] === 'thinking' && pill.dataset.kind === 'thinking' && line.textContent.trim();
      /* a streamed line that follows another: the old words lift away as a ghost while the pill folds to the new first word (never empty) */
      const crossfold = !handover && r[0][2] && !r[0][5] && line.textContent.trim();
      if (crossfold) {
        const ghost = line.cloneNode(true); ghost.classList.add('vo-ghost'); box.appendChild(ghost);
        ghost.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(10px)' }], { duration: 360, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' }).finished.then(() => ghost.remove(), () => ghost.remove());
        line.classList.remove('vo-write');
      } else if (!handover) { await fade(0, 360).finished.catch(() => {}); line.classList.remove('vo-write'); }
      if (!alive()) return;
      voSetKind(pill, r[0][0]);
      box.classList.remove('is-scroll');
      E.xT = 0;
      if (!r[0][2]) {
        const [kind, text, , hold, , enter] = r[0];
        if (enter) {                                   /* proactive: fold to the orb, a soft ping, then unfold */
          E.wT = 0; await voSleep(900); if (!alive()) return;
          pill.querySelector('.vo-orb').animate([{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], { duration: 800, easing: 'cubic-bezier(.3, 0, .2, 1)' });
          await voSleep(420);
        }
        if (handover) {
          /* the old status lifts softly away while the new one sweeps in with a wider light mask;
             the grain orb gives a subtle breath in sync with the thought shift so orb + text feel unified. */
          const ghost = line.cloneNode(true);
          ghost.classList.add('vo-ghost');
          box.appendChild(ghost);
          ghost.animate(
            [{ opacity: 1, filter: 'blur(0)', transform: ghost.style.transform || 'none' },
             { opacity: 0, filter: 'blur(5px)', transform: `${ghost.style.transform || ''} translateY(-5px)` }],
            { duration: 380, easing: 'cubic-bezier(.4, 0, .6, 1)', fill: 'forwards' }
          ).finished.then(() => ghost.remove(), () => ghost.remove());
          pill.querySelector('.vo-orb')?.animate(
            [{ transform: 'scale(1)' }, { transform: 'scale(1.045)' }, { transform: 'scale(1)' }],
            { duration: 680, easing: 'cubic-bezier(.25, .6, .2, 1)' }
          );
          line.getAnimations().forEach(a => a.cancel());
          line.textContent = text;
          voTint(line, runs.indexOf(r));
          line.classList.add('vo-write');
          E.wT = Math.min(Math.ceil(line.scrollWidth) + 2, VO_MAX);
          line.animate([
            { opacity: 0, filter: 'blur(5px)', transform: `translate(${E.x}px, 5px)`, maskPosition: '100% 0', webkitMaskPosition: '100% 0' },
            { opacity: 1, filter: 'blur(0)', transform: `translate(${E.x}px, 0)`, maskPosition: '0% 0', webkitMaskPosition: '0% 0' }],
            { duration: 740, delay: 80, easing: 'cubic-bezier(.22, .68, .2, 1)', fill: 'both' });
          await voSleep(80 + 740 + hold);
          continue;
        }
        if (kind === 'thinking') voTint(line, runs.indexOf(r));
        line.innerHTML = voWords(text).map(w => `<b class="vo-still">${w}</b>`).join(''); line.style.transform = `translateX(${E.x}px)`;
        E.wT = Math.min(Math.ceil(line.scrollWidth) + 2, VO_MAX);
        fade(1, 640);
        if (kind !== 'thinking') E.speak(voWords(text).map((w, i) => ({ w, at: 120 + i * 190, dur: 190 })), /[?？]$/.test(text));
        if (enter) { await voSleep(640 + voWords(text).length * 190); E.waiting = true; await voSleep(hold); E.waiting = false; }
        else await voSleep(640 + hold);
        continue;
      }
      const enter = r[0][5] === 'enter';
      if (enter) {                                       /* proactive entrance: fold to the first word, a soft ping, then speak on */
        const first = voWords(r[0][1])[0];
        line.getAnimations().forEach(a => a.cancel()); line.style.opacity = 1; line.style.filter = '';
        line.innerHTML = `<b class="vo-still">${first}</b>`;
        E.wT = Math.ceil(line.scrollWidth) + 2; await voSleep(520); if (!alive()) return;
        pill.querySelector('.vo-orb').animate([{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], { duration: 640, easing: 'cubic-bezier(.3, 0, .2, 1)' });
        await voSleep(160);
      }
      /* streamed: lay out every word with its own reveal delay; targets follow the words as they are spoken */
      const words = [], times = [], gaps = [];
      /* the first word is already on screen (folded to it), so speech starts right away */
      let t = 0;
      r.forEach(([, text, gap, hold], si) => { voWords(text).forEach(w => { words.push(w); times.push(t); gaps.push(gap); t += gap; }); t += (si < r.length - 1 ? hold : 0); });
      line.innerHTML = words.map((w, i) => i === 0 ? `<b class="vo-${enter ? 'still' : 'first'}">${w}</b>` : `<b style="animation-delay:${times[i]}ms">${w}</b>`).join('');
      line.style.transform = 'translateX(0px)'; E.x = 0; E.vx = 0;
      line.getAnimations().forEach(a => a.cancel()); line.style.opacity = 1; line.style.filter = '';
      const rights = [...line.children].map(b => b.offsetLeft + b.offsetWidth + 2);
      E.speak(words.map((w, i) => ({ w, at: times[i], dur: gaps[i] })), /[?？]$/.test(words[words.length - 1]));
      const start = performance.now();
      for (let i = 0; i < words.length; i++) {
        const wait = times[i] - 120 - (performance.now() - start); if (wait > 0) await voSleep(wait);   /* lead the reveal a little so the pill opens before the word lands */
        if (!alive()) return;
        E.wT = Math.min(rights[i], VO_MAX);
        E.xT = rights[i] > VO_MAX ? VO_MAX - 8 - rights[i] : 0;
        if (rights[i] > VO_MAX) box.classList.add('is-scroll');
      }
      if (r[0][5] === 'enter') { await voSleep(gaps[gaps.length - 1] + 500); E.waiting = true; await voSleep(r[0][3]); E.waiting = false; }
      else await voSleep(gaps[gaps.length - 1] + r[r.length - 1][3]);
    }
  }
}
/* on close, put the pill back to its cover frame (quick fade) so the morph lands on what the cover shows */
function voReset(pill) {
  if (pill.dataset.reset) return; pill.dataset.reset = '1';
  const line = pill.querySelector('.vo-line'), box = pill.querySelector('.vo-text');
  const first = VO_SCRIPTS[pill.dataset.script][0][0];
  line.style.transition = 'opacity .12s ease'; line.style.opacity = 0;
  setTimeout(() => {
    voSetKind(pill, first);
    box.getAnimations().concat(line.getAnimations()).forEach(a => a.cancel()); line.style.filter = ''; ['--lv','--rot','--g1','--g2','--g3','--g4','--g5'].forEach(v => pill.style.removeProperty(v));
    box.style.width = ''; box.classList.remove('is-scroll');
    line.style.transform = 'none'; line.textContent = pill.dataset.text; line.style.opacity = 1;
  }, 120);
}
new MutationObserver(ms => { for (const m of ms) if (m.target.hasAttribute && m.target.hasAttribute('data-closing')) m.target.querySelectorAll('.vo-pill[data-live]').forEach(voReset); })
  .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['data-closing'] });
setInterval(() => {
  document.querySelectorAll('.vo-pill[data-live]:not([data-run])').forEach(p => {
    if (p.closest('[inert]') || !p.offsetParent) return;
    voPlay(p);
  });
}, 300);

const VOICE_CARDS = {
  VU: {
    W: 700, before: () => voiceBefore('VU', 548), name: "用户语音", cover: 1, fullStage: true, testReference: 'Figma',
    html: (_, cover) => voStage(548, voPill('user', '打开所有车窗', 258, cover, 'user'), cover),
    ask: "为车载语音助手设计用户语音条，548 × 72 px，浅色主题。显示驾驶员头像和实时识别的发言「打开所有车窗，把后窗降到一半。再把车内温度调到 22°，打开座椅加热。」",
    prompt: `为车载语音助手设计用户语音条，548 × 72 px，浅色主题。显示驾驶员头像和实时识别的发言「打开所有车窗，把后窗降到一半。再把车内温度调到 22°，打开座椅加热。」
胶囊水平居中，高 72 px、半径 36 px，左内边距 12 px，右 28 px，元素间距 12 px，溢出裁切。浅色用 #FFFFFF，1 px 内描边（#1D1D1F，9%），0 4 16 投影（rgb(28,28,46)，12%），背景模糊 40。
圆形驾驶员头像为 48 × 48 px，位于 x = 12、y = 12。单行文字用 Inter Medium 24/32，字距 0，#1D1D1F、70%。初始显示「打开所有车窗」，胶囊宽度随头像和文字内容变化。
在内容下方放环境光椭圆，位于 x = −11、y = 41，比胶囊宽 18 px，高 56 px。图层模糊 40（CSS blur 20 px），整体不透明度 0.4，受胶囊裁切。使用水平渐变，依次为透明 rgb(161,181,189)、25% 处 rgb(170,178,181)（90%）、60% 处 rgb(139,142,144)、85% 处 rgb(111,111,113)（90%）以及透明 rgb(211,211,214)。
文字逐词淡入并上移 6 px，胶囊同步伸展，至 448 px 文字窗口后向左滚动，保留最新词，两端各 10% 渐隐。光晕沿胶囊漂移并缓慢起伏。`,
    wrong: [["文字只有 15 px", '太小，无法在驾驶座上阅读。'], ["使用通用卡通头像", '一个通用人物代表司机。'], ["光标闪烁像输入框", '识别的语音读起来就像文本字段。']],
    notes: [["文字用 24/32，70% 不透明度", '司机的话与助理的话不符。'], ["使用驾驶员头像", '图书馆的48px头像。'], ["灰色光晕随语音起伏", '麦克风打开时药丸会呼吸。']],
  },
  VT: {
    W: 700, before: () => voiceBefore('VT', 548), name: "思考中", cover: 1, fullStage: true, testReference: 'Figma',
    html: (_, cover) => voStage(548, voPill('thinking', '正在分析目标餐厅', 286, cover, 'thinking'), cover),
    ask: "为车载语音助手设计思考状态，548 × 72 px，浅色主题。首条状态为「正在分析目标餐厅」。",
    prompt: `为车载语音助手设计思考状态，548 × 72 px，浅色主题。首条状态为「正在分析目标餐厅」。
胶囊水平居中，高 72 px、半径 36 px，左内边距 12 px、右 28 px，元素间距 12 px，随文字宽度伸缩。浅色用 #FFFFFF，1 px 内描边（#1D1D1F，9%），0 4 16 投影（rgb(28,28,46)，12%），背景模糊 40。
在 x = 12、y = 12 放 48 × 48 px 的浅色带颗粒玻璃球。文字为单行 Inter Medium 24/32、字距 0，填充水平渐变：#2E9BEA、25% 处 rgb(31,143,232)（90%）、60% 处 #007AFF、78% 处 rgb(88,86,214)（90%）、100% 处 #AF52DE。省去底部环境光。
渐变在字中循环流动，四个状态各用一组色调：亮蓝、靛蓝到紫、紫到粉、蓝绿到蓝。依次循环「正在分析目标餐厅」「正在理解你的请求」「正在查找相关功能」「正在查看历史记录」。状态切换时文字短暂模糊并交叉淡化，胶囊平滑过渡到新宽度。球内颗粒不规则漂移和闪动，球体不旋转。`,
    wrong: [["额外加了 11 px 状态标签", '全部大写的标签和三个点重复了球体的内容。'], ["20 px 状态文字加 12 px 标签", '在线上方有一个“思考……”标签。'], ["蓝环让球体像按钮", '球体看起来像一个按钮。']],
    notes: [["把状态合为一行渐变文字", '扫描显示工作正在进行中。'], ["用带颗粒的玻璃球", '思考时转得更快。'], ["思考时保持底部无光晕", '药丸保持安静，直到有答案。']],
  },
  VA: {
    W: 700, before: () => voiceBefore('VA', 548), name: "助手播报", cover: 1, fullStage: true, testReference: 'Figma',
    html: (_, cover) => voStage(548, voPill('reply', '正在打开所有车窗', 258, cover, 'reply'), cover),
    ask: "为车载语音助手设计助手播报条，548 × 72 px，浅色主题。助手播报「正在打开所有车窗，后窗降到一半，车内温度设为 22°。」",
    prompt: `为车载语音助手设计助手播报条，548 × 72 px，浅色主题。助手播报「正在打开所有车窗，后窗降到一半，车内温度设为 22°。」
胶囊水平居中，高 72 px、半径 36 px，左内边距 12 px、右 28 px，元素间距 12 px。浅色用 #FFFFFF，1 px 内描边（#1D1D1F，9%），0 4 16 投影（rgb(28,28,46)，12%），背景模糊 40。文字为单行 Inter Medium 24/32、#1D1D1F、字距 0，胶囊随内容伸缩。
在 x = 12、y = 12 放 48 × 48 px 深蓝宝石色光学玻璃球。球内由深色核心、反向漂移的青色流体和随语音脉动的亮色横向光丝三层组成。边缘加清晰的菲涅耳高光，下方加带色接触阴影，球后加干净的青蓝径向光晕。
内容下方放环境光椭圆，x = −11、y = 41，比胶囊宽 18 px，高 56 px，图层模糊 40（CSS blur 20 px），整体不透明度 0.45，受胶囊裁切。水平渐变为透明 rgb(100,210,255)、25% 处同色 90%、60% 处 rgb(10,132,255)、85% 处 rgb(94,92,230)（90%）、末端同色透明。
回复逐词从短暂的运动模糊中淡入。文字超出 448 px 时滚动，两端各 10% 渐隐。球内流体旋转，文字下方光晕随语音强度起伏。`,
    wrong: [["15.5 px 文字挤成两行", '回复包含在 72 像素的条中。'], ["关键词变蓝，像链接", '“所有窗户”和“22°”读起来像链接。'], ["用均衡器代替助手球体", '酒吧代替助理。']],
    notes: [["24/32 的单行文字", '文字从模糊凝结；该线在一个窗口中滑动，该窗口在两侧边缘逐渐消失。'], ["使用组件库的光学球体", '助理说话时，液体会转动。'], ["光晕随语音强度变化", '字下有五片蓝色光芒起落。']],
  },
  VP: {
    W: 700, before: () => voiceBefore('VP', 548), name: "主动建议", cover: 1, fullStage: true, testReference: 'Figma',
    html: (_, cover) => voStage(548, voPill('ask', '要打开车窗吗？', 0, cover, 'ask'), cover),
    ask: "为车载语音助手设计主动建议，548 × 72 px，浅色主题。助手先问「要打开车窗吗？」，然后等待回答。",
    prompt: `为车载语音助手设计主动建议，548 × 72 px，浅色主题。助手先问「要打开车窗吗？」，然后等待回答。
胶囊水平居中，高 72 px、半径 36 px，左内边距 12 px、右 28 px，元素间距 12 px，宽度随内容伸缩。浅色用 #FFFFFF，1 px 内描边（#1D1D1F，9%），0 4 16 投影（rgb(28,28,46)，12%），背景模糊 40。文字为单行 Inter Medium 24/32、字距 0、#1D1D1F。
在 x = 12、y = 12 放 48 × 48 px 深靛色光学玻璃球，内部三层为暗色核心、柔和的紫色极光旋涡和缓慢呼吸的发光中心。边缘有清晰的菲涅耳高光，底部有紫色柔和接触阴影，球后有紫色径向光晕。
胶囊内部最底层的环境光椭圆位于 x = −11、y = 41，比胶囊宽 18 px，高 56 px，图层模糊 40（CSS blur 20 px），整体不透明度 0.45。水平渐变依次为透明 rgb(123,100,255)、25% 处 rgb(100,157,255)（90%）、60% 处 rgb(129,71,238)、85% 处 rgb(94,92,230)（90%）、末端同色透明。
开始时胶囊收至球体和首词「要」的宽度，球体轻微脉动。接着像播报一样逐词淡入，胶囊随句子伸展。末尾进入等待状态，紫色光晕转为缓慢呼吸。`,
    wrong: [["11 px 的建议标签", '全大写标签表示当前已经显示的内容。'], ["右侧额外加了麦克风控件", '额外的控制与问题竞争。'], ["两种小号文字争抢视线", '在线上方有一个“思考……”标签。']],
    notes: [["胶囊从球体展开", '药丸折叠成球体，发出“叮”的一声，然后随着问题展开。'], ["用紫色区分主动建议", '主动除了回复之外，还有自己的颜色。'], ["等待时光晕缓慢起伏", '一旦提出问题，光芒就会像说话一样停止移动。']],
  },
};
