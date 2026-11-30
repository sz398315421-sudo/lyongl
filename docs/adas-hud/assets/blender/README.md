# HUD 三维折面箭头

来源：`AR箭头动画_Cycles统一朝向.blend`。

网页保留原 Blender 模型的折面顶点色、实体侧面、倒角、轮廓亮边和中央折脊。五个实例使用原工程逐帧采样的位置、四元数与显隐数据，覆盖完整 446 帧，25 fps，总长 17.84 秒。

- `arrow.glb`：共享单箭头模型，包含实际倒角和亮边网格。
- `motion.json`：原工程 446 帧、五个箭头的姿态，以及匹配相机数据。

GLB 保留 Blender 坐标系（导出时 `export_yup=False`）；网页按原始相机渲染。导入其他三维软件时，请按需调整坐标朝向。Cycles 的节点材质转为 glTF 支持的材质和顶点颜色；实时渲染的光照与 Cycles 离线成片存在差异。

在 HUD 顶部选择「Blender 箭头」，点击「动态演示」播放；支持时间轴、片段选择、倍速，以及现有的厚度、颜色、亮度、位置、组件开关。箭头转向由原工程动画驱动；「转向指引」设置控制 HUD 信息图标与文字，不会改写这套烘焙动画。

透明 PNG 与场景 PNG 均包含当前帧的三维箭头；SVG 将箭头嵌入为透明 PNG，HUD 文字和图形保留矢量。使用「下载三维模型」可以获取真实 GLB。

重新导出：

```powershell
blender -b 'AR箭头动画_Cycles统一朝向.blend' --python scripts/export-hud-blender.py -- docs/adas-hud/assets/blender
$env:HMI_BUILD_PACKAGE='path/to/package.json'
node scripts/build-hud-arrow.mjs
```

导出不会覆盖或修改源 `.blend` 工程。
