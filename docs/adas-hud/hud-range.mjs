export function bindHudRangeNumber(input, {
  fallback = input.defaultValue,
  output = input.closest('label')?.querySelector('output'),
  number, unit = input.dataset.unit ?? '%', scale = 1, keepOutput = false
} = {}) {
  if (!number) {
    const label = input.closest('label');
    const titleId = input.getAttribute('aria-labelledby');
    const name = input.getAttribute('aria-label') ?? document.getElementById(titleId)?.textContent.trim()
      ?? label?.firstElementChild?.textContent.trim() ?? input.labels?.[0]?.textContent.trim() ?? '滑块';
    if (label && input.id) label.htmlFor = input.id;
    const value = document.createElement('span');
    value.className = 'hud-range-value';
    number = document.createElement('input');
    number.type = 'number';
    number.setAttribute('aria-label', `${name}数值`);
    value.append(number);
    if (unit) {
      const suffix = document.createElement('span');
      suffix.textContent = unit;
      value.append(suffix);
    }
    if (keepOutput) {
      output.before(value);
      value.append(output);
    } else if (output) {
      output.replaceWith(value);
    } else {
      input.before(value);
    }
  }
  number.id ||= `${input.id}-number`;
  number.title = '双击恢复默认值';
  number.classList.add('hud-range-number');
  number.inputMode = Number(input.step || 1) * scale % 1 ? 'decimal' : 'numeric';
  let editing = false;
  const display = value => Number((Number(value) * scale).toFixed(8));
  function sync() {
    const min = String(display(input.min || 0));
    const max = String(display(input.max || 100));
    const step = input.step === 'any' ? 'any' : String(display(input.step || 1));
    if (number.min !== min) number.min = min;
    if (number.max !== max) number.max = max;
    if (number.step !== step) number.step = step;
    if (number.disabled !== input.disabled) number.disabled = input.disabled;
    if (!editing) {
      const value = String(display(input.value));
      if (number.value !== value) number.value = value;
    }
  }
  function apply(value) {
    editing = false;
    if (!Number.isFinite(value)) {
      sync();
      return;
    }
    input.value = String(value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
    input.dispatchEvent(new Event('change', {bubbles: true}));
    sync();
  }
  number.addEventListener('input', () => { editing = true; });
  number.addEventListener('change', () => apply(number.valueAsNumber / scale));
  number.addEventListener('blur', () => {
    editing = false;
    sync();
  });
  number.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      number.blur();
    }
  });
  number.addEventListener('dblclick', () => apply(Number(typeof fallback === 'function' ? fallback() : fallback)));
  input.addEventListener('input', () => {
    editing = false;
    sync();
  });
  sync();
  return sync;
}

export function bindHudRange(input, {saved, fallback = input.defaultValue, signed = false, number, update, change}) {
  const min = Number(input.min);
  const max = Number(input.max);
  const unit = input.dataset.unit ?? '%';
  input.value = Number.isFinite(saved) ? saved : fallback;
  const syncNumber = bindHudRangeNumber(input, {fallback, number, unit});
  const sync = () => {
    const value = input.valueAsNumber;
    update(value);
    const valueText = `${signed && value > 0 ? '+' : ''}${value}${unit}`;
    input.setAttribute('aria-valuetext', valueText);
    input.style.setProperty('--range-fill', `${(value - min) / (max - min) * 100}%`);
    syncNumber();
  };
  input.addEventListener('input', () => {
    sync();
    change();
  });
  sync();
  return (value = fallback) => {
    input.value = Number.isFinite(value) ? value : fallback;
    sync();
  };
}
