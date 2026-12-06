export function bindHudRange(input, {saved, fallback = input.defaultValue, signed = false, update, change}) {
  const output = input.closest('label')?.querySelector('output');
  const min = Number(input.min);
  const max = Number(input.max);
  const unit = input.dataset.unit ?? '%';
  input.value = Number.isFinite(saved) ? saved : fallback;
  const sync = () => {
    const value = input.valueAsNumber;
    update(value);
    const valueText = `${signed && value > 0 ? '+' : ''}${value}${unit}`;
    if (output) output.value = valueText;
    input.setAttribute('aria-valuetext', valueText);
    input.style.setProperty('--range-fill', `${(value - min) / (max - min) * 100}%`);
  };
  input.addEventListener('input', () => {
    sync();
    change();
  });
  sync();
  return () => {
    input.value = fallback;
    sync();
  };
}
