# HUD 三维场景与投影素材

- 路线与车辆预览使用 ADAS 的引导光带与已处理的 BMW X6M Competition Assetto 模型。车辆作者为 vecarz（heynic），许可为 CC BY 4.0。源模型链接、改动与许可见 [ADAS 完整鸣谢](../adas/CREDITS.md)。

- Blender 箭头由用户提供的本地「立体箭头 / Blender复刻 / AR箭头动画_Cycles统一朝向.blend」导出，保留实际模型与原工程动画。网页仅将材质转换为 glTF 支持的形式，源工程未改动；来源与坐标约定见 [Blender 素材说明](assets/blender/README.md)。

- 背景渲染直接复用 DriveScene Studio / ADAS 的 World 与环境模型，原作 Peixin；代码 MIT，原创环境 CC BY 4.0。保留 [ADAS 完整鸣谢](../adas/CREDITS.md)、[MIT 许可](../adas/LICENSE)、[环境许可](../adas/ASSET-LICENSE.md)。分享包含三维环境的合成图时请注明 DriveScene Studio / Peixin。
- 动态交通流使用 Nieve5677 创作的 Tesla Model Y（CC BY 4.0），几何来自 DriveScene Studio Community 发布的车型。 [模型来源、许可与改动](../adas/assets/traffic-model-y/CREDITS.md)
- 工作台预览旁车沿用 ADAS 的灰白简化车型。 [共用模型鸣谢](../adas/assets/traffic-clay/CREDITS.md) 蓝色光轨预设中的静态厢式车由 HUD 代码建模。
- [Three.js](../adas/THREE-LICENSE.txt) 和 [Meshopt](../adas/MESHOPT-LICENSE.txt) 采用 MIT 许可。
- 立体箭头挤出几何、仪表台、方向盘与路灯模型为新增代码绘制。Pinterest 参考图仅在参考对话框显示，不进入 PNG/SVG 导出。参考图片权利归原作者，来源见 [REFERENCES.md](REFERENCES.md)。
- 导航、方向盘、音乐、告警及操作图标采用 Remix Icon v4.6.0，Remix Design 及其贡献者，Apache-2.0。在 [Iconfont 的 Remix 图标集](https://www.iconfont.cn/collections/detail?cid=34056) 核对图标体系；Iconfont 下载入口要求登录，因此实际 SVG 取自 [官方公开源文件](https://github.com/Remix-Design/RemixIcon/tree/v4.6.0)。保留 [完整许可](assets/icons/LICENSE.txt)、[逐图来源](assets/icons/manifest.json) 和原始 SVG。显示时只改变尺寸、颜色与位置；导出将图标路径直接嵌入 SVG，不依赖字体或在线服务。
