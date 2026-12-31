const signals = {stop: 1500, go: 7500};

const stage = (label, start, preview = start, extra) => ({label, start, preview, ...extra});

function turn(id, direction) {
  return {
    id, medusa: true, baked: id, atlasVersion: 1, name: `章鱼箭头 · 路口${direction}`,
    durationMs: 9400,
    stages: [stage('直行接近', 0), stage('游向远处', 1200, 3150), stage('入弯', 3700, 5520), stage('转向指路', 7000, 8240)]
  };
}

export const medusaPresets = Object.freeze({
  straight: {
    id: 'straight', medusa: true, baked: 'straight', atlasVersion: 5, name: '章鱼箭头 · 直行', durationMs: 8800,
    stages: [stage('竖直游动', 0), stage('绕弧起游', 180, 1890), stage('水平前游', 3620, 3700),
      stage('收伞推进', 3800, 4310), stage('舒展滑行', 4510, 5120),
      {label: '收伞推进', start: 6300}, {label: '舒展滑行', start: 7010}]
  },
  signal: {
    id: 'signal', medusa: true, baked: 'signal', atlasVersion: 1, name: '章鱼箭头 · 等红绿灯', durationMs: 10300,
    stages: [stage('接近路口', 0), stage('红灯等待', signals.stop, 2850, {signal: 'red'}),
      stage('绿灯起步', signals.go, 9450, {signal: 'green'})]
  },
  left: turn('left', '左转'),
  right: turn('right', '右转')
});
