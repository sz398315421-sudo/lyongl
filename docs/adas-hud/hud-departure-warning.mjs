export const departureWarningDuration = 7000;
export const departureWarningDefaults = Object.freeze({blue: '#01cff3', yellow: '#ffcb35', red: '#ff334d', flash: true});

const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

export function sampleDepartureWarning(plan, elapsed) {
  const amount = ease((elapsed - 900) / 2550) * (1 - ease((elapsed - 4650) / 1800));
  const offset = plan.offset * amount;
  const clearance = plan.clearance - Math.abs(offset);
  const yellow = 1 - ease((clearance - .32) / .38);
  const red = 1 - ease(clearance / .32);
  const flash = (1 - red) + red * (.65 + .35 * Math.cos(elapsed / 1000 * Math.PI * 3));
  return {offset, lineX: plan.lineX, yellow, red, flash};
}
