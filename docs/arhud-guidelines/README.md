# AR-HUD设计指南 v1.3.0

资料核验：2026-11-07。双击index.html离线打开；保留同目录脚本、样式与assets。正文、原图、搜索、参数复制与换算无需服务器或外部网络。文献官网链接需要联网。

## v1.3修订

从顶部「布局研究」进入，可对照14款车型的原图并下载布局矩阵。

## v1.2修订

- 参考HarmonyOS官方指南的内容分类，采用概述、组成、规格、使用规则、适配和参考资料的说明形式。来源DS01／DS02／DS03；HiCar和移动端参数不直接转为HUD规范。
- 移除本项目创作的道路、HUD合成示意、14个自绘图标及相关测试渲染图。旧示意不进入本版资源包。
- 使用8幅有出处的原图：问界M9官方手册、理想i8官方手册、Audi官方技术图，以及国内HMI指南公开草案图1—4。PDF图4为保留原始尺寸标注的局部渲染，其余提取原嵌入图像或保留官网图。
- 所有来源、版本、位置、处理方式、SHA-256和用途边界见figures.json与《图片来源与使用说明.md》。原图不叠加项目UI，不以截图反推参数。
- 保留三种1920×1080坐标模板与六种场景的行为／验证清单，以文字表格呈现。它们是项目建议，不标注为厂商规范。

## 内容

52项可追溯来源，34条规则，14家供应商检索结果，四份国内正式标准的公开登记与HMI公开草案，16个组件族，8幅原图。正式标准全文未取得，不声称已核验最终数值或完成合规验收。

## Figma状态与本地生成

在线目标文件：https://www.figma.com/design/8W2MZhaESR6vZgS0D7pT1U

**在线画布尚未完成写入，不能将本地插件视为已完成的在线组件库。** 原有Starter MCP额度与云端插件版本字段问题尚未解决。

随包本地生成器包含3页：使用说明与基础变量、组件与变体、官方图例与适配。预期44变量、8文本样式、16组件族、47变体、14个批准资产槽位及8幅官方／规范原图。槽位内没有自绘交通图标；须替换为目标车型批准的符号。官方图片只作来源参考，保持原内容，不覆盖项目UI。

在已登录的Figma桌面端新建空白Design文件，创建一个带UI的新开发插件。保存到独立目录后运行：

    node figma-plugin/install.mjs "Figma生成的manifest.json绝对路径"

安装助手保留真实插件ID并备份旧文件；随后从Development菜单运行。需要Noto Sans SC Regular／Medium／SemiBold／Bold，字体随完整包提供。manifest.json为无发布ID的开发模板。直接导入若被客户端接受，也可使用该模板。云端旧脚手架没有更新成功，不要把它当随包本地插件。

原生Figma生成、导入及视觉验收仍需在目标环境完成；本次只执行模拟API检查。

## 文件

- index.html／style.css／app.js：离线文档。
- spec.mjs／spec.json／tokens.css：共享参数与证据；字号仍是可调整起点。
- document-reference.mjs／figures.json／assets/references：官方原图及来源元数据。
- 图片来源与使用说明.md：逐图版本、位置、处理方式及使用边界。
- 供应商与国内标准补充研究.md／supplier-matrix.csv／research-search-log.json：厂商研究、参数矩阵与检索缺口。
- sources.csv：文献索引，包含版本和定位。
- figma-plugin：本地组件生成器；code.js与code.ts同源。
- qa：字体轮廓、DOM检查与模拟API检查。没有实车或原生Figma通过记录。

## 验证

已检查官方引用图片内容与来源、资源路径、SHA-256、目录、搜索、证据筛选、原图案例切换、换算、复制和打印事件。浏览器拒绝本地file URL访问，本次没有通过其他浏览器路径绕过限制；整页浏览器视觉及打印分页仍未实测。字体字形可测量，实际亮度、道路可辨性、AR注册精度须在目标硬件验证。

## 构建

日常：node prepare-plugin.mjs → node finalize.mjs → node verify.mjs → node qa/mock-figma.mjs → PowerShell运行package.ps1。

原图重提取：提供原始公开PDF后运行extract-reference-figures.py，需要pypdf和pdftoppm；再运行prepare-reference-assets.mjs更新哈希。交付包已包含原图，离线阅读无需这些工具。prepare-reference-assets.mjs中官网副本取自本工作区既有output/assets归档。

第三方插图版权归出版方，仅作必要的研究说明引用；不是可自由复用的交通符号库。Noto Sans SC遵循随包SIL OFL 1.1。


## 功能与模式研究（2026-11-23 新增）

从主页“功能与模式”或打开 `vehicle-function-study.html`。26 款样本（中国品牌 14、海外品牌 12），22 款附车型 HUD／信息带原图。含术语作用、双车场景对照、7 类任务、26 车矩阵、原图详解及国内外差异。证据按市场、年款、手册／演示／媒体图片区分，缺图及未核实能力明确标出。

可离线查看；原图不叠绘 UI。`vehicle-function-matrix.csv` 为完整矩阵，`vehicle-function-evidence.json` 为车型与图源证据，`vehicle-function-sources.csv` 为资料索引，`HUD功能与模式研究.md` 为可继续修改的正文。网页提供打印入口。源数据与构建脚本为工作区 `build_function_study.py`，构建后不会覆盖旧布局研究内容。

## 座舱交互研究

从主导航「座舱交互」进入 `cockpit-interaction-study.html`。专题用 7 张用户提供的概念展板拆解 PHUD 和 AR-HUD 的信息分工、副驾确认流程、仪表和中控的跨屏取景及充电设置反馈。展板和网页模拟均可离线使用。
