// Keep serialized option values stable while showing Chinese labels in the editor.
const optionNames: Record<string, string> = {
  Geometry: '基础造型', Line: '线条设置', Color: '色彩', Glow: '光效',
  Distortion: '空间形变', Animation: '动画', Curves: '曲线', All: '全部参数',
  Sine: '正弦波', Cosine: '余弦波', 'Multi sine': '多重正弦', Gaussian: '高斯分布',
  'Exponential decay': '指数衰减', Noise: '平滑噪声', FBM: '分形噪声', 'Custom Bézier': '自定义贝塞尔',
  Straight: '直线', Arc: '弧线', Dash: '虚线', Dot: '点阵', Particle: '粒子',
  'Fit width': '固定总宽', 'Fixed spacing': '固定间距',
  Horizontal: '水平渐变', Vertical: '垂直渐变', Radial: '径向渐变', Height: '按高度', Brightness: '按亮度',
  Solid: '纯色', 'Two colors': '双色渐变', 'Multi stop': '多色渐变', Analogous: '近似色配色',
  Normal: '正常', Add: '相加', Screen: '滤色', Multiply: '正片叠底',
  Static: '静态', Breathing: '呼吸', Flow: '横向流动', 'Traveling wave': '波峰移动',
  'Organic motion': '随机律动', Pulse: '能量脉冲', Reveal: '逐渐展开',
  Converge: '能量聚合', Dissolve: '能量消散',
  Forward: '正向', Reverse: '反向', Linear: '线性', Smooth: '平滑', 'Ease in / out': '缓入缓出',
  Independent: '独立上下边界', Symmetric: '上下对称',
  PNG: 'PNG 图片', SVG: 'SVG 矢量图', WebM: 'WebM 视频', MP4: 'MP4 视频',
  'PNG Sequence': 'PNG 图片序列', JSON: 'JSON 项目', Custom: '自定义',
  '3s': '3 秒', '5s': '5 秒', '10s': '10 秒',
}
export const optionLabel = (value: string) => optionNames[value] ?? value

const legacyNames: Record<string, string> = {
  'Untitled Wave': '未命名音波', 'Wave layer': '音波图层', 'Silver Wave': '银白光波',
  'Blue Energy': '蓝色能量波', 'Solar Field': '太阳光场', 'Neon Pulse': '霓虹脉冲',
  'Soft Breath': '呼吸光波', 'Digital Signal': '数字信号', 'Particle Flow': '粒子波', 'Aurora Field': '极光波场',
}
export const localName = (name: string) => legacyNames[name] ?? name
