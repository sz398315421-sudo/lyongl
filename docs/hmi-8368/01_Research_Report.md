# SPHE8368 车载中控 HMI 设计研究

研究日期 2026-12-08。42 条案例与方案，101 张参考图，6 个原创概念。

- [结论与评审](index.html#overview)
- [硬件与证据](index.html#hardware)
- [图形架构与限制](index.html#architecture)
- [视觉效果矩阵](index.html#effects)
- [市场案例库](index.html#cases)
- [核心页面](index.html#pages)
- [视觉与组件规范](index.html#design)
- [动效规范](index.html#motion)
- [资源交付](index.html#assets)
- [法规和人机工程](index.html#regulation)
- [概念方案](index.html#concepts)
- [性能验证](index.html#performance)
- [来源与待确认](index.html#sources)

## 评审结论

### 评审决策

以 U 类的保守 2D 路径作为第一版设计预算。首页固定一个主要任务、一个媒体区和一个车控/连接快捷区。状态栏、底栏和列表组件跨页复用，视觉层级由字重、明度分区和留白形成。车辆切倒挡优先接管视频平面，投屏与原生 UI 分开计量。

将极简卡片和扁平模块化选入首轮真机对照。轻拟物方向可先做成同布局的替换皮肤。先过基础板的触控、冷启动、倒车、连接并发门槛，再启用局部过渡。

### 三项冻结输入

- 完整料号 + PCB 版 + BSP tag。基础版、C、U、XU 和 P 分别登记，存储、RAM、显示时序按整机核验。
- 屏与车辆功能清单。确认物理宽高、面板时序、驱动实际 RGB 格式、左右舵、车身信号、倒车类型、互联地区授权。
- 性能账本。验收首有效帧、触控和 p95 帧时间。分别实测图层竞争、内存低水位和热降频。

### 证据与不确定性

A 指原厂、标准机构或监管正文。B 指原厂初版、供应商、制造商文件镜像或媒体实测。C 指有冲突或关联不足的线索。Dasaita 手册的芯片名与 CPU/RAM 冲突，SXT 产品名称含 8368XU 但未独立核验丝印。两者保留为线索。五菱规格属于板级样本。

项目 SKU、并发质量和真机数据待确认。图像包括厂商手册、实车照片、方案图及投屏资料，逐图注明。


[研究报告 PDF](02_Research_Report.pdf) · [硬件对照工作簿](04_Hardware_Comparison.xlsx) · [设计规范](05_HMI_Design_Guidelines.md) · [Design Tokens](06_Design_Tokens.json) · [视觉效果矩阵](07_Visual_Effect_Matrix.xlsx) · [案例索引](08_Case_Study_Library/索引.md) · [图片清单](09_Reference_Images/索引.md) · [交互原型索引](10_Design_Concepts/索引.md) · [真机性能计划](11_Performance_Test_Plan.md) · [设计评审工作簿](12_Design_Review_Checklist.xlsx) · [资源交付检查表](13_Asset_Delivery_Guidelines.md) · [来源索引](14_Research_Sources.md)

## 不同 8368 型号的能力边界

### CPU 与 SoC 命名

基础版公开确认 Cortex-A9。U 和 XU 为 Cortex-A7 + Andes N13，N13 是协处理器。P 独立列 A55 双/四核和 RPU。C 板级资料列 ARM Cortex 与 843 MHz，具体子架构须用丝印、SoC ID 和订货表确认，不由 UC 名称推定。

### 显示与刷新

U 初版列 1366×768，基础版 LVDS 达 1920×1080，C 板级资料出现 1920×960，XU 列双 LVDS，P 初版列双 1080p。面板链路、扫描帧率、视频解码帧率和 UI 提交独立判断。16:9、超宽及其他比例都有具体时序和缓冲条件。

### DDR 与图形

1/2/4 Gb 对应约 128/256/512 MiB 器件容量。128 MiB SiP 场景下以进程可分配量、CMA 水位、解码驻留三个账本估算。GPU 峰值算力用于区分芯片能力，UI 性能按测试框架、并发和实车配套另行验收。


| 型号 | CPU / 核数 / 主频 | 图形 / 合成 | RAM / Flash | 显示 / 刷新 | 视频 / 图片 | 系统 / 互联 | 启动 / 加载 | 证据与边界 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SPHE8368 | Cortex-A9。应用核数及 CPU 主频待确认 | 原厂列 GPU、32-bit RGBA OSD、双线性放大。GPU 类型、图层数和纹理格式待确认 | DDR3 控制器最高标称 1600 MHz（原厂写法）。实装 RAM 待确认。NAND 控制器，容量由 BOM 决定 | 18/24-bit TTL、双 LVDS。LVDS 最高 1920×1080。刷新率、屏时序待确认 | MPEG1/2、MPEG4-SP、H.264 实时 1080p。JPEG 路径待确认 | 系列目录列 CarPlay / Android Auto，具体 SDK、CarLife 待确认 | 无同板实测 | H01 原厂。规格适用于无后缀型号 |
| SPHE8368-C | 五菱 PDD-A1050D 文件列 ARM Cortex、843 MHz。子架构和核数待确认 | 2D/3D 图形接口、合成面和 Alpha 能力待确认 | 五菱该板 BOM 的 Winbond DDR3 4Gb / ONFI NAND 2Gb → 约 512/256 MiB 器件容量。UI 可用量待确认 | 该主机技术资料写 10.25″、1920×960，屏体尺寸栏与该对角尺寸/比例疑有不一致，须用屏料号校核。Hz 待确认 | 该主机 CVBS 倒车与静/动态轨迹线；视频与 JPEG 上限待确认 | 该主机文件列有线 CarPlay / Android Auto。具体 OS、UI 框架、CarLife 待确认 | 无同板实测 | H06、H07、H07A。板级样本。不可推断等同 -UC |
| SPHE8368-U | Cortex-A7 主处理器 + Andes N13 协处理器。应用核数与主频待确认 | U 初版订货表列 2D GPU，支持接口、图层/Alpha 数量、旋转/缩放代价待真机验证。3D 无公开承诺 | SiP 1Gb DDR2 ≈ 128 MiB；SPI NAND/eMMC 见初版方案框图，容量由板级决定 | TTL / 单 LVDS / MIPI，初版上限 1366×768。Hz、时序待确认 | MPEG1/2、MPEG4-SP、H.264 1080p；初版列硬件 JPEG，720p 摄像输入 | Linux SDK。标准 U 订货表有 CarPlay / Android Auto；CarLife 见分销商方案 | 蓝星板级宣称 Linux 3 s，终点与环境未知。页面无数据 | H02、H05、H08、H09。3 s 仅作追问线索 |
| SPHE8368-XU / -2U | Cortex-A7 + N13。应用核数和主频待确认 | 原厂 XU 产品页未给 GPU ISA、接口和图层。2D/2.5D 路径待真机验证 | 2Gb DDR3 ≈ 256 MiB，外部 Flash 规格/容量待确认 | TTL / 双 LVDS。最大时序、分辨率、Hz 待确认 | MPEG1/2、MPEG4-SP、H.264 1080p，720p 摄像输入，图片后端待确认 | Linux SDK，官方目录列 CarPlay / Android Auto。CarLife 在本 SKU 待确认 | 无同板实测 | H03 原厂。优先以 2U 丝印和 BSP 核验 |
| SPHE8368-XU / -4U | Cortex-A7 + N13。应用核数和主频待确认 | 原厂 XU 产品页未给 GPU ISA、接口和图层，驱动能力待真机验证 | 4Gb DDR3 ≈ 512 MiB，外部 Flash 规格/容量待确认 | TTL / 双 LVDS。最大时序、分辨率、Hz 待确认 | MPEG1/2、MPEG4-SP、H.264 1080p，720p 摄像输入，图片后端待确认 | Linux SDK，官方目录列 CarPlay / Android Auto。CarLife 在本 SKU 待确认 | 无同板实测 | H03 原厂。与 2U 共用公开说明 |
| SPHE8368-P | Cortex-A55 双/四核，初版另列 RPU。CPU 主频待确认 | 原厂列 3D GPU 最高 20 GFLOPS。初版列 OpenGL ES 3.1，EGL/驱动与纹理/图层数待验证 | 初版 DDR3 16/32-bit，最高 16Gb 外存控制器地址能力。SPI NOR/NAND/eMMC，实装容量待确认 | 原厂列双屏，初版列双 1080p、TTL RGB888 和 LVDS。面板刷新、双屏并发时序待确认 | 官网承诺多格式 FHD。初版另列 MPEG/VC-1 至 1080p60、H.264/H.265 至 4K30、VP8/9 和 HW JPEG，签版及并发待确认 | Linux SDK。初版分订货号列 CarPlay / Android Auto，CarLife 待确认 | 无同板实测 | H04、H10。FHD 解码、双屏扫描与 UI FPS 是三件事 |
| U 衍生订货号 | UA、UL、UC、UE、ULE、ULC 同属初版 U 订货表，应用核数/主频未列 | 初版均列 2D GPU；供应商签版复核 | 以各订货号物料、温度和板级配置为准 | 按 U 的初版接口核验，精确板级时序待确认 | 同系列初版能力，需要 SDK 回归 | 初版 UA 列 Dolby；UL/ULE/ULC 不勾选 CarPlay / Android Auto；其余以签版为准 | 待真机验证 | H05 §3。温度不是 UI 性能指标 |
| P 衍生订货号 | PDL/PD/PDC/PDLC/PDE 双核；PQ/PQC/PQLC/PQE 四核 | 3D 能力按订货号、驱动和并发验证 | 板级实装待确认 | 板级实装待确认 | 按签版验证 | PDL/PDLC/PQLC 初版未勾选 CarPlay / Android Auto。HSM、AEC-Q100 按订货表复核 | 待真机验证 | H10 §3。功能许可单独核验 |
| 对照 SPHE8268K / SPHE8388 | 独立型号；8268K 官网另列。8388 与基础 8368 引脚兼容 | 8268K 方案图列 2D GPU。8388 图形待确认 | 独立 BOM | 独立面板 | 8388 车用机芯控制能力另列 | 8268K 可定位 RTOS 仪表或手机互联方案；8388 是支持 servo 的独立产品 | 不外推 | H01、H11、H12 |

## SPHE8368 / SPHE8368-C



| 参数 | SPHE8368 | SPHE8368-C |
| --- | --- | --- |
| CPU / 核数 / 主频 | Cortex-A9。应用核数及 CPU 主频待确认 | 五菱 PDD-A1050D 文件列 ARM Cortex、843 MHz。子架构和核数待确认 |
| 图形 / 合成 | 原厂列 GPU、32-bit RGBA OSD、双线性放大。GPU 类型、图层数和纹理格式待确认 | 2D/3D 图形接口、合成面和 Alpha 能力待确认 |
| RAM / Flash | DDR3 控制器最高标称 1600 MHz（原厂写法）。实装 RAM 待确认。NAND 控制器，容量由 BOM 决定 | 五菱该板 BOM 的 Winbond DDR3 4Gb / ONFI NAND 2Gb → 约 512/256 MiB 器件容量。UI 可用量待确认 |
| 显示 / 刷新 | 18/24-bit TTL、双 LVDS。LVDS 最高 1920×1080。刷新率、屏时序待确认 | 该主机技术资料写 10.25″、1920×960，屏体尺寸栏与该对角尺寸/比例疑有不一致，须用屏料号校核。Hz 待确认 |
| 视频 / 图片 | MPEG1/2、MPEG4-SP、H.264 实时 1080p。JPEG 路径待确认 | 该主机 CVBS 倒车与静/动态轨迹线；视频与 JPEG 上限待确认 |
| 系统 / 互联 | 系列目录列 CarPlay / Android Auto，具体 SDK、CarLife 待确认 | 该主机文件列有线 CarPlay / Android Auto。具体 OS、UI 框架、CarLife 待确认 |
| 启动 / 加载 | 无同板实测 | 无同板实测 |
| 证据与边界 | H01 原厂。规格适用于无后缀型号 | H06、H07、H07A。板级样本。不可推断等同 -UC |

## SPHE8368-U / SPHE8368-XU / -2U



| 参数 | SPHE8368-U | SPHE8368-XU / -2U |
| --- | --- | --- |
| CPU / 核数 / 主频 | Cortex-A7 主处理器 + Andes N13 协处理器。应用核数与主频待确认 | Cortex-A7 + N13。应用核数和主频待确认 |
| 图形 / 合成 | U 初版订货表列 2D GPU，支持接口、图层/Alpha 数量、旋转/缩放代价待真机验证。3D 无公开承诺 | 原厂 XU 产品页未给 GPU ISA、接口和图层。2D/2.5D 路径待真机验证 |
| RAM / Flash | SiP 1Gb DDR2 ≈ 128 MiB；SPI NAND/eMMC 见初版方案框图，容量由板级决定 | 2Gb DDR3 ≈ 256 MiB，外部 Flash 规格/容量待确认 |
| 显示 / 刷新 | TTL / 单 LVDS / MIPI，初版上限 1366×768。Hz、时序待确认 | TTL / 双 LVDS。最大时序、分辨率、Hz 待确认 |
| 视频 / 图片 | MPEG1/2、MPEG4-SP、H.264 1080p；初版列硬件 JPEG，720p 摄像输入 | MPEG1/2、MPEG4-SP、H.264 1080p，720p 摄像输入，图片后端待确认 |
| 系统 / 互联 | Linux SDK。标准 U 订货表有 CarPlay / Android Auto；CarLife 见分销商方案 | Linux SDK，官方目录列 CarPlay / Android Auto。CarLife 在本 SKU 待确认 |
| 启动 / 加载 | 蓝星板级宣称 Linux 3 s，终点与环境未知。页面无数据 | 无同板实测 |
| 证据与边界 | H02、H05、H08、H09。3 s 仅作追问线索 | H03 原厂。优先以 2U 丝印和 BSP 核验 |

## SPHE8368-XU / -4U / SPHE8368-P



| 参数 | SPHE8368-XU / -4U | SPHE8368-P |
| --- | --- | --- |
| CPU / 核数 / 主频 | Cortex-A7 + N13。应用核数和主频待确认 | Cortex-A55 双/四核，初版另列 RPU。CPU 主频待确认 |
| 图形 / 合成 | 原厂 XU 产品页未给 GPU ISA、接口和图层，驱动能力待真机验证 | 原厂列 3D GPU 最高 20 GFLOPS。初版列 OpenGL ES 3.1，EGL/驱动与纹理/图层数待验证 |
| RAM / Flash | 4Gb DDR3 ≈ 512 MiB，外部 Flash 规格/容量待确认 | 初版 DDR3 16/32-bit，最高 16Gb 外存控制器地址能力。SPI NOR/NAND/eMMC，实装容量待确认 |
| 显示 / 刷新 | TTL / 双 LVDS。最大时序、分辨率、Hz 待确认 | 原厂列双屏，初版列双 1080p、TTL RGB888 和 LVDS。面板刷新、双屏并发时序待确认 |
| 视频 / 图片 | MPEG1/2、MPEG4-SP、H.264 1080p，720p 摄像输入，图片后端待确认 | 官网承诺多格式 FHD。初版另列 MPEG/VC-1 至 1080p60、H.264/H.265 至 4K30、VP8/9 和 HW JPEG，签版及并发待确认 |
| 系统 / 互联 | Linux SDK，官方目录列 CarPlay / Android Auto。CarLife 在本 SKU 待确认 | Linux SDK。初版分订货号列 CarPlay / Android Auto，CarLife 待确认 |
| 启动 / 加载 | 无同板实测 | 无同板实测 |
| 证据与边界 | H03 原厂。与 2U 共用公开说明 | H04、H10。FHD 解码、双屏扫描与 UI FPS 是三件事 |

## U 衍生订货号 / P 衍生订货号



| 参数 | U 衍生订货号 | P 衍生订货号 |
| --- | --- | --- |
| CPU / 核数 / 主频 | UA、UL、UC、UE、ULE、ULC 同属初版 U 订货表，应用核数/主频未列 | PDL/PD/PDC/PDLC/PDE 双核；PQ/PQC/PQLC/PQE 四核 |
| 图形 / 合成 | 初版均列 2D GPU；供应商签版复核 | 3D 能力按订货号、驱动和并发验证 |
| RAM / Flash | 以各订货号物料、温度和板级配置为准 | 板级实装待确认 |
| 显示 / 刷新 | 按 U 的初版接口核验，精确板级时序待确认 | 板级实装待确认 |
| 视频 / 图片 | 同系列初版能力，需要 SDK 回归 | 按签版验证 |
| 系统 / 互联 | 初版 UA 列 Dolby；UL/ULE/ULC 不勾选 CarPlay / Android Auto；其余以签版为准 | PDL/PDLC/PQLC 初版未勾选 CarPlay / Android Auto。HSM、AEC-Q100 按订货表复核 |
| 启动 / 加载 | 待真机验证 | 待真机验证 |
| 证据与边界 | H05 §3。温度不是 UI 性能指标 | H10 §3。功能许可单独核验 |

## 对照 SPHE8268K / SPHE8388



| 参数 | 对照 SPHE8268K / SPHE8388 |
| --- | --- |
| CPU / 核数 / 主频 | 独立型号；8268K 官网另列。8388 与基础 8368 引脚兼容 |
| 图形 / 合成 | 8268K 方案图列 2D GPU。8388 图形待确认 |
| RAM / Flash | 独立 BOM |
| 显示 / 刷新 | 独立面板 |
| 视频 / 图片 | 8388 车用机芯控制能力另列 |
| 系统 / 互联 | 8268K 可定位 RTOS 仪表或手机互联方案；8388 是支持 servo 的独立产品 |
| 启动 / 加载 | 不外推 |
| 证据与边界 | H01、H11、H12 |

## SDK、2D 合成与多媒体并发

### 三条可落地的软件路线

- **原厂 SDK/现有 GUI 优先。** 在同一板上运行 fill、blit、旋转、缩放、透明矩形、JPEG 和字体微基准，验证硬件后端与缓冲对齐。优先评估能复用倒车、音频和连接状态机的路径。
- **SDL2。** 输入、音频、纹理 blit 适合定制 2D。需要实现车控页面、布局、国际化与焦点。通过 SDL_RendererInfo 验证实际 backend，测软件回退，与厂商 2D blitter 对照。D01
- **Qt。** QML/文本/多语言收益与镜像、内存、启动、授权成本并计。LinuxFB 为软件路径，EGLFS 依赖 EGL/OpenGL ES 与厂商驱动。P 若驱动可得可做对照，U/XU 先跑小样。D02
- **LVGL。** C 组件、局部 buffer 和可控的资源加载适合 2D。检查 display flush、partial/direct/full、DMA/fence 与输入；软件透明和圆角随区域增长。Lottie 需要对应版本、ThorVG 和实测缓冲。D03/D09

### 合成与纹理探针

索取 RGBA/565/YUV 格式、stride 对齐、预乘约定、缩放比、Plane 数、z 序、缓存一致性和并发限制。DRM/KMS 查询 Plane 属性和原子提交条件。fbdev/厂商 API 则确认是否复制 shadow buffer。用同色条验证色彩范围、字节序与 Alpha。D04

### 2.5D、图片、启动和互联

2.5D 首选一个预栅格视觉面、有限透视与局部位移。WebP/PNG/SVG 支持取决于软件栈。U/P 初版硬件 JPEG 用于确认硬件块，UI API 及并发另测。首访图片分 IO、解码/转换、上传与显示提交。CarPlay、AA、CarLife 分协议、许可、地区、接入方式验收。H08 的 3 秒对应单家方案，需要对齐 ACC 与首可交互帧定义。


## 先保证倒车与输入，再分配视觉预算

### 按任务分配优先级

倒车和安全画面优先，随后是车辆已确认的提示和高频控件，再分配给通话、投屏和前景任务。热降级优先减少波形、全屏 Alpha 和复杂切换，其次回收大图与缩略图。稳定后逐档恢复。

### 减少可避免的图形开销

一张预渲染不透明底图可以保留明暗层次，移动的文字和焦点独立脏区刷新。静态停留不重复提交同一帧。验证视频平面、原生 OSD 与安全提示是否在标称图层数下并行。设备加载时将磁盘读、解码、glyph 构建、上传和显示分别打点。


## 视觉效果按可测的实现路径分级

开销是实现机制的相对估算。GPU 列含 2D 或 3D 后端，驱动与真机耗时待验证。A 优先，B 控制范围，C 静态或预渲染替代，D 等待 BSP 能力证据。

| 视觉效果 | 实现原理 | CPU 开销 | GPU/2D 开销 | 内存开销 | 实现难度 | 推荐程度 | 替代方案 | 验证方法 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 纯色填充 | 后台位图/FillRect，脏区刷新 | 低 | 无或低 | 无新增贴图 | 低 | A | 平面底色、细分割线 | 计时 fill + flush，记录刷新面积 |
| 线性渐变 | 预制窄条拉伸，缓存渐变面 | 离线低/实时中 | 低或回退 CPU | 窄条低，整屏高 | 低 | A（离线） | 两色面、色阶抖动 | RGB565 暗色带、VBlank 同步 |
| 径向渐变 | 透明局部预制光斑 | 低至中 | 低至中 | 按外接矩形计 | 中 | B | 单色分区或不透明底图 | 叠加耗时、夜间亮斑检查 |
| 透明度叠加 | 预乘 Alpha source-over | 软件中 | 待真机验证 | 透明面 4B/px，可能需副本 | 中 | B | 实色复用、双色选中态 | 比较 25% 局部同屏 0/1 层 |
| 多层半透明 | 多路读写同一区域并合成 | 软件高 | 吞吐/带宽待真机验证 | 每层表面、目标缓冲 | 高 | C | 先将固定层烘成一图 | 1/2/3 层同机跑投屏 |
| 毛玻璃 | 背景采样/模糊/调色/融合 | 软件高 | 渲染靶与驱动待真机验证 | 抓屏和中间面 | 高 | C | 应用背景对应预模糊贴图或实色 | 动态内容换屏与内存峰值 |
| 实时高斯模糊 | 双向卷积、降采样与回写 | 高 | 高或不可用，待真机验证 | 至少输入/中间/输出 | 高 | D | 预模糊 / 半不透明色面 | A/B 压测同区域卷积与回写 |
| 静态预渲染模糊 | 离线生成背景/叠层 | 低 | 低或待真机验证 | 按解码尺寸，避免整屏双主题常驻 | 低 | A | 复用底色或裁切纹理 | 冷/热缓存、首解码和常驻检查 |
| 投影效果 | 九宫格或位图 Alpha | 低至中 | 少量局部合成 | 按透明边界计 | 低 | B | 描边与明度层级 | 实色 vs 阴影对比帧耗及夜间可辨性 |
| 内阴影 | 离线固定边缘与底填 | 低 | 低或回退 CPU | 少量边条 | 中 | B | 双线边缘 | 九宫拉伸拐角与渐变带 |
| 外发光 | 局部发光贴图 | 中 | 局部合成，待真机验证 | Alpha 外接框 | 中 | C | 高对比实线、选中点 | 大半径脏区与夜间对比 |
| 圆角及裁切 | 背景九宫/预裁图/局部软件 clip | 小目标低 | 实时圆角裁切待验证 | 九宫小，离屏掩码较大 | 低至中 | A（预裁） | 小圆角色块 | 1×边缘、565 明暗底、快速列表 |
| 蒙版 | 离线合成或小面积 A8 | 软件中高 | 格式与合成待验证 | A8 1 B/px + 彩色面 | 中 | B | 预裁固定形状、矩形简化 | 与纯色底对照、检查边缘 |
| 矢量图标 | SVG 源稿离线栅格，或 A8 着色 | 离线低/实时解析中 | 局部 blit 待验证 | 尺寸×状态数或单 mask | 低 | A（离线） | 图集 PNG 与热点映射 | 字形锐度、图集溢出与加载 |
| 动态壁纸 | 视频平面或逐帧全屏重绘 | 持续中高 | 带宽高，视频/倒车争抢 | 多解码面+图层 | 高 | D | 同画面静态海报 | 并行倒车/无线互联，观察长尾 |
| 粒子动效 | 按粒子更新位置和混合绘制 | 中高 | 覆盖叠加高 | 局部缓冲可控 | 高 | D | 状态光点/单条扫光 | 压测逐步增粒子、掉帧和温升 |
| 序列帧动画 | 有限 ROI + 2~3 帧环形解码缓冲 | 取决于编码/IO | 低至中 | 单帧 W×H×Bpp×驻留数 | 中 | B | 静态起止图、小面积位移 | 静态、逐帧、预解码三组 A/B |
| Lottie 动画 | JSON 路径/节点更新，LVGL/ThorVG 等光栅 | 随路径与遮罩增长 | 不能假定走 GPU | JSON、渲染面、缓存 | 中高 | C | 关键姿态图集或简单参数动画 | 逐项关掉 mask/形变后测 p95 |
| 实时波形 | 音频包络低频采样，画低列数矩形 | 低至中 | Fill/ROI，小 | 单小面和采样历史 | 中 | B | 静态音符或 8 段电平 | 16 柱 15 Hz，与投屏并行看音画 |
| 3D 车辆模型 | 模型、贴图、深度+光照 | U/XU CPU 备选代价高 | P 驱动和性能待验证 | 顶点、纹理、深度、FBO | 高 | D | 预渲染 3/4 视角 | 单车型 P 板用低面数实测与倒车抢占 |
| 预渲染3D车辆模型 | 烘焙透视与材质，透明叠上车况热点 | 低 | 低至中 | 车型 × 主题 × 视角，按需解码 | 中 | A | 二维俯视线稿 | 外接框、冷加载、切主题峰值 |
| 页面切换动画 | 一次局部位移/淡入，复用 shell | 小 ROI 低至中 | 贴图混合/缩放待验证 | 尽量不缓存两张整屏 | 中 | B | 切换即刻呈现，按压反馈保留 | 快速多次点按与倒车插入 |
| 大面积背景动画 | 全屏连续多层或视频更新 | 高 | 高，待真机验证 | 大缓冲、解码与双帧 | 高 | D | 图层静止，仅动焦点 | 2 h 并发、温升与时序压力 |

## 视觉效果对照 1 / 5



| 效果与等级 | 原理 / CPU / GPU / 内存与难度 | 替代方案与验证 |
| --- | --- | --- |
| 纯色填充 / A | 后台位图/FillRect，脏区刷新。CPU 低。GPU 无或低。内存 无新增贴图。难度 低。 | 平面底色、细分割线。计时 fill + flush，记录刷新面积。 |
| 线性渐变 / A（离线） | 预制窄条拉伸，缓存渐变面。CPU 离线低/实时中。GPU 低或回退 CPU。内存 窄条低，整屏高。难度 低。 | 两色面、色阶抖动。RGB565 暗色带、VBlank 同步。 |
| 径向渐变 / B | 透明局部预制光斑。CPU 低至中。GPU 低至中。内存 按外接矩形计。难度 中。 | 单色分区或不透明底图。叠加耗时、夜间亮斑检查。 |
| 透明度叠加 / B | 预乘 Alpha source-over。CPU 软件中。GPU 待真机验证。内存 透明面 4B/px，可能需副本。难度 中。 | 实色复用、双色选中态。比较 25% 局部同屏 0/1 层。 |
| 多层半透明 / C | 多路读写同一区域并合成。CPU 软件高。GPU 吞吐/带宽待真机验证。内存 每层表面、目标缓冲。难度 高。 | 先将固定层烘成一图。1/2/3 层同机跑投屏。 |

## 视觉效果对照 2 / 5



| 效果与等级 | 原理 / CPU / GPU / 内存与难度 | 替代方案与验证 |
| --- | --- | --- |
| 毛玻璃 / C | 背景采样/模糊/调色/融合。CPU 软件高。GPU 渲染靶与驱动待真机验证。内存 抓屏和中间面。难度 高。 | 应用背景对应预模糊贴图或实色。动态内容换屏与内存峰值。 |
| 实时高斯模糊 / D | 双向卷积、降采样与回写。CPU 高。GPU 高或不可用，待真机验证。内存 至少输入/中间/输出。难度 高。 | 预模糊 / 半不透明色面。A/B 压测同区域卷积与回写。 |
| 静态预渲染模糊 / A | 离线生成背景/叠层。CPU 低。GPU 低或待真机验证。内存 按解码尺寸，避免整屏双主题常驻。难度 低。 | 复用底色或裁切纹理。冷/热缓存、首解码和常驻检查。 |
| 投影效果 / B | 九宫格或位图 Alpha。CPU 低至中。GPU 少量局部合成。内存 按透明边界计。难度 低。 | 描边与明度层级。实色 vs 阴影对比帧耗及夜间可辨性。 |
| 内阴影 / B | 离线固定边缘与底填。CPU 低。GPU 低或回退 CPU。内存 少量边条。难度 中。 | 双线边缘。九宫拉伸拐角与渐变带。 |

## 视觉效果对照 3 / 5



| 效果与等级 | 原理 / CPU / GPU / 内存与难度 | 替代方案与验证 |
| --- | --- | --- |
| 外发光 / C | 局部发光贴图。CPU 中。GPU 局部合成，待真机验证。内存 Alpha 外接框。难度 中。 | 高对比实线、选中点。大半径脏区与夜间对比。 |
| 圆角及裁切 / A（预裁） | 背景九宫/预裁图/局部软件 clip。CPU 小目标低。GPU 实时圆角裁切待验证。内存 九宫小，离屏掩码较大。难度 低至中。 | 小圆角色块。1×边缘、565 明暗底、快速列表。 |
| 蒙版 / B | 离线合成或小面积 A8。CPU 软件中高。GPU 格式与合成待验证。内存 A8 1 B/px + 彩色面。难度 中。 | 预裁固定形状、矩形简化。与纯色底对照、检查边缘。 |
| 矢量图标 / A（离线） | SVG 源稿离线栅格，或 A8 着色。CPU 离线低/实时解析中。GPU 局部 blit 待验证。内存 尺寸×状态数或单 mask。难度 低。 | 图集 PNG 与热点映射。字形锐度、图集溢出与加载。 |
| 动态壁纸 / D | 视频平面或逐帧全屏重绘。CPU 持续中高。GPU 带宽高，视频/倒车争抢。内存 多解码面+图层。难度 高。 | 同画面静态海报。并行倒车/无线互联，观察长尾。 |

## 视觉效果对照 4 / 5



| 效果与等级 | 原理 / CPU / GPU / 内存与难度 | 替代方案与验证 |
| --- | --- | --- |
| 粒子动效 / D | 按粒子更新位置和混合绘制。CPU 中高。GPU 覆盖叠加高。内存 局部缓冲可控。难度 高。 | 状态光点/单条扫光。压测逐步增粒子、掉帧和温升。 |
| 序列帧动画 / B | 有限 ROI + 2~3 帧环形解码缓冲。CPU 取决于编码/IO。GPU 低至中。内存 单帧 W×H×Bpp×驻留数。难度 中。 | 静态起止图、小面积位移。静态、逐帧、预解码三组 A/B。 |
| Lottie 动画 / C | JSON 路径/节点更新，LVGL/ThorVG 等光栅。CPU 随路径与遮罩增长。GPU 不能假定走 GPU。内存 JSON、渲染面、缓存。难度 中高。 | 关键姿态图集或简单参数动画。逐项关掉 mask/形变后测 p95。 |
| 实时波形 / B | 音频包络低频采样，画低列数矩形。CPU 低至中。GPU Fill/ROI，小。内存 单小面和采样历史。难度 中。 | 静态音符或 8 段电平。16 柱 15 Hz，与投屏并行看音画。 |
| 3D 车辆模型 / D | 模型、贴图、深度+光照。CPU U/XU CPU 备选代价高。GPU P 驱动和性能待验证。内存 顶点、纹理、深度、FBO。难度 高。 | 预渲染 3/4 视角。单车型 P 板用低面数实测与倒车抢占。 |

## 视觉效果对照 5 / 5



| 效果与等级 | 原理 / CPU / GPU / 内存与难度 | 替代方案与验证 |
| --- | --- | --- |
| 预渲染3D车辆模型 / A | 烘焙透视与材质，透明叠上车况热点。CPU 低。GPU 低至中。内存 车型 × 主题 × 视角，按需解码。难度 中。 | 二维俯视线稿。外接框、冷加载、切主题峰值。 |
| 页面切换动画 / B | 一次局部位移/淡入，复用 shell。CPU 小 ROI 低至中。GPU 贴图混合/缩放待验证。内存 尽量不缓存两张整屏。难度 中。 | 切换即刻呈现，按压反馈保留。快速多次点按与倒车插入。 |
| 大面积背景动画 / D | 全屏连续多层或视频更新。CPU 高。GPU 高，待真机验证。内存 大缓冲、解码与双帧。难度 高。 | 图层静止，仅动焦点。2 h 并发、温升与时序压力。 |

## 案例库与证据分类

收录 42 条案例与方案，其中 6 条同平台证据对象、2 条相近平台、34 条视觉与互联参考。37 条附本地参考图，其余保留原始资料入口。同平台含样机与工程资料，产品类别逐条注明。

### S01 · 上汽通用五菱 PDD-A1050D

1 同平台 · 2025 公开归档，文档未标完整发布日期 · 访问 2026-12-08

- **产品及车型**　车型待绑定；2025 公开归档
- **芯片证据**　SPHE8368-C，H06 §3 直接列料号；H20 功能手册
- **屏幕与分辨率**　10.25″ / 1920×960 为主机资料值，尺寸栏需复核
- **资料类型**　车厂主机文件
- **视觉、色彩、字体与图标**　手册中的功能页可追溯，色板和字号缺发布规格
- **信息架构与布局**　系统资料列 Radio、USB、蓝牙与连接；倒车独立
- **动效及交互**　CVBS + 轨迹线，原生与有线投屏分开
- **可借鉴点与 8368 实现**　以主机为板级查证样本，功能先用不透明 shell 落地
- **简化与验证**　原始界面图本地获取受限；不猜芯片 GPU

本地参考图待补。

[案例原始资料](https://device.report/m/7ac757a62d11261bf8164d2ac2a1ceab9b02780105694b451398fdef3f830144)

### S02 · Sunplus Display Audio + Cluster

1 同平台 · 2021-09-01 · 访问 2026-12-08

- **产品及车型**　2021 Q2 投资者会原厂样机
- **芯片证据**　8268K RTOS 仪表，8368-U Linux IVI，H12 p18
- **屏幕与分辨率**　样机面板参数未公开
- **资料类型**　原厂演示
- **视觉、色彩、字体与图标**　箱体实物搭配上下显示，主副屏信息权重分明
- **信息架构与布局**　仪表 + IVI，两块板独立通路
- **动效及交互**　材料是展示与框图，帧率及量产车不明
- **可借鉴点与 8368 实现**　副屏只交换状态；主屏分离视频/OSD 优先验证
- **简化与验证**　可选仪表依需求，不从实物图推断用户界面

- F001 · 原厂演示箱，仪表与 IVI 分开布置 · 原厂演示照片。[本地预览](09_Reference_Images/001_sunDemo-p18-9.jpg) · [原始资料](https://w3.sunplus.com/ir/Results-EarningsConference/Sunplus2Q21Results-EarningsConferenceReporEN.pdf#page=18)

[案例原始资料](https://w3.sunplus.com/ir/Results-EarningsConference/Sunplus2Q21Results-EarningsConferenceReporEN.pdf)

### S03 · Sunplus SPHE8368-U 展会说明

1 同平台 · 2022-03-22 · 访问 2026-12-08

- **产品及车型**　2022 IVI 应用示例
- **芯片证据**　SPHE8368-U 明确绑定 H05；图片是应用示意
- **屏幕与分辨率**　文档初版上限 1366×768；示图面板未知
- **资料类型**　厂商应用示意
- **视觉、色彩、字体与图标**　深色底和彩标分组，图标与文字同时指认音源
- **信息架构与布局**　按音源平铺；手机互联是单独入口
- **动效及交互**　示图可见手机与车屏分工，动态轨迹未公开
- **可借鉴点与 8368 实现**　可用 2D 图集与大触区建立统一源切换
- **简化与验证**　示图不能为量产界面或帧时背书

- F002 · 原生音源图与手机投屏应用示意 · 原厂方案示图。[本地预览](09_Reference_Images/002_uSpec-p2-2.jpg) · [原始资料](https://storage.googleapis.com/www.taiwantradeshow.com.tw/product/202203/T-01752086.pdf#page=2)

[案例原始资料](https://storage.googleapis.com/www.taiwantradeshow.com.tw/product/202203/T-01752086.pdf)

### S04 · Sunplus SPHE8368-P Display Audio

1 同平台 · 2021-12-01 · 访问 2026-12-08

- **产品及车型**　2021 初版；方案资料展出
- **芯片证据**　SPHE8368-P，H04/H10，图像为应用示意
- **屏幕与分辨率**　初版双 1080p；图中面板不明
- **资料类型**　厂商方案
- **视觉、色彩、字体与图标**　并排仪表与中控，图示以蓝色功能标识串联
- **信息架构与布局**　ADAS、媒体、互联分域
- **动效及交互**　多路视频与双显示路径，切换未公开
- **可借鉴点与 8368 实现**　可将多摄像、投屏与 2D UI 作为独立验收线路
- **简化与验证**　不以示意车推断 3D 模型可量产；高成本效果先禁用

- F003 · 多屏及手机连接应用图 · 原厂方案示图。[本地预览](09_Reference_Images/003_pSpec-p2-1.jpg) · [原始资料](https://storage.googleapis.com/www.taiwantradeshow.com.tw/product/202204/T-11838027.pdf#page=2)

[案例原始资料](https://storage.googleapis.com/www.taiwantradeshow.com.tw/product/202204/T-11838027.pdf)

### S05 · 大联大友尚 IVI + Cluster

1 同平台 · 2023-08-15 · 访问 2026-12-08

- **产品及车型**　2023 发布；分销商方案
- **芯片证据**　SPHE8368-U IVI、SPHE8268K Cluster，H09
- **屏幕与分辨率**　方案配置待确认；图像链路不推导分辨率
- **资料类型**　供应商方案
- **视觉、色彩、字体与图标**　公开文章配方块图，UI 色板与图标无可验证实机版本
- **信息架构与布局**　IVI、Cluster 可独立或组合
- **动效及交互**　CarPlay 导航可导向第二显示，取决于项目接入
- **可借鉴点与 8368 实现**　用分屏职责定义音频、地图卡片、告警优先级
- **简化与验证**　寻找同 BSP 视频并要求同步验证

本地参考图待补。

[案例原始资料](https://cloud.tencent.com/developer/news/1158822)

### S06 · SPHE8368-U 座舱投屏核心板

1 同平台 · 2025 年第 2 期 · 访问 2026-12-08

- **产品及车型**　2025 工程论文；量产车型待确认
- **芯片证据**　H13 明列 Cortex-A7/Linux 及 Wi‑Fi/BT 组合
- **屏幕与分辨率**　屏链路见论文，产品尺寸未确认
- **资料类型**　技术原型
- **视觉、色彩、字体与图标**　公开资料重点在无线硬件与屏驱动，未识别 UI 字体/皮肤
- **信息架构与布局**　手机源、核心板、座舱负责渲显
- **动效及交互**　资料支持协议链路研究；终端交互要求实测
- **可借鉴点与 8368 实现**　原生 Host 提示用固定面，播放器与投屏共享仲裁
- **简化与验证**　无线覆盖/温度压力下测音视频同步与断连回退

本地参考图待补。

[案例原始资料](https://www.eet-china.com/mp/a396131.html)

### N01 · CarPlay MP5 Player 8268K 方案手册

2 相近平台 · PDF 元数据 2021 年附近，原文无日期 · 访问 2026-12-08

- **产品及车型**　说明书约 2021；具体品牌/车型不明
- **芯片证据**　文档文件标题含 8268K，H11 说明芯片产品定位；硬件未拆验
- **屏幕与分辨率**　固件页出现 UI-CTP1024×600；实物面板待核
- **资料类型**　近邻低资源方案
- **视觉、色彩、字体与图标**　深蓝底与简洁 EQ 柱，数字频率突出
- **信息架构与布局**　固定底部栏；媒体、电话、EQ、系统分路径
- **动效及交互**　±/预设按钮有明确入口，截图无法确认帧时
- **可借鉴点与 8368 实现**　复用音源播放器、分层页脚和输入热区
- **简化与验证**　去掉全屏蓝网格重复资源，改狭窄装饰条

- F004 · 封面与元数据并列，一组通用媒体控制 · 后装方案手册图。[本地预览](09_Reference_Images/004_generic8268-p4-1.jpg) · [原始资料](https://m.media-amazon.com/images/I/A1vflPyZ1gL.pdf#page=4)
- F005 · FM 大号数字＋分组预设 · 后装方案手册图。[本地预览](09_Reference_Images/005_generic8268-p4-2.jpg) · [原始资料](https://m.media-amazon.com/images/I/A1vflPyZ1gL.pdf#page=4)
- F006 · 有限频段与固定滑区 · 后装方案手册图。[本地预览](09_Reference_Images/006_generic8268-p4-5.jpg) · [原始资料](https://m.media-amazon.com/images/I/A1vflPyZ1gL.pdf#page=4)
- F007 · 拨号键及通话主动作相分离 · 后装方案手册图。[本地预览](09_Reference_Images/007_generic8268-p5-0.jpg) · [原始资料](https://m.media-amazon.com/images/I/A1vflPyZ1gL.pdf#page=5)

[案例原始资料](https://m.media-amazon.com/images/I/A1vflPyZ1gL.pdf)

### N02 · Volkswagen Group MIB II Standard

2 相近平台 · 2016-02 · 访问 2026-12-08

- **产品及车型**　约 2015–2016；Delphi/TechniSat 变体
- **芯片证据**　TI H16/H17 确认 Jacinto 族，不能映射全部车型 SKU
- **屏幕与分辨率**　分车型与等级，未将某一面板套全系
- **资料类型**　已量产平台
- **视觉、色彩、字体与图标**　TI 文章聚焦同级跨品牌架构与显示主题弹性
- **信息架构与布局**　可分档的同类任务，互联受具体版本影响
- **动效及交互**　副旋钮与屏幕互补随变体而异
- **可借鉴点与 8368 实现**　复用 UI 底层和多面板设计系统；内容模板可跨等级共用
- **简化与验证**　逐机型附内存和显示配置；避免直接用 8368 估对等性能

- F008 · MIB II 单元拆解视频封面，平台归属来自 TI · 拆机视频封面。[本地预览](09_Reference_Images/008_vwTear.jpg) · [原始资料](https://www.youtube.com/watch?v=-abo_JpF_30)

[案例原始资料](https://www.ti.com.cn/cn/lit/ta/ssztbm2/ssztbm2.pdf)

### V01 · Dasaita C-Play AV Receiver

3 视觉参考 · 截图 2022；发布日未标 · 访问 2026-12-08

- **产品及车型**　后装，多屏选项；截图约 2022
- **芯片证据**　H14 型号行写 8368-U，CPU/RAM 与 H02 矛盾；归类证据冲突
- **屏幕与分辨率**　手册列 6.2–10″ / 1024×600 或 1280×720，SKU 待确认
- **资料类型**　后装产品手册
- **视觉、色彩、字体与图标**　黑/蓝底，亮色功能图，频率与时间大字
- **信息架构与布局**　首页按音源分页；设置分设备与系统
- **动效及交互**　内置 EQ、电话本、USB、不同投屏入口；动效未证
- **可借鉴点与 8368 实现**　简化为不透明黑底+文字图标映射，保留 FM 数字层级
- **简化与验证**　高密度小图标、渐变纹理、电话本隐私需重做

- F009 · 大时钟与高频应用入口；小分页点需增强可达性 · Dasaita 手册图。[本地预览](09_Reference_Images/009_genericU-p7-2.jpg) · [原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf#page=7)
- F010 · 大频率与 preset 网格；选中用文字与焦点并表 · Dasaita 手册图。[本地预览](09_Reference_Images/010_genericU-p8-3.jpg) · [原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf#page=8)
- F011 · 联系人列表；设计同步态与隐私权限 · Dasaita 手册图。[本地预览](09_Reference_Images/011_genericU-p9-1.jpg) · [原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf#page=9)
- F012 · 拨号键；行驶门控 · Dasaita 手册图。[本地预览](09_Reference_Images/012_genericU-p9-2.jpg) · [原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf#page=9)
- F013 · 蓝牙媒体占位和消费控制 · Dasaita 手册图。[本地预览](09_Reference_Images/013_genericU-p10-2.jpg) · [原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf#page=10)
- F014 · 音量调节浮层，仅更新轨道 · Dasaita 手册图。[本地预览](09_Reference_Images/014_genericU-p10-4.jpg) · [原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf#page=10)
- F015 · USB 封面+列表+控制同屏 · Dasaita 手册图。[本地预览](09_Reference_Images/015_genericU-p11-0.jpg) · [原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf#page=11)
- F016 · EQ 的多频段滑动，行驶先提供预设 · Dasaita 手册图。[本地预览](09_Reference_Images/016_genericU-p13-2.jpg) · [原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf#page=13)
- F017 · 系统/设备分组，稳定顺序 · Dasaita 手册图。[本地预览](09_Reference_Images/017_genericU-p14-2.jpg) · [原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf#page=14)
- F018 · 原生手机管理：连接类型分开 · Dasaita 手册图。[本地预览](09_Reference_Images/018_genericU-p15-1.jpg) · [原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf#page=15)
- F019 · 主题预览，进入后再解码 · Dasaita 手册图。[本地预览](09_Reference_Images/019_genericU-p16-0.jpg) · [原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf#page=16)

[案例原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf)

### V02 · Kenwood DMX5020S

3 视觉参考 · 页面未标日期 · 访问 2026-12-08

- **产品及车型**　后装；亚太型，上市时间以区域为准
- **芯片证据**　芯片未公开，Kenwood 产品规格页
- **屏幕与分辨率**　6.8″ WVGA / 800×480
- **资料类型**　后装产品
- **视觉、色彩、字体与图标**　深色黑底、车形相对醒目，导航采用手机配色
- **信息架构与布局**　主页信息卡，音效按车种及扬声器位点设置
- **动效及交互**　倒车配摄像/标线；投屏由手机与主机联动
- **可借鉴点与 8368 实现**　多媒体时保留倒车抢占，选用预渲染座位图
- **简化与验证**　地图和手机 Launcher 单独归档；声音调节可用原生网格

- F020 · 主机正面与首页层级 · 厂商产品图。[本地预览](09_Reference_Images/020_kenwood-i59.jpg) · [原始资料](https://www2.jvckenwood.com/sg/car/visual_navigation/dmx5020s/)
- F021 · 车形焦点配可读的设置列表 · 厂商产品图。[本地预览](09_Reference_Images/021_kenwood-i76.jpg) · [原始资料](https://www2.jvckenwood.com/sg/car/visual_navigation/dmx5020s/)
- F022 · 倒车覆盖线，保留有效视区 · 厂商产品图。[本地预览](09_Reference_Images/022_kenwood-i81.jpg) · [原始资料](https://www2.jvckenwood.com/sg/car/visual_navigation/dmx5020s/)

[案例原始资料](https://www2.jvckenwood.com/sg/car/visual_navigation/dmx5020s/)

### V03 · Sony XAV-AX6000

3 视觉参考 · 在线指南未标日 · 访问 2026-12-08

- **产品及车型**　2022 代后装
- **芯片证据**　未公开，Sony Help Guide
- **屏幕与分辨率**　6.95″ / 800×480
- **资料类型**　后装手册
- **视觉、色彩、字体与图标**　高对比深色底、多彩应用图标与简短标签
- **信息架构与布局**　Home 1/2、音源播放和设置
- **动效及交互**　Home 拆两层，最常用音源可固定
- **可借鉴点与 8368 实现**　只需要不透明面与栅格化图标
- **简化与验证**　不复制品牌图形；将低频项折入第二屏

- F023 · 厂商布局图，主快捷和音源域 · 厂商手册界面图。[本地预览](09_Reference_Images/023_sony6-i4.jpg) · [原始资料](https://helpguide.sony.net/ev/xav-ax60/v1/en/contents/TP1000669362.html)
- F024 · 厂商次屏管理低频入口 · 厂商手册界面图。[本地预览](09_Reference_Images/024_sony6-i5.jpg) · [原始资料](https://helpguide.sony.net/ev/xav-ax60/v1/en/contents/TP1000669362.html)
- F025 · 播放页功能区线框 · 厂商手册界面图。[本地预览](09_Reference_Images/025_sony6-i3.jpg) · [原始资料](https://helpguide.sony.net/ev/xav-ax60/v1/en/contents/TP1000669362.html)

[案例原始资料](https://helpguide.sony.net/ev/xav-ax60/v1/en/contents/TP1000669362.html)

### V04 · Sony XAV-AX8000

3 视觉参考 · 在线指南未标日 · 访问 2026-12-08

- **产品及车型**　2019–2020 代浮装屏
- **芯片证据**　未公开，Sony Help Guide
- **屏幕与分辨率**　8.95″ / 800×480
- **资料类型**　后装手册
- **视觉、色彩、字体与图标**　深色播放界面，简明媒体控制符号
- **信息架构与布局**　播放 / Home / 选项三层
- **动效及交互**　硬件实体键与屏幕分工，音源跳转轻量
- **可借鉴点与 8368 实现**　按面板物理尺寸重校触控和真实字高
- **简化与验证**　图示与 AX7000 图形近似，资产按实际同源去重

- F026 · 官方功能区图 · 厂商手册界面图。[本地预览](09_Reference_Images/026_sony8-i4.jpg) · [原始资料](https://helpguide.sony.net/ev/xav-ax80/v1/en/contents/TP0002432842.html)
- F027 · 说明书电台布局，频段和预设独立 · 厂商手册界面图。[本地预览](09_Reference_Images/027_sony8pdf-p23-1.jpg) · [原始资料](https://helpguide.sony.net/ev/xav-ax80/v1/en/print.pdf#page=23)

[案例原始资料](https://helpguide.sony.net/ev/xav-ax80/v1/en/contents/TP0002432842.html)

### V05 · Toyota Audio Multimedia

3 视觉参考 · 2022 版权 / MY2023 · 访问 2026-12-08

- **产品及车型**　2023 Corolla Hatchback 美规
- **芯片证据**　硬件待确认，Toyota 原厂多媒体手册
- **屏幕与分辨率**　8″ 车型资料；分辨率未核
- **资料类型**　原厂界面
- **视觉、色彩、字体与图标**　浅色面，图标 rail 与黑色选择可提高聚焦
- **信息架构与布局**　固定左导航轨，主内容按地图、电话、媒体切换
- **动效及交互**　目的地/联系人等在原生区域；键盘应按行驶限制
- **可借鉴点与 8368 实现**　7+5 地图/指令区域，列表虚拟化；轨道复用
- **简化与验证**　原生地图负载高，基础配置可用手机互联和原生指令卡

- F028 · 地图右，目的地与行动左 · 厂商手册界面图。[本地预览](09_Reference_Images/028_toyotaAudio-p146-0.jpg) · [原始资料](https://assets.sia.toyota.com/publications/en/omnav-s/OM12Q44U/pdf/OM12Q44U.pdf#page=146)
- F029 · 联系人主从双栏 · 厂商手册界面图。[本地预览](09_Reference_Images/029_toyotaAudio-p25-3.jpg) · [原始资料](https://assets.sia.toyota.com/publications/en/omnav-s/OM12Q44U/pdf/OM12Q44U.pdf#page=25)
- F030 · 设置保留左栏当前分组 · 厂商手册界面图。[本地预览](09_Reference_Images/030_toyotaAudio-p25-6.jpg) · [原始资料](https://assets.sia.toyota.com/publications/en/omnav-s/OM12Q44U/pdf/OM12Q44U.pdf#page=25)
- F031 · 全宽键盘，行驶需禁用 · 厂商手册界面图。[本地预览](09_Reference_Images/031_toyotaAudio-p26-0.jpg) · [原始资料](https://assets.sia.toyota.com/publications/en/omnav-s/OM12Q44U/pdf/OM12Q44U.pdf#page=26)
- F032 · 同系 MY2024 播放手册，列表与播放卡分开 · 厂商手册界面图。[本地预览](09_Reference_Images/032_toyota22-p181-7.jpg) · [原始资料](https://assets.sia.toyota.com/publications/en/omnav-s/OM12S23U/pdf/OM12S23U.pdf#page=181)
- F033 · 原生 FM 预设与曲目信息同屏 · 厂商手册界面图。[本地预览](09_Reference_Images/033_toyotaAudio-p24-0.jpg) · [原始资料](https://assets.sia.toyota.com/publications/en/omnav-s/OM12Q44U/pdf/OM12Q44U.pdf#page=24)

[案例原始资料](https://assets.sia.toyota.com/publications/en/omnav-s/OM12Q44U/pdf/OM12Q44U.pdf)

### V06 · Lexus Interface

3 视觉参考 · 2021-10-07（MY2022） · 访问 2026-12-08

- **产品及车型**　2022 Lexus NX，美规
- **芯片证据**　原厂车型发布稿，SoC 未披露
- **屏幕与分辨率**　9.8″ / 14″，分辨率未核
- **资料类型**　原厂发布照片
- **视觉、色彩、字体与图标**　大面积低干扰浅/暗底；窄左轨与实体旋钮
- **信息架构与布局**　原生导航、媒体、电话、设置分域，空调下部
- **动效及交互**　发布材料支持独立常用控制，动效性能待查
- **可借鉴点与 8368 实现**　小图区级品牌质感与字体层次；实体旋钮协同
- **简化与验证**　避免全屏地图与高分屏等比例复制

- F034 · 中控浅色，实体旋钮仍用于高频操作 · Lexus 新闻稿照片。[本地预览](09_Reference_Images/034_lexusNews-i32.jpg) · [原始资料](https://pressroom.lexus.com/the-all-new-2022-lexus-nx-designed-engineered-with-the-future-of-luxury-in-mind/)
- F035 · 展示导航主区域与边缘区分 · Lexus 新闻稿照片。[本地预览](09_Reference_Images/035_lexusNews-i40.jpg) · [原始资料](https://pressroom.lexus.com/the-all-new-2022-lexus-nx-designed-engineered-with-the-future-of-luxury-in-mind/)
- F036 · 导航页左轨与车控常驻 · Lexus 新闻稿照片。[本地预览](09_Reference_Images/036_lexus-i14.jpg) · [原始资料](https://pressroom.lexus.com/the-all-new-lexus-interface-multimedia-system-is-here-and-it-is-a-game-changer/)
- F037 · 媒体内容与空调分层 · Lexus 新闻稿照片。[本地预览](09_Reference_Images/037_lexus-i16.jpg) · [原始资料](https://pressroom.lexus.com/the-all-new-lexus-interface-multimedia-system-is-here-and-it-is-a-game-changer/)

[案例原始资料](https://pressroom.lexus.com/the-all-new-2022-lexus-nx-designed-engineered-with-the-future-of-luxury-in-mind/)

### V07 · Honda Display Audio

3 视觉参考 · MY2024，在线页未标日 · 访问 2026-12-08

- **产品及车型**　2024 CR-V，美规 9″ 型
- **芯片证据**　原厂手册列 7″/9″不同系统，芯片待确认
- **屏幕与分辨率**　本组为 9″ 选配，面板像素未核
- **资料类型**　原厂手册
- **视觉、色彩、字体与图标**　黑底小方块，图标与名称成组
- **信息架构与布局**　底栏常驻；Home 与 All Apps 分开放
- **动效及交互**　允许移动与增删快捷图标，状态区可展开
- **可借鉴点与 8368 实现**　修改入口保留驻车，常态仅一屏高频功能
- **简化与验证**　重排图标采用 snap；图标状态按量产视觉重绘

- F038 · 车内位置和首页按钮 · 厂商手册界面图。[本地预览](09_Reference_Images/038_honda-i3.jpg) · [原始资料](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3A02424IOM/enu/details/131240047-378565.html)
- F039 · 横向分页解释，手势做补充 · 厂商手册界面图。[本地预览](09_Reference_Images/039_honda-i8.jpg) · [原始资料](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3A02424IOM/enu/details/131240047-378565.html)
- F040 · All Apps 列表，源位次可配置 · 厂商手册界面图。[本地预览](09_Reference_Images/040_honda-i9.jpg) · [原始资料](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3A02424IOM/enu/details/131240047-378565.html)
- F041 · 状态提示区与底栏边界 · 厂商手册界面图。[本地预览](09_Reference_Images/041_honda-i14.jpg) · [原始资料](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3A02424IOM/enu/details/131240047-378565.html)
- F042 · 车辆功能设置示意 · 厂商手册界面图。[本地预览](09_Reference_Images/042_hondaSettings-i4.jpg) · [原始资料](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3A02424IOM/enu/details/131240047-382903.html)

[案例原始资料](https://techinfo.honda.com/rjanisis/pubs/OM/AH/A3A02424IOM/enu/details/131240047-378565.html)

### V08 · Mazda Connect 第二代

3 视觉参考 · 2020 手册 · 访问 2026-12-08

- **产品及车型**　2020 Mazda3/CX-30 代，美规共同手册
- **芯片证据**　SoC 未核，按具体 CMU 核验
- **屏幕与分辨率**　Mazda3 8.8″ 代；像素未核
- **资料类型**　原厂手册
- **视觉、色彩、字体与图标**　暗背景、柔和斜线、重点用高亮条
- **信息架构与布局**　五大域纵向菜单，USB 音源与库的二层入口
- **动效及交互**　旋钮焦点清楚，USB 权限与音乐组织分开
- **可借鉴点与 8368 实现**　不透明背景+焦点条，旋钮可用同一 focus state
- **简化与验证**　弱化随背景变化的文字对比；不移植过深菜单

- F043 · 五个一级域，以高亮定位 · 厂商手册界面图。[本地预览](09_Reference_Images/043_mazdaUSB-i5.jpg) · [原始资料](https://www.mazdausa.com/static/manuals/2020/mazdaconnect/contents/34020900.html)
- F044 · 音源列表可独立虚拟化 · 厂商手册界面图。[本地预览](09_Reference_Images/044_mazdaUSB-i6.jpg) · [原始资料](https://www.mazdausa.com/static/manuals/2020/mazdaconnect/contents/34020900.html)
- F045 · 封面缺失时维持稳定占位 · 厂商手册界面图。[本地预览](09_Reference_Images/045_mazdaUSB-i8.jpg) · [原始资料](https://www.mazdausa.com/static/manuals/2020/mazdaconnect/contents/34020900.html)
- F046 · 按播放列表/艺人/专辑分类 · 厂商手册界面图。[本地预览](09_Reference_Images/046_mazdaUSB-i12.jpg) · [原始资料](https://www.mazdausa.com/static/manuals/2020/mazdaconnect/contents/34020900.html)
- F047 · 原生投屏授权提示 · 厂商手册界面图。[本地预览](09_Reference_Images/047_mazdaCP-i5.jpg) · [原始资料](https://www.mazdausa.com/static/manuals/2020/mazdaconnect/contents/39010100.html)

[案例原始资料](https://www.mazdausa.com/static/manuals/2020/mazdaconnect/contents/34020900.html)

### V09 · Hyundai Standard Gen5W

3 视觉参考 · 在线页未标日 · 访问 2026-12-08

- **产品及车型**　澳洲手册，多车型变体
- **芯片证据**　芯片待确认；对应软件族来自原厂手册
- **屏幕与分辨率**　同代多面板，像素待核
- **资料类型**　原厂手册
- **视觉、色彩、字体与图标**　深色科技版与白色减反版，图标颜色随主题变化
- **信息架构与布局**　Home 与 Apps 分层，状态条固定，支持侧栏
- **动效及交互**　有图标重排、分屏、启动确认；实际帧时未公开
- **可借鉴点与 8368 实现**　沿用主题 Token 和固定图标槽位，换色同时保持几何布局
- **简化与验证**　大面积地图氛围换静态底纹；主导航投屏隔离

- F048 · 开机驾驶提示和确认 · 厂商手册界面图。[本地预览](09_Reference_Images/048_hyu5-i0.jpg) · [原始资料](https://ownersmanual.hyundai.com/ivi/STD_GEN5W/AVNT/AUS/English/basicoperation.html)
- F049 · 暗色首页时钟和空间分区 · 厂商手册界面图。[本地预览](09_Reference_Images/049_hyu5-i2.jpg) · [原始资料](https://ownersmanual.hyundai.com/ivi/STD_GEN5W/AVNT/AUS/English/basicoperation.html)
- F050 · 应用图标护栏与状态栏 · 厂商手册界面图。[本地预览](09_Reference_Images/050_hyu5-i5.jpg) · [原始资料](https://ownersmanual.hyundai.com/ivi/STD_GEN5W/AVNT/AUS/English/basicoperation.html)
- F051 · 浅色页相同焦点，地图仅参考 · 厂商手册界面图。[本地预览](09_Reference_Images/051_hyu5-i17.jpg) · [原始资料](https://ownersmanual.hyundai.com/ivi/STD_GEN5W/AVNT/AUS/English/basicoperation.html)
- F052 · 浅色应用页网格位置复用 · 厂商手册界面图。[本地预览](09_Reference_Images/052_hyu5-i21.jpg) · [原始资料](https://ownersmanual.hyundai.com/ivi/STD_GEN5W/AVNT/AUS/English/basicoperation.html)
- F053 · 空白状态提供原因、时间侧卡 · 厂商手册界面图。[本地预览](09_Reference_Images/053_hyu5-i14.jpg) · [原始资料](https://ownersmanual.hyundai.com/ivi/STD_GEN5W/AVNT/AUS/English/basicoperation.html)

[案例原始资料](https://ownersmanual.hyundai.com/ivi/STD_GEN5W/AVNT/AUS/English/basicoperation.html)

### V10 · Hyundai ccNC

3 视觉参考 · 在线页未标日 · 访问 2026-12-08

- **产品及车型**　2024 Santa Fe 代；图为中东通用手册
- **芯片证据**　芯片待确认，车型关联视市场
- **屏幕与分辨率**　12.3″ 代；通用手册截图分辨率无法认定
- **资料类型**　原厂手册
- **视觉、色彩、字体与图标**　低饱和色块与大卡片，地图/音乐分块
- **信息架构与布局**　内容卡列与下方锚点
- **动效及交互**　快控由顶部手势拉出，可并列小组件
- **可借鉴点与 8368 实现**　用两个实体卡 + 底部固定栏；滑入仅小部分屏
- **简化与验证**　避免两张整屏同时透明滑动，快控保留可见入口

- F054 · 导航与音乐两块并设 · 厂商手册界面图。[本地预览](09_Reference_Images/054_hyuCCHome-i3.jpg) · [原始资料](https://ownersmanual.hyundai.com/ivi/ccNC/AVNT/MID/English/Systemoverview_home.html)
- F055 · 顶部下拉快控入口手势 · 厂商手册界面图。[本地预览](09_Reference_Images/055_hyuCCQuick-i3.jpg) · [原始资料](https://ownersmanual.hyundai.com/ivi/ccNC/AVNT/MID/English/Systemoverview_quickcontrol.html)

[案例原始资料](https://ownersmanual.hyundai.com/ivi/ccNC/AVNT/MID/English/Systemoverview_home.html)

### V11 · Hyundai ccNC Lite Display Audio

3 视觉参考 · 在线页未标日 · 访问 2026-12-08

- **产品及车型**　北美通用软件手册，车型年随供应
- **芯片证据**　手册功能证据，芯片未知
- **屏幕与分辨率**　车款配置待核
- **资料类型**　原厂手册
- **视觉、色彩、字体与图标**　卡片与图标背景扁平，媒体为最大块
- **信息架构与布局**　短任务横向聚合；系统入口后置
- **动效及交互**　同级横向切卡，快控触发容易找到
- **可借鉴点与 8368 实现**　本地控件按静态卡与大触面实现
- **简化与验证**　防止横拖误触，静态选中即可反馈

- F056 · 轻量版本的按任务排卡 · 厂商手册界面图。[本地预览](09_Reference_Images/056_hyuLiteHome-i10.jpg) · [原始资料](https://ownersmanual.hyundai.com/ivi/ccNC_Lite/AV/USA/English/Systemoverview_home.html)
- F057 · 手势可配传统显性入口 · 厂商手册界面图。[本地预览](09_Reference_Images/057_hyuLiteQuick-i10.jpg) · [原始资料](https://ownersmanual.hyundai.com/ivi/ccNC_Lite/AV/USA/English/Systemoverview_quickcontrol.html)

[案例原始资料](https://ownersmanual.hyundai.com/ivi/ccNC_Lite/AV/USA/English/Systemoverview_home.html)

### V12 · Kia Standard Gen5W

3 视觉参考 · 2022 车型；在线手册未标日 · 访问 2026-12-08

- **产品及车型**　EV6 2022 代；EU 通用手册含 EV 变体
- **芯片证据**　2022 EV6 官方配置及 Kia 手册；SoC 未核
- **屏幕与分辨率**　EV6 12.3″，手册面板配置待核
- **资料类型**　原厂手册
- **视觉、色彩、字体与图标**　紫色点缀与暗底，数字时间明显
- **信息架构与布局**　导航式主界面加全应用页
- **动效及交互**　应用重排列；版本含 EV 专属状态图
- **可借鉴点与 8368 实现**　固定色彩角色、预渲染车图和选中点
- **简化与验证**　夜间紫色小图标提对比；3D 氛围可去动态

- F058 · 首屏时钟和当前导航背景的分工 · 厂商手册界面图。[本地预览](09_Reference_Images/058_kia5-i4.jpg) · [原始资料](https://webmanual.kia.com/STD_GEN5W/AVNT/EU/English/basicoperation.html)
- F059 · EV 车形与状态标签的小区域叠加 · 厂商手册界面图。[本地预览](09_Reference_Images/059_kia5-i15.jpg) · [原始资料](https://webmanual.kia.com/STD_GEN5W/AVNT/EU/English/basicoperation.html)
- F060 · 带 EV 入口的 Launcher · 厂商手册界面图。[本地预览](09_Reference_Images/060_kia5-i16.jpg) · [原始资料](https://webmanual.kia.com/STD_GEN5W/AVNT/EU/English/basicoperation.html)

[案例原始资料](https://webmanual.kia.com/STD_GEN5W/AVNT/EU/English/basicoperation.html)

### V13 · Kia ccNC

3 视觉参考 · 2024 车型；在线手册未标日 · 访问 2026-12-08

- **产品及车型**　EV9 2024 代；韩语通用手册
- **芯片证据**　EV9 官方资料标 ccNC；通用样图不绑定具体 VIN
- **屏幕与分辨率**　EV9 12.3″ 中控，独立空调区；像素待核
- **资料类型**　原厂手册
- **视觉、色彩、字体与图标**　午夜色底、主任务并置、明确的尺寸层级
- **信息架构与布局**　地图、媒体、电话按卡片展示
- **动效及交互**　主卡滑动切换，兼顾主页和应用
- **可借鉴点与 8368 实现**　三卡中只更新活跃区域；不透明平面实现
- **简化与验证**　按屏宽减少卡数，缺车况信号就隐藏卡

- F061 · 地图、音乐和电话入口位置比较 · 厂商手册界面图。[本地预览](09_Reference_Images/061_kiaCC-i3.jpg) · [原始资料](https://webmanual.kia.com/ccNC/AVNT/KOR/Korean/Systemoverview_home.html)

[案例原始资料](https://webmanual.kia.com/ccNC/AVNT/KOR/Korean/Systemoverview_home.html)

### V14 · Ford SYNC 3

3 视觉参考 · 2024-08 托管 · 访问 2026-12-08

- **产品及车型**　2016+ 代；北美，F‑150 2020 有此配置
- **芯片证据**　Ford Visual Reference Guide，主芯片未采用第三方推定
- **屏幕与分辨率**　依车型，常见 8″；像素待核
- **资料类型**　原厂指南
- **视觉、色彩、字体与图标**　浅色栅格和彩色小图标，导航固定在底
- **信息架构与布局**　互联/系统配置与导航一层分区
- **动效及交互**　软键与实体旋钮共用，早期非触摸版本分案
- **可借鉴点与 8368 实现**　允许高信息密度时保持分区，而宽屏不必增入口
- **简化与验证**　32 px 常用图标配更大热区，缩减便捷设置长列表

- F062 · 底导航锚点明确，设置按对象归档 · Ford 原厂指南。[本地预览](09_Reference_Images/062_fordAll-p1-1.jpg) · [原始资料](https://api.mss.ford.com/dbi-kb/api/knowledge/v1/search/get-drupal-file/sites/default/files/2024-08/89acfd63-55b3-4cec-9fa8-10390525066e.pdf#page=1)

[案例原始资料](https://api.mss.ford.com/dbi-kb/api/knowledge/v1/search/get-drupal-file/sites/default/files/2024-08/89acfd63-55b3-4cec-9fa8-10390525066e.pdf)

### V15 · Ford SYNC 4

3 视觉参考 · 2024-08 托管 · 访问 2026-12-08

- **产品及车型**　2021 F‑150 代，图为通用指南
- **芯片证据**　Ford 原厂代次，SoC 待确认
- **屏幕与分辨率**　F‑150 常见 8″/12″；手册图未绑定面板
- **资料类型**　原厂指南
- **视觉、色彩、字体与图标**　浅色双栏、信息卡环境简明
- **信息架构与布局**　地图与当前媒体同时出现，底栏切域
- **动效及交互**　上下文保留；测试真实延迟须指定车款和软件
- **可借鉴点与 8368 实现**　将导航+歌曲信息保留，媒体界面重复区域复用
- **简化与验证**　复用窄边轨或下栏，不显示重动画导航

- F063 · 主地图加侧卡，底部任务切换 · Ford 原厂指南。[本地预览](09_Reference_Images/063_fordAll-p1-6.jpg) · [原始资料](https://api.mss.ford.com/dbi-kb/api/knowledge/v1/search/get-drupal-file/sites/default/files/2024-08/89acfd63-55b3-4cec-9fa8-10390525066e.pdf#page=1)

[案例原始资料](https://api.mss.ford.com/dbi-kb/api/knowledge/v1/search/get-drupal-file/sites/default/files/2024-08/89acfd63-55b3-4cec-9fa8-10390525066e.pdf)

### V16 · Ford SYNC with MyFord Touch

3 视觉参考 · 2024-08 托管 · 访问 2026-12-08

- **产品及车型**　2011–2015 代，图为通用样式
- **芯片证据**　Ford 原厂指南，SoC 未核
- **屏幕与分辨率**　部分车型 8″；像素待核
- **资料类型**　原厂指南
- **视觉、色彩、字体与图标**　黑底与四功能区，强调不同角落
- **信息架构与布局**　四象限把娱乐/温控/电话/导航分成并列域
- **动效及交互**　角区快速换任务，过于分散的监看路径需测
- **可借鉴点与 8368 实现**　四大类静态图标与分区很易复刻成本结构
- **简化与验证**　近驾员布局，避免四角内外嵌套小标

- F064 · 四角布局和长期可见的空调/音频区域 · Ford 原厂指南。[本地预览](09_Reference_Images/064_fordAll-p2-0.jpg) · [原始资料](https://api.mss.ford.com/dbi-kb/api/knowledge/v1/search/get-drupal-file/sites/default/files/2024-08/89acfd63-55b3-4cec-9fa8-10390525066e.pdf#page=2)

[案例原始资料](https://api.mss.ford.com/dbi-kb/api/knowledge/v1/search/get-drupal-file/sites/default/files/2024-08/89acfd63-55b3-4cec-9fa8-10390525066e.pdf)

### V17 · Ford Digital Experience

3 视觉参考 · 2024-08 托管 · 访问 2026-12-08

- **产品及车型**　2024 Lincoln Nautilus / Ford 同代软件；图示通用
- **芯片证据**　Ford 发布指南，非 8368
- **屏幕与分辨率**　车型间差异大；图中面板未确认
- **资料类型**　原厂指南
- **视觉、色彩、字体与图标**　地图为可视主体，侧边与底部常驻
- **信息架构与布局**　导航屏核心任务，左右空间精细分工
- **动效及交互**　地图操作与常驻功能并行
- **可借鉴点与 8368 实现**　将宽屏内容分段，64 px 入口可跨页面复用
- **简化与验证**　不迁移主动全屏地图运算；大场景用投屏/静态指示

- F065 · 宽屏以地图为主，底部控制稳定 · Ford 原厂指南。[本地预览](09_Reference_Images/065_fordAll-p1-5.jpg) · [原始资料](https://api.mss.ford.com/dbi-kb/api/knowledge/v1/search/get-drupal-file/sites/default/files/2024-08/89acfd63-55b3-4cec-9fa8-10390525066e.pdf#page=1)

[案例原始资料](https://api.mss.ford.com/dbi-kb/api/knowledge/v1/search/get-drupal-file/sites/default/files/2024-08/89acfd63-55b3-4cec-9fa8-10390525066e.pdf)

### V18 · BMW Operating System 7

3 视觉参考 · 2018 发布，MY2019 · 访问 2026-12-08

- **产品及车型**　2019 3 Series G20
- **芯片证据**　BMW PressClub；主芯片待确认
- **屏幕与分辨率**　版本 8.8″/10.25″，像素待核
- **资料类型**　原厂车型发布与手册链接
- **视觉、色彩、字体与图标**　暗色基底、统一车系字体，功能卡横向排布
- **信息架构与布局**　主页按当前导航、媒体、电话关联小组件
- **动效及交互**　触控和实体 iDrive 同时支持焦点，切换动效待查
- **可借鉴点与 8368 实现**　高品质来自字重、行距、有限卡片，单色卡即可
- **简化与验证**　取消多面实时小组件和复杂仪表联动

- F066 · 仪表与中央屏独立，物理控制保持可达 · 实车照片。[本地预览](09_Reference_Images/066_bmw7autocar-i7.jpg) · [原始资料](https://www.autocarindia.com/car-reviews/2019-bmw-3-series-review-test-drive-410769)

[案例原始资料](https://www.press.bmwgroup.com/usa/article/detail/T0285572EN_US/the-all-new-2019-bmw-3-series)

### V19 · BMW iDrive 8

3 视觉参考 · 2021-03 · 访问 2026-12-08

- **产品及车型**　2022 BMW iX，原厂说明 2021
- **芯片证据**　BMW 原厂发布 PDF；SoC 未确认
- **屏幕与分辨率**　14.9″ 中控、12.3″ 仪表；像素未核
- **资料类型**　原厂发布
- **视觉、色彩、字体与图标**　深色卡片/横向多任务设计，强调曲面仪表主题
- **信息架构与布局**　集中媒体/车控、自定义主页
- **动效及交互**　触控、物理选择器与语音并行；官方功能示例不作性能证据
- **可借鉴点与 8368 实现**　可复用焦点策略与简洁主页卡片
- **简化与验证**　取消复杂动态图形/大面积过场，保留交互语义

- F067 · 手册并列地图与媒体卡 · 手册插图，托管镜像。[本地预览](09_Reference_Images/067_bmwIx-p55-2.jpg) · [原始资料](https://www.sneeuwkettingen4u.nl/sitezilla/uploads/2022/11/BMW-iX-instructiehandleiding-EN.pdf#page=55)
- F068 · 实体旋钮与触屏焦点互补 · 手册插图，托管镜像。[本地预览](09_Reference_Images/068_bmwIx-p59-6.jpg) · [原始资料](https://www.sneeuwkettingen4u.nl/sitezilla/uploads/2022/11/BMW-iX-instructiehandleiding-EN.pdf#page=59)

[案例原始资料](https://www.press.bmwgroup.com/latin-america-caribbean/article/attachment/T0327572EN/474763)

### V20 · Mercedes-Benz MBUX 首代

3 视觉参考 · MY2020 在线手册 · 访问 2026-12-08

- **产品及车型**　2020 A-Class Sedan 手册
- **芯片证据**　原厂作业手册，芯片待确认
- **屏幕与分辨率**　两种常见尺寸 7″/10.25″，按配置核
- **资料类型**　原厂交互资料
- **视觉、色彩、字体与图标**　横向卡流与小快捷入口，深底高对比
- **信息架构与布局**　电话、媒体、导航平层主卡
- **动效及交互**　触摸与实体输入共存，收藏通过明确入口
- **可借鉴点与 8368 实现**　平面横向卡与单一焦点边框，可局部硬切
- **简化与验证**　不加载大尺寸动效或多页同时滚动

- F069 · 首代 MBUX 发布视频封面，量产界面另见用户手册 · 原厂演示视频封面。[本地预览](09_Reference_Images/069_benzVideo.jpg) · [原始资料](https://www.youtube.com/watch?v=Hy71N2OSGZA)

[案例原始资料](https://www.mbusa.com/en/owners/manuals/a-class-sedan-2020-03-v177-mbux/overview-and-operation/home-screen-overview)

### V21 · Mercedes-Benz MBUX W206

3 视觉参考 · 2022 年车型 · 访问 2026-12-08

- **产品及车型**　2022 C-Class Sedan
- **芯片证据**　MBUSA 原厂快速参考，芯片未确
- **屏幕与分辨率**　典型 11.9″ 中控，按配置
- **资料类型**　原厂快速参考
- **视觉、色彩、字体与图标**　纵向主屏，下部分布空调常用区
- **信息架构与布局**　地图/主页为顶层；底部温区保持常驻
- **动效及交互**　空调调整留在原页并即时反馈
- **可借鉴点与 8368 实现**　将固定控制条与内容页拆缓冲，横屏重排
- **简化与验证**　设备动画、纵向比例与地图成本不随同移植

- F070 · 实测封面与竖屏应用入口 · 媒体实测封面。[本地预览](09_Reference_Images/070_cClass-i0.jpg) · [原始资料](https://www.autocarindia.com/auto-features/2022-mercedes-benz-c-class-tech-review-424448)

[案例原始资料](https://media.mbusa.com/news/2022-mercedes-benz-c-class-sedan-quick-reference-guide)

### V22 · Volvo Sensus

3 视觉参考 · 19w46 车型资料，更新时间见原文 · 访问 2026-12-08

- **产品及车型**　2020 XC40 代；版本 19w46 支持页
- **芯片证据**　Volvo 官方用户资料，芯片未知
- **屏幕与分辨率**　9″ 代；像素待核
- **资料类型**　原厂功能文档
- **视觉、色彩、字体与图标**　纵向大块功能、文字层级稳定
- **信息架构与布局**　主页多任务 tile，媒体及车辆功能分域
- **动效及交互**　上下文卡片展开；日夜以背光与对比调整
- **可借鉴点与 8368 实现**　经典任务清单分层与卡展开逻辑，对横屏改成主从列
- **简化与验证**　驻车深层界面回到任务起点；避免只靠手势

本地参考图待补。

[案例原始资料](https://www.volvocars.com/en-qa/support/car/xc40/19w46/article/8d5ce21f8c14b3a6c0a8cc7221c68fd0/16c8c292c7e5c384c0a81f6f7f757087/273977bc7eb9830cc0a801515e57ce3a/)

### V23 · Volvo EX30 中控

3 视觉参考 · MY2024 / 23w36 · 访问 2026-12-08

- **产品及车型**　2024 EX30 / 23w36，英美手册
- **芯片证据**　官方确认 Google built-in；芯片待确认
- **屏幕与分辨率**　12.3″ 中央屏，像素待核
- **资料类型**　原厂功能文档
- **视觉、色彩、字体与图标**　白/暗双色与整齐图标，状态与任务分明
- **信息架构与布局**　上方车辆信息、内容区和常用底栏
- **动效及交互**　随情景显示动作但稳定锚点保留
- **可借鉴点与 8368 实现**　固定上栏与底部关键控件，压缩状态信息数量
- **简化与验证**　车辆警报/速度职责需车型明确，项目不照搬到中控

- F071 · 车辆状态与导航并存 · 实车照片。[本地预览](09_Reference_Images/071_volvoReview-i39.jpg) · [原始资料](https://www.chasingcars.com.au/reviews/small-suvs/volvo-ex30-2024-review-2/)
- F072 · 实车车况集中在屏上部 · 实车照片。[本地预览](09_Reference_Images/072_volvoReview-i46.jpg) · [原始资料](https://www.chasingcars.com.au/reviews/small-suvs/volvo-ex30-2024-review-2/)

[案例原始资料](https://www.volvocars.com/static/support-content/pdfs/us_en-US_ex30_2024_UM_dc52f4d925e2b9e0da2c4f1fee28f2c0.pdf)

### V24 · Tesla Model 3 中央触屏

3 视觉参考 · 在线手册持续更新 · 访问 2026-12-08

- **产品及车型**　2024 改款代，当前在线版本
- **芯片证据**　Tesla 在线手册，非 8368；区分车型、MCU 代次
- **屏幕与分辨率**　15.4″ 前屏常见；像素待确认
- **资料类型**　原厂手册＋媒体实图
- **视觉、色彩、字体与图标**　浅底/深底地图内容，高频控件留宽而简
- **信息架构与布局**　左车辆状态、右主内容、底栏与空调
- **动效及交互**　可自定义常用工具，夜间与亮度设置独立
- **可借鉴点与 8368 实现**　只迁移固定常用区、状态卡，车形用平面或预渲染
- **简化与验证**　交互时动效留作局部，速度/ADAS 不下放到无职责的中控

- F073 · 地图、车辆状态与底栏，澳洲右舵实车 · 实车照片。[本地预览](09_Reference_Images/073_teslaReview-i4.jpg) · [原始资料](https://www.racv.com.au/royalauto/car-reviews/tesla/tesla-model-3-rwd-2024-review.html)

[案例原始资料](https://www.tesla.com/ownersmanual/model3/en_gb/GUID-518C51C1-E9AC-4A68-AE12-07F4FF8C881E.html)

### V25 · BYD DiLink / ATTO 3

3 视觉参考 · 2024 车型，欧洲手册 2024-08 · 访问 2026-12-08

- **产品及车型**　2024 欧洲与澳洲版本
- **芯片证据**　BYD 手册及 DiLink；具体芯片随地区/车型，待确认
- **屏幕与分辨率**　12.8″，部分版本 15.6″；像素未核
- **资料类型**　原厂功能与产品资料
- **视觉、色彩、字体与图标**　平板式大图标和通用快捷入口
- **信息架构与布局**　旋转屏按内容重排；车辆/媒体/导航分域
- **动效及交互**　实体旋钮与屏控制组合，日夜跟整车控制
- **可借鉴点与 8368 实现**　把语义 Token 与布局适配分开，先横屏
- **简化与验证**　物理旋转和复杂 3D 独立成本评估，不作为 8368 基线

- F074 · DiLink 日夜官方示例，固件与车型按原文 · BYD DiLink 原厂示例。[本地预览](09_Reference_Images/074_bydCockpit-i15.jpg) · [原始资料](https://www.byd.com/au/support/dilink.html)
- F075 · DiLink 方向及车控分层，图示车型另核 · BYD DiLink 原厂示例。[本地预览](09_Reference_Images/075_bydCockpit-i16.jpg) · [原始资料](https://www.byd.com/au/support/dilink.html)

[案例原始资料](https://www.byd.com/material/byd-site/eu/support/service/manual/20250327/BYD%20ATTO3%20%282024%29%20Owner%27s%20Manual-Right-hand%20Drive-EN-240801.pdf)

### V26 · Geely EX5 Flyme Auto

3 视觉参考 · 2026 演示 · 访问 2026-12-08

- **产品及车型**　2025 澳洲上市；2026 更新与媒体演示
- **芯片证据**　车型报道与 Geely OTA 文件，芯片待确认
- **屏幕与分辨率**　15.4″ 车型资料，像素待核
- **资料类型**　媒体实机 / 官方 OTA
- **视觉、色彩、字体与图标**　大图区、底部快捷区，细描线和可见图标标签
- **信息架构与布局**　导航与车辆控制分区，媒体与空调快捷可达
- **动效及交互**　媒体 walk-through 展示实机；集成车控按功能门控
- **可借鉴点与 8368 实现**　低资源版保留底栏与实色快控，用列表替代复杂大图
- **简化与验证**　媒体实录按具体地区版本阅读，去掉 3D 或 OTA 动画

- F076 · 实车图标网格及标签 · 实车照片。[本地预览](09_Reference_Images/076_geelyReview-i37.jpg) · [原始资料](https://www.discoverauto.com.au/reviews/2026-geely-ex5-review/)
- F077 · 实车状态区与车形 · 实车照片。[本地预览](09_Reference_Images/077_geelyReview-i44.jpg) · [原始资料](https://www.discoverauto.com.au/reviews/2026-geely-ex5-review/)
- F078 · 实车快控 · 实车照片。[本地预览](09_Reference_Images/078_geelyReview-i46.jpg) · [原始资料](https://www.discoverauto.com.au/reviews/2026-geely-ex5-review/)
- F079 · 静态壁纸在空白区形成色块层级 · 实车照片。[本地预览](09_Reference_Images/079_geelyReview-i48.jpg) · [原始资料](https://www.discoverauto.com.au/reviews/2026-geely-ex5-review/)

[案例原始资料](https://www.youtube.com/watch?v=8FRsAgJxRT4)

### V27 · Haval Jolion HEV

3 视觉参考 · 印尼车型约 2024，手册未标日 · 访问 2026-12-08

- **产品及车型**　印尼版 Jolion HEV，2024 代
- **芯片证据**　GWM 印尼原厂手册，芯片未公开
- **屏幕与分辨率**　12.3″ 常见配置，像素待核
- **资料类型**　原厂手册
- **视觉、色彩、字体与图标**　暗色边轨、平面文本、车形重点
- **信息架构与布局**　固定左栏 + 系统/车控/媒体，AVM 单列
- **动效及交互**　入口切换、夜间模式、驻车视图与分割画面
- **可借鉴点与 8368 实现**　复制分组关系，单路倒车与 AVM 模型叠图按项目支持
- **简化与验证**　以双路合成与同步为门槛，原文黑白图不用于颜色定值

- F080 · 固定应用序，标签和可达性测试 · 厂商手册界面图。[本地预览](09_Reference_Images/080_jolion-p206-7.jpg) · [原始资料](https://dev.gwmauto.co.id/media/fzwnbg1b/owners-manual-haval-jolion-hev.pdf#page=206)
- F081 · 温度与系统状态固定位置 · 厂商手册界面图。[本地预览](09_Reference_Images/081_jolion-p70-9.jpg) · [原始资料](https://dev.gwmauto.co.id/media/fzwnbg1b/owners-manual-haval-jolion-hev.pdf#page=70)
- F082 · 环视俯视加相机输出 · 厂商手册界面图。[本地预览](09_Reference_Images/082_jolion-p123-5.jpg) · [原始资料](https://dev.gwmauto.co.id/media/fzwnbg1b/owners-manual-haval-jolion-hev.pdf#page=123)
- F083 · 音效模式以列表组织 · 厂商手册界面图。[本地预览](09_Reference_Images/083_jolion-p209-5.jpg) · [原始资料](https://dev.gwmauto.co.id/media/fzwnbg1b/owners-manual-haval-jolion-hev.pdf#page=209)
- F084 · 亮度、日夜和主题归于显示设置 · 厂商手册界面图。[本地预览](09_Reference_Images/084_jolion-p210-4.jpg) · [原始资料](https://dev.gwmauto.co.id/media/fzwnbg1b/owners-manual-haval-jolion-hev.pdf#page=210)
- F085 · 车辆配置车图与实控保持分层 · 厂商手册界面图。[本地预览](09_Reference_Images/085_jolion-p211-10.jpg) · [原始资料](https://dev.gwmauto.co.id/media/fzwnbg1b/owners-manual-haval-jolion-hev.pdf#page=211)

[案例原始资料](https://dev.gwmauto.co.id/media/fzwnbg1b/owners-manual-haval-jolion-hev.pdf)

### V28 · Haval H6

3 视觉参考 · 手册发布日期未标 · 访问 2026-12-08

- **产品及车型**　泰国版 H6；2021 代
- **芯片证据**　GWM 原厂手册，芯片待确认
- **屏幕与分辨率**　不同配置 10.25″/12.3″，所见版本待校
- **资料类型**　原厂手册
- **视觉、色彩、字体与图标**　中控快捷入口与图标分组；具体颜色随变体
- **信息架构与布局**　首页、车辆及媒体横向分组
- **动效及交互**　快速控制与应用列表同源，实际进入时间未测
- **可借鉴点与 8368 实现**　只保留常用触点，内容区无透明叠加
- **简化与验证**　泰版图不映射其他市场配置，后续取实车图

本地参考图待补。

[案例原始资料](https://www.gwm.co.th/content/dam/gwm/pages/th/en/privacy-policy/7-haval-h6.pdf)

### V29 · Chery Tiggo 7 Pro

3 视觉参考 · 2024 媒体实测 · 访问 2026-12-08

- **产品及车型**　2024 澳版及同代出口配置
- **芯片证据**　Chery 产品信息、实车媒体；型号随 trim
- **屏幕与分辨率**　澳版 12.3″ 级双联；其他市场不同，像素未核
- **资料类型**　媒体实机 / 产品资料
- **视觉、色彩、字体与图标**　仪表与中控横向连贯，卡片区较克制
- **信息架构与布局**　车辆、媒体、联机入口可独立
- **动效及交互**　实车操作视频含气候调整；画面随市场版本不同
- **可借鉴点与 8368 实现**　借同高文字和连续底栏。原生区域不占投屏视口
- **简化与验证**　关闭滤镜与遮罩；手套、阳光及高频温控专项复核

- F086 · 澳版实车原生应用布局 · 实车照片。[本地预览](09_Reference_Images/086_cheryReview-i29.jpg) · [原始资料](https://babydrive.com.au/reviews/suvs/2024-chery-tiggo-7-pro-review/)
- F087 · 实车车控页，车形可用预制资源 · 实车照片。[本地预览](09_Reference_Images/087_cheryReview-i31.jpg) · [原始资料](https://babydrive.com.au/reviews/suvs/2024-chery-tiggo-7-pro-review/)
- F088 · 实车音效配置 · 实车照片。[本地预览](09_Reference_Images/088_cheryReview-i32.jpg) · [原始资料](https://babydrive.com.au/reviews/suvs/2024-chery-tiggo-7-pro-review/)
- F089 · 实车倒车分割画面 · 实车照片。[本地预览](09_Reference_Images/089_cheryReview-i50.jpg) · [原始资料](https://babydrive.com.au/reviews/suvs/2024-chery-tiggo-7-pro-review/)

[案例原始资料](https://babydrive.com.au/reviews/suvs/2024-chery-tiggo-7-pro-review/)

### V30 · GAC Trumpchi 影酷 A9E

3 视觉参考 · 2022-12-23 文件日期 · 访问 2026-12-08

- **产品及车型**　2022 HEV 中文版
- **芯片证据**　广汽乘用车手册，主控待确认
- **屏幕与分辨率**　车型具多屏配置，样图分辨率待确认
- **资料类型**　原厂手册
- **视觉、色彩、字体与图标**　文档以灰度标功能，控制屏有强分区
- **信息架构与布局**　主页、快捷控制、车身、账号与手机协议分层
- **动效及交互**　CarLife 原生入口、匹配确认、连接等待分状态
- **可借鉴点与 8368 实现**　保留原生接入状态机；状态变化只刷一小块
- **简化与验证**　手册插画不做色彩采样；分清配对和手机 UI

- F090 · 首页与主从区 · 厂商手册界面图。[本地预览](09_Reference_Images/090_carlifeGAC2-p144-0.jpg) · [原始资料](https://gacmotor.com/static/upload/document/manual/%E5%BD%B1%E9%85%B7%E6%B7%B7%E5%8A%A8%E7%89%88%EF%BC%88A9E%EF%BC%89_%E4%BD%BF%E7%94%A8%E8%AF%B4%E6%98%8E%E4%B9%A6_20221223.pdf#page=144)
- F091 · 快捷中心分组 · 厂商手册界面图。[本地预览](09_Reference_Images/091_carlifeGAC2-p145-0.jpg) · [原始资料](https://gacmotor.com/static/upload/document/manual/%E5%BD%B1%E9%85%B7%E6%B7%B7%E5%8A%A8%E7%89%88%EF%BC%88A9E%EF%BC%89_%E4%BD%BF%E7%94%A8%E8%AF%B4%E6%98%8E%E4%B9%A6_20221223.pdf#page=145)
- F092 · 车控热点与座舱配置 · 厂商手册界面图。[本地预览](09_Reference_Images/092_carlifeGAC2-p146-0.jpg) · [原始资料](https://gacmotor.com/static/upload/document/manual/%E5%BD%B1%E9%85%B7%E6%B7%B7%E5%8A%A8%E7%89%88%EF%BC%88A9E%EF%BC%89_%E4%BD%BF%E7%94%A8%E8%AF%B4%E6%98%8E%E4%B9%A6_20221223.pdf#page=146)
- F093 · 原生互联入口并列 · 厂商手册界面图。[本地预览](09_Reference_Images/093_carlifeGAC2-p147-1.jpg) · [原始资料](https://gacmotor.com/static/upload/document/manual/%E5%BD%B1%E9%85%B7%E6%B7%B7%E5%8A%A8%E7%89%88%EF%BC%88A9E%EF%BC%89_%E4%BD%BF%E7%94%A8%E8%AF%B4%E6%98%8E%E4%B9%A6_20221223.pdf#page=147)
- F094 · 等待连接提示 · 厂商手册界面图。[本地预览](09_Reference_Images/094_carlifeGAC2-p147-0.jpg) · [原始资料](https://gacmotor.com/static/upload/document/manual/%E5%BD%B1%E9%85%B7%E6%B7%B7%E5%8A%A8%E7%89%88%EF%BC%88A9E%EF%BC%89_%E4%BD%BF%E7%94%A8%E8%AF%B4%E6%98%8E%E4%B9%A6_20221223.pdf#page=147)
- F095 · 安装指引，提供单一路径 · 厂商手册界面图。[本地预览](09_Reference_Images/095_carlifeGAC2-p149-0.jpg) · [原始资料](https://gacmotor.com/static/upload/document/manual/%E5%BD%B1%E9%85%B7%E6%B7%B7%E5%8A%A8%E7%89%88%EF%BC%88A9E%EF%BC%89_%E4%BD%BF%E7%94%A8%E8%AF%B4%E6%98%8E%E4%B9%A6_20221223.pdf#page=149)

[案例原始资料](https://gacmotor.com/static/upload/document/manual/%E5%BD%B1%E9%85%B7%E6%B7%B7%E5%8A%A8%E7%89%88%EF%BC%88A9E%EF%BC%89_%E4%BD%BF%E7%94%A8%E8%AF%B4%E6%98%8E%E4%B9%A6_20221223.pdf)

### V31 · 广汽本田 VE-1

3 视觉参考 · 2021 款 · 访问 2026-12-08

- **产品及车型**　2021 款中文版
- **芯片证据**　广汽本田操作手册，芯片未知
- **屏幕与分辨率**　机型与版本待确认
- **资料类型**　原厂手册
- **视觉、色彩、字体与图标**　黑底功能按源分类，中文标签保留阅读性
- **信息架构与布局**　CarLife 入口与媒体/设置并列
- **动效及交互**　外部手机连接过程由手册图明确；手机画面需另作集成测试
- **可借鉴点与 8368 实现**　把接入引导做成独立无动画状态；支持线缆检查
- **简化与验证**　控制文案长度，授权取消要能回原生

- F096 · 手册整页含 CarLife 操作、连接引导与屏幕样图 · 厂商手册界面图。[本地预览](09_Reference_Images/096_carlifeGAC-p56-0.jpg) · [原始资料](https://media.ghac.cn/s/ve-1-manual/file/2021%E6%AC%BEVE-1%E6%93%8D%E4%BD%9C%E6%89%8B%E5%86%8C.pdf#page=56)

[案例原始资料](https://media.ghac.cn/s/ve-1-manual/file/2021%E6%AC%BEVE-1%E6%93%8D%E4%BD%9C%E6%89%8B%E5%86%8C.pdf)

### P01 · Apple CarPlay

3 视觉参考 · 2020 手册 · 访问 2026-12-08

- **产品及车型**　投屏，示例 Mazda 2020 / Dasaita 约 2022
- **芯片证据**　手机 UI 投射；硬件证据只来自对应宿主资料
- **屏幕与分辨率**　按宿主协商；图片像素不等于车屏像素
- **资料类型**　投屏界面
- **视觉、色彩、字体与图标**　大图标，固定侧 Dock，系统状态一致
- **信息架构与布局**　App Launcher、设备状态、原生返回
- **动效及交互**　支持宿主的触摸/旋钮与语音；需原生尊重认证视口
- **可借鉴点与 8368 实现**　原生只呈现切换/连接，视频平面按 BSP 核验
- **简化与验证**　不可移植/仿制其 专有资产为车机原生

- F097 · CarPlay 投屏，车厂退出图标不等同原生主页 · 第三方投屏界面。[本地预览](09_Reference_Images/097_mazdaCP-i10.jpg) · [原始资料](https://www.mazdausa.com/static/manuals/2020/mazdaconnect/contents/39010100.html)
- F098 · 后装手册投屏 Launcher，与主机设置分开 · 第三方投屏界面。[本地预览](09_Reference_Images/098_genericU-p12-1.jpg) · [原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf#page=12)

[案例原始资料](https://www.mazdausa.com/static/manuals/2020/mazdaconnect/contents/39010100.html)

### P02 · Android Auto

3 视觉参考 · 页面未标日 · 访问 2026-12-08

- **产品及车型**　投屏，示例 Kenwood / Dasaita
- **芯片证据**　Android Auto 手机 UI，区别于 Android Automotive OS
- **屏幕与分辨率**　视口按宿主，截图尺寸非面板分辨率
- **资料类型**　投屏界面
- **视觉、色彩、字体与图标**　深底图标列、信息条和大地图，按手机版本变
- **信息架构与布局**　投屏 Launcher、地图与媒体导航
- **动效及交互**　支持通知和媒体，主机同时保留独立倒车通道
- **可借鉴点与 8368 实现**　按协议接入和 SDK 与认证测试确定图形面
- **简化与验证**　不可用浏览器图放大替代投屏测试

- F099 · Android Auto 导航投射 · 第三方投屏界面。[本地预览](09_Reference_Images/099_kenwood-i71.jpg) · [原始资料](https://www2.jvckenwood.com/sg/car/visual_navigation/dmx5020s/)
- F100 · Android Auto 应用 Launcher · 第三方投屏界面。[本地预览](09_Reference_Images/100_genericU-p12-0.jpg) · [原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf#page=12)

[案例原始资料](https://www2.jvckenwood.com/sg/car/visual_navigation/dmx5020s/)

### P03 · 百度 CarLife+

3 视觉参考 · 页面未标日 · 访问 2026-12-08

- **产品及车型**　投屏生态；参考广汽两款手册
- **芯片证据**　百度与车型手册 D07/V30/V31，SoC 需宿主核验
- **屏幕与分辨率**　按宿主协商
- **资料类型**　投屏集成资料
- **视觉、色彩、字体与图标**　连接提示与品牌入口可辨识；投屏视觉随版本
- **信息架构与布局**　原生连接管理 → 手机协议进入 → 退出恢复
- **动效及交互**　USB 路由/无线能力视版本。失败区分权限、版本与线缆
- **可借鉴点与 8368 实现**　原生提示固定高对比，协议画面独立
- **简化与验证**　资料仅支持引导，手机端画面版本另取 SDK 合规样例

- F101 · 连接流程中的原生确认，投屏版本另校 · 厂商手册界面图。[本地预览](09_Reference_Images/101_carlifeGAC2-p151-0.jpg) · [原始资料](https://gacmotor.com/static/upload/document/manual/%E5%BD%B1%E9%85%B7%E6%B7%B7%E5%8A%A8%E7%89%88%EF%BC%88A9E%EF%BC%89_%E4%BD%BF%E7%94%A8%E8%AF%B4%E6%98%8E%E4%B9%A6_20221223.pdf#page=151)

[案例原始资料](https://online.carlife.baidu.com/carlife/moreengines)

## 核心页面对照 1 / 7

原生界面处理连接、权限、返回及车辆动作。投屏内容按协议视口展示。

| 页面与实例 | 推荐布局及交互规则 | 量产建议 / 资源成本 |
| --- | --- | --- |
| Home 首页 · Hyundai Gen5W、Honda CR-V | 一块主任务 + 两个次卡，状态栏/Dock 固定。恢复音源焦点，次功能两步内；无配置信号时隐藏入口 | 不透明底、两块局部更新，低；封面异步 |
| Launcher 应用列表 · Honda CR-V、Sony AX6000 | 首屏 3×2 或 4×2 网格，固定常用功能。行驶时隐藏或禁用受限功能并说明，保留位置记忆 | A8 图标集，虚拟化后续页，低 |
| 全局状态栏 · GWM Jolion 手册 | 连接/时间/车辆提示分组，高优保留位。图标由事实状态驱动，未知信号用占位符 | 秒/分级刷新，只更新改动图标，低 |
| 底部 Dock · Tesla Model 3 手册、Volvo EX30 | 4–5 锚点，空调/返回入口跨页常驻。只保留当前位置、上一任务和可用入口，倒车时按项目显隐 | 不透明共享 shell，低，无跨页重绘 |

## 核心页面对照 2 / 7

原生界面处理连接、权限、返回及车辆动作。投屏内容按协议视口展示。

| 页面与实例 | 推荐布局及交互规则 | 量产建议 / 资源成本 |
| --- | --- | --- |
| 快捷控制中心 · Hyundai ccNC、GWM Jolion | 亮度/静音/显示关闭 2×3，大目标。单步调整；重置、全量配网固定驻车 | 实色浮层代替磨砂，1 层 Alpha 可选，低至中 |
| 空调控制 · GWM Jolion、Tesla Model 3 | 双温区温度/风量/除雾顺序固定。驾驶任务提供 ±、AUTO 与除雾，CAN 应答失败提示恢复 | 44–80 px 局部数字、六档离散图，低；取消连续风线 |
| 车辆设置 · GWM Jolion、GAC 影酷 | 左分组右列表，每项一行，子页只展开本功能。重要安全配置受车控权限管理，未确认采用等待态 | 复用行控件、条件渲染，低 |
| 系统设置 · Dasaita、Honda CR-V | 连接、显示、时间语言、系统信息。恢复出厂需确认并驻车，返回保留滚动位置 | 按需挂载，列表文本缓存，低 |

## 核心页面对照 3 / 7

原生界面处理连接、权限、返回及车辆动作。投屏内容按协议视口展示。

| 页面与实例 | 推荐布局及交互规则 | 量产建议 / 资源成本 |
| --- | --- | --- |
| 蓝牙电话 · Dasaita、GWM Jolion | 收藏/最近/拨号入口，主按钮视觉优先。行驶允许项由车型策略配置；来电与投屏/倒车仲裁 | 字体 glyph 缓存，通话区局部更新，低 |
| 联系人 · Dasaita 电话、Toyota Audio Multimedia | 收藏置顶，字母段＋虚拟列表。权限拒绝、读取中、同步超时与驾驶限制明确 | 单页读 20–30 行，异步 PBAP，电话本缓存受限，中 |
| 本地音乐 · Hyundai Media、Toyota 音源选择 | 共用播放器，文件/专辑目录独立。无内置曲库能力时隐藏音源；ID3 缺失用文件名 | 复用播放状态与封面位置，单封面缓存，中 |
| USB 音乐 · Mazda Connect USB、Dasaita | 封面和控制左/中，列表或来源右置。U 盘拔出清空进度、退回可用源；扫描分页 | 后台目录索引，保留 1 主封面和 4 缩略图，中 |

## 核心页面对照 4 / 7

原生界面处理连接、权限、返回及车辆动作。投屏内容按协议视口展示。

| 页面与实例 | 推荐布局及交互规则 | 量产建议 / 资源成本 |
| --- | --- | --- |
| 蓝牙音乐 · Dasaita、Mazda 音源 | 共用播放器，缺图使用音源标志。AVRCP 缺元数据/拖动能力时隐藏对应操作，连接自恢复 | 不持续轮询，进度 1 Hz，低 |
| FM / AM · Dasaita、Pioneer/Sony 收音机品类 | 大号频率 + FM/AM + 预设固定网格。切制式保留预设组，长按存台，区域步进为车型配置 | 缓存数字、只更新频率和选中位，低 |
| 音效 / EQ · Kenwood DMX5020S、Dasaita | 预设条 + 有限频段 + 恢复默认。行驶只保留允许的预设；取消滑块提交洪泛 | DSP 实际频段为准，滑块限流，折线局部重绘，中 |
| CarPlay · Mazda Connect 手册投屏页 | 投屏区域与原生返回/断开提示分配由 SDK 决定。手机绘制、主机解码；原生只处理入口/切换和认证要求的平台边界 | 优先验证视频平面、音频仲裁、无线掉线重连，中高 |

## 核心页面对照 5 / 7

原生界面处理连接、权限、返回及车辆动作。投屏内容按协议视口展示。

| 页面与实例 | 推荐布局及交互规则 | 量产建议 / 资源成本 |
| --- | --- | --- |
| Android Auto · Dasaita 指南投屏页、Google Design for Driving | 使用协议给出的视口，兼容宽屏/高分比配置。界面随手机与宿主限制变化；显示断开与重新授权 | 投屏缓冲和原生层带宽竞争，记录并发和发热，中高 |
| CarLife · 广汽本田 VE-1 / 广汽影酷手册 | 只呈现连接入口、授权状态和返回锚点。设备/区域/固件能力 gating，USB 数据线检测，避免把镜像当原生设置 | Linux 方案可做预研，需协议接入/授权与压力验证，中高 |
| 导航 · Toyota Audio Multimedia、Lexus Interface | 主地图 + 一个导航指令区域，静态底栏。车辆无原生导航时链接受支持的手机导航，定位失效明示 | 轻量指令卡 + 复用投屏。原生地图另测存储、检索和渲染，高 |
| 倒车影像 · Kenwood DMX5020S、五菱 PDD-A1050D | 视频平面 + 已验证轨迹线，告警独立区域。倒挡最高优先级，空帧/断流可见；退出恢复此前可用状态 | 不透明视频主面，单局部 OSD，按冷启动测首有效帧 |

## 核心页面对照 6 / 7

原生界面处理连接、权限、返回及车辆动作。投屏内容按协议视口展示。

| 页面与实例 | 推荐布局及交互规则 | 量产建议 / 资源成本 |
| --- | --- | --- |
| 360° 影像 · GWM Jolion AVM | 2D 俯视与单路并列，固定视图切换键。仅项目具备四路摄像/标定，辅助线与实时数据核对 | 外部 AVM/经验证 P 方案合成，验证摄像/并发；渲染高 |
| 车辆状态 · GWM Jolion，BYD 车辆信息 | 二维车形 + 4 个热点 + 状态文字。信号新鲜度超限显示不可用；告警状态与提示时间按车身规范 | 离线 PNG 复用或二维图标，事件驱动，低 |
| 主题切换 · Dasaita Themes、Sony 选项页 | 统一页面结构，预览两种色板。只在受控入口切换；断电不损坏偏好、失败回滚 | 换 Token 及小量图资源，避免双主题全量常驻，中 |
| 日间 / 夜间 · Volvo Sensus、Tesla Display 设置 | 同布局同触点，两套对比与亮度。大灯/环境光滞回，手调优先级明确；模式跟投屏同步按 SDK | 一次批更新，不跨主题 Alpha 全屏混合，低至中 |

## 核心页面对照 7 / 7

原生界面处理连接、权限、返回及车辆动作。投屏内容按协议视口展示。

| 页面与实例 | 推荐布局及交互规则 | 量产建议 / 资源成本 |
| --- | --- | --- |
| 弹窗 / Toast · Honda Display Audio 提示、AOSP 驾驶限制 | 1 个模态，底部/内容区非拦截 Toast。同类提示合并，故障需保留或读取回路，倒车切入撤消非关键弹窗 | 实色边框，遮罩最多一层，低至中 |
| 开机 / 关机 · Hyundai 启动引导、Dasaita 故障页 | 单品牌画面，核心 shell 就绪后替换。开机倒挡跳过 logo；关机保存最后可用状态，留失败回退 | RGB565 静图，单解码缓冲，低 |
| 加载 / 空白 / 错误 / 断连 · Hyundai ccNC Lite Troubleshooting、Toyota 手册故障章节 | 同一骨架 + 一行原因 + 一个动作。细分无源/权限/超时、重试或取消，连续重试限流 | 用固定高度文本与图标，连线事件更新，低 |

## 原生、投屏与倒车的任务交接

### 驾驶态与连接态联动

驻车允许更多编辑、联系人检索和车辆设置。行驶时保留可快速完成的任务。R 挡切入中断非关键模态，缺有效画面时展示摄像不可用状态。退出 R 后回到最近合法任务，检查恢复时手机或媒体连接是否有效。

### 明确界面职责

原生连接流程需覆盖未连接、握手、授权、展示中、异常及断开。CarPlay/Android Auto 按各自 SDK 协商视口、输入和音频焦点。CarLife 参考 V30/V31/P03 的宿主接入流程，软件版本和授权由整车与供应商确定。


## 布局与可达性


| 研究画布 | 对角尺寸假设 | PPI 约值 | 列数 / 边距 / 间距 | Top / Dock | 内容优先级 |
|---|---:|---:|---|---|---|
| 800×480 | 7.0″ | 133 | 4 / 16 / 12 px | 36 / 56 px | 单主栏，最多两个辅助快捷入口 |
| 1024×600 | 9.0″ | 132 | 8 / 20 / 12 px | 40 / 64 px | 4+4 或 6+2，次区域可折叠 |
| 1280×720 | 10.1″ | 145 | 12 / 24 / 16 px | 44 / 72 px | 7+5 首页；设置 3+9；音乐 5+7 |
| 1920×720 | 12.3″ | 167 | 12 / 32 / 20 px | 48 / 80 px | 主区限制行宽；保持常用区靠驾驶员 |
| 1920×1080 | 12.3″ | 179 | 12 / 36 / 24 px | 56 / 88 px | 中心栏加辅助信息，保持字号物理尺度 |

采用 4 px 细栅格，8/12/16/24/32 px 间距层级。Base 画布 12 列时可用宽度 1232 px，11 槽各 16 px，列宽 88 px。高频触点优先近驾驶员侧，按车内坐姿与手部覆盖区验证；右舵镜像分栏及靠近驾驶员的触点，时间、轨迹、读序与法规符号逐项核对。短屏缩减卡片数量；超宽屏保持主任务焦点，侧边显示设备状态。文本 200% 调试或极端语言长度下以换行、改列和限制信息密度解决，优先保留状态和动作。

项目触控建议 10 mm 最小、11–12 mm 用于行驶高频按键，间距建议 2 mm 起，1280 基线 10 mm≈57 px，常用取 64 px；图标可小于触控区。记录误触、戴手套与颠簸条件。导航标签保留文本。优先使用长按只用于低频且可替代的操作，避免隐藏关键操作。

## 色彩与昼夜


| Token | 日间 | 夜间 | 应用 |
|---|---|---|---|
| canvas | #EEF1F2 | #101619 | 画布，固定大面积底色 |
| surface | #FFFFFF | #192227 | 主卡、弹层 |
| raised | #E1E8EB | #26343A | 次级可按区域 |
| text | #17272E | #EAF0F1 | 关键信息与标题 |
| textSecondary | #465A62 | #B1C2C8 | 单位、元数据 |
| icon | #203942 | #D8E4E8 | 操作图标 |
| accent | #005F61 | #76D8C9 | 品牌与选中 |
| onAccent | #FFFFFF | #102624 | 选中文字 |
| warning | #805005 | #FFCC75 | 通用提示配符号与文字 |
| critical | #A32635 | #FF9299 | 通用高优业务告警 |
| success | #136047 | #78D8AC | 完成提示 |
| disabled | #68767C | #839196 | 禁用辅文，保留可解释性 |
| divider | #B7C3C9 | #405158 | 非唯一选中信号 |
| focus | #005F61 | #76D8C9 | 焦点边框 |

采用 sRGB WCAG 相对亮度算法作为设计稿检查，文字基线 ≥4.5:1，关键任务优先 ≥7:1，必要非文本控件 ≥3:1。文件内另给计算表。实车用光度计检查典型眼位、正视/斜视、眩光和大灯切换，昼夜面板亮度/调光曲线由主机、屏厂和法规团队共同签版。模拟颜色仅管通用业务，涉及车辆指示器时按适用法规色值/图标。不以色彩单独编码严重性。

## Typography


计算方法：PPI = √(W²+H²)/对角英寸。近似物理字高 = 实测像素墨迹高 × 25.4 / PPI。视角分 = 2 atan(字高/(2×视距)) × 180/π × 60。750 mm 时 5 mm ≈ 22.9′。基线 32 px 字号若实际墨迹占 86%，字高约 4.82 mm ≈ 22.1′。Latin x-height 若仅占 52%，同号实际约 12.5–14′，应按采样字形重设字号、字重和字体。要求评审标注实测字高，尤其英文小写、数字及带变音符号的字符。

| 角色 | 1280 px 字号/行高 | 字重 | 使用 | 750 mm 检查 |
|---|---|---|---|---|
| 关键大数字 | 56/64 px | 600 | 温度、收音频率 | 数字 0/1/8、单位对齐与高角反光 |
| 页面标题 | 36/46 px | 600 | 首页主标题、设置标题 | 中文与变音字符实测字高 |
| 任务标签 | 32/42 px | 600 | 驾驶主操作、关键告警短语 | 5 mm 左右作为首轮光学设计目标 |
| 正文 | 28/38 px | 400 | 车身设置、播放信息 | 英文小写按 x-height 复核 |
| 状态 / 标签 | 23/30 px | 400 | 温区副标题、Dock 与单位 | 行驶核心状态可提升一级 |
| 注释 | 19/26 px | 400 | 驻车版本号、解释 | 不承载安全关键或单独动作 |

选 Noto Sans CJK SC / TC / JP / KR 或思源黑体相应区域字形，锁定具体版本和 OFL 许可证。Latin 先用同套家族，数字启用 tabular figures 或绘制定宽字槽并实测字宽。首轮控制两个字重（Regular 与 SemiBold）。实际字体包体以交付二进制按字节量测，预算示例为首启常驻字形缓存 1 MiB 起步，512×512 A8 是 0.25 MiB，最多 4 页时约 1 MiB。字库文件大小、内存映射页、glyph cache 独立登记。经授权可对固定 UI 文案生成子集，媒体标签、地址簿、动态导航保留回退；实现阿拉伯文连写、RTL、代理对、合成标记与混合数字。Figma 的设计字体可与目标栅格化字体不同步发布，量产按 p95 实测和获取授权版本核对。位置稳定的数字可预栅格化，动态文本保留矢量字体 + 缓存。

## 图标


基础绘制网格 24×24，视形边界 20×20，线宽 2 设计单位、圆角 2；基线上常用图标输出 32 或 40 px，触控热区 ≥64 px。对薄线、实心与箭头分别做视觉重心校正。功能图标用统一描边，选中加填充或背板及标签，按压加 1 个色阶与稳定边框，禁用保持轮廓且给出受限缘由，焦点 2 px 与色彩分离。小状态图标 20–24 px 经眼位测试，有重要状态则联用标签。由法规团队管理的 tell-tale 按原稿与测试要求交付。设计源 SVG，可执行端视 BSP 编译成 A8/ARGB8888 PNG atlas 或供应商格式，文件中保留来源、区域、状态及裁切规格。

## 结构与驾驶状态


Home / 媒体 / 电话 / 设置为第一层，子页返回复原列表、焦点和当前音源。驾驶路径尽量 1–2 次显性触达。驾驶输入来自整车项目定义的车速、档位、驻车等信号与超时策略；行驶时限制键盘、视频、复杂联系人/设备管理，项目按地域和角色定义可用动作。未知驾驶状态进入预定义受限态。倒车请求拥有最高显示优先级，告警独立仲裁，电话、音源和投屏在恢复时重查权限与设备状态。把行驶、倒挡、黑屏/失联、手动亮度、触控和旋钮焦点均做反例测试。

## 昼夜配色的理论对比度

按 WCAG sRGB 相对亮度计算，实物亮度、反射及汽车试验另行验证。

| 模式 | 前景 | 背景 | 前景 HEX | 背景 HEX | 理论对比度 |
| --- | --- | --- | --- | --- | --- |
| day | text | canvas | #17272E | #EEF1F2 | 13.54:1 |
| day | text | surface | #17272E | #FFFFFF | 15.37:1 |
| day | textSecondary | surface | #465A62 | #FFFFFF | 7.24:1 |
| day | onAccent | accent | #FFFFFF | #005F61 | 7.47:1 |
| day | accent | surface | #005F61 | #FFFFFF | 7.47:1 |
| day | warning | surface | #805005 | #FFFFFF | 6.85:1 |
| day | critical | surface | #A32635 | #FFFFFF | 7.28:1 |
| day | icon | surface | #203942 | #FFFFFF | 12.17:1 |
| night | text | canvas | #EAF0F1 | #101619 | 15.84:1 |
| night | text | surface | #EAF0F1 | #192227 | 14.03:1 |
| night | textSecondary | surface | #B1C2C8 | #192227 | 8.79:1 |
| night | onAccent | accent | #102624 | #76D8C9 | 9.39:1 |
| night | accent | surface | #76D8C9 | #192227 | 9.57:1 |
| night | warning | surface | #FFCC75 | #192227 | 10.89:1 |
| night | critical | surface | #FF9299 | #192227 | 7.56:1 |
| night | icon | surface | #D8E4E8 | #192227 | 12.45:1 |

## 基础组件 1 / 4



| 组件 | 尺寸与间距 1280×720 | 状态 | 使用与交互规则 | 工程与复用 |
| --- | --- | --- | --- | --- |
| Button | 高 64；左右 24；相邻 12 | 默认/按压/聚焦/禁用/加载 | 文字优先，动作与图标一致，回车与旋钮行为同触控 | 共享九宫边框，pending 期间禁重复提交 |
| Card | 内边距 20；圆角 16；卡间 16 | 默认/焦点/选中/缺省 | 整卡只承载一种主任务，有显式二次按钮才拆热区 | 缓存不透明背景，文字/图片独立脏区 |
| Slider | 触区高 64；轨道 6；旋钮 24 | 空/进度/拖动/禁用 | 拖动量限流；允许 ± 可达路径 | 复用媒体、音量轨道；实值应答后更新 |
| Switch | 轨道 56×30；热区 ≥64×64 | On/Off/Pending/Disabled | 绑定一个设置，失败还原并呈现原因 | 公用轨道旁标签，待确认态不循环动效 |
| Tab | 高 60；页签间 12 | 默认/当前/聚焦/受限 | 一屏不超过 4 个；保留列表状态 | 共享选中线与 glyph，局部 invalidation |

## 基础组件 2 / 4



| 组件 | 尺寸与间距 1280×720 | 状态 | 使用与交互规则 | 工程与复用 |
| --- | --- | --- | --- | --- |
| List | 车控行 ≥64；内边距 16 | 正常/聚焦/空/错误 | 文本过长优先换行；整行主操作 | 统一虚拟化、行高与滚动焦点 |
| Dialog | 宽 480–640；内边距 24；操作高 64 | 确认/危险/忙/失败 | 一个前台模态，避免覆盖倒车/必要警告 | 不透明面优先，1 遮罩预合成，保留对应焦点 |
| Toast | 宽 320–560；最小高 56；距 Dock 12 | 信息/成功/失败/受限 | 约 2–4 s 依文字长度。关键告警走持久路径 | 每次仅 1 条，重复去重，弱化动效 |
| Navigation | Top 44 / Dock 72；4–5 个锚点 | 当前/普通/受限 | 内部原生一级锚定，投屏依据 SDK 做边界 | 共享壳与 page router，更新一个选中态 |
| Progress | 轨高 4–8；可点热区 64 | 确定/非确定/暂停 | 进度与未知分开，关键过程可取消 | 单矩形+glyph 局部刷，停车才能浏览复杂文件 |

## 基础组件 3 / 4



| 组件 | 尺寸与间距 1280×720 | 状态 | 使用与交互规则 | 工程与复用 |
| --- | --- | --- | --- | --- |
| Keyboard | 键距 ≥4，键高目标≥64 | shift/候选/输入/受限 | 驻车使用；校验限制，隐私遮挡 | 位图按键背景+动态字符，搜索限流 |
| Loading | 标志 32–48；周围留白 16 | 初始、部分、加载、超时 | 显示实因与恢复路径，保留可交互内容 | 最多 8 帧或静态；见性能预算 |
| Popup | 边距 16–20；锚定热点 | 打开/关闭/选择 | 触外可关闭；重要权限选择用对话框 | 可遮挡区域局部刷，不同类共用容器 |
| 音量调节 | 轨道 6；面板约 384×72；±≥64 | 静音/正常/上限/异常 | 区分媒体/通话/导航声道，仅当前源反馈 | 复用 Slider 与音频事件，不轮询 DSP |
| 空调调节 | 温度 40–56 px；每动作为 64 px | 关/手动/自动/无数据 | 常用温度/除雾一触可达，CAN 应答校核 | 离散风量和 glyph，通用状态 Shell |

## 基础组件 4 / 4



| 组件 | 尺寸与间距 1280×720 | 状态 | 使用与交互规则 | 工程与复用 |
| --- | --- | --- | --- | --- |
| 音乐播放 | 封面 176–240；控制 ≥64；间距 16 | 暂停/播放/缓冲/断开 | 蓝牙无 seek 能力不提供拖动；保留源标签 | 原生音源播放器共用，封面按需缓存 |
| 系统状态 | 状态图 20–24；相邻间隔 12；可交互目标≥64 | 连接/断连/未授权/告警 | 时间与连接分组，状态与操作区分，优先级仲裁 | 图集+A8 颜色变体，事件驱动 |

## 动效规范 1 / 3

时长、并发与帧率为项目建议。以目标板验证锁定。

| 动效 | 建议时长／曲线 | 目标 FPS / ROI | 并发／帧数 | 资源预算例 | 实现与降级 |
| --- | --- | --- | --- | --- | --- |
| 页面切换 | 120–160 ms / ease-out | 30 目标；仅内容局部优先 | 1 / 0 | 共享 shell；禁止默认为两全屏 ARGB 面 | 预挂载骨架，替换内容；超时即切 |
| Fade 淡入淡出 | 100–140 ms / ease-out | 30 / ≤15% 内容面积 | 1 / 0 | 局部 ARGB8888 320×160 ≈0.195 MiB/面 | 只淡入一个面；关闭退场淡出 |
| Slide 滑动 | 140–180 ms / ease-out | 30 / 单面板内裁切 | 1 / 0 | 借用现有缓冲；避免超屏 | 整数 px 平移、有边界；退化为选中即切 |
| Scale 缩放 | 80–100 ms / ease-out | 30 / 按键 | 1 / 0 | 现有图集，小面积缩放缓存 | 变色优先，小范围试验；重负载切实色 |
| 按压反馈 | 首反馈 p95≤100ms，视觉 60–100 ms / linear | 目标 ≤一逻辑周期派发；不持续刷新 | 1 / 0 | 无新缓冲 | 色块/按下边框，松手撤销 |

## 动效规范 2 / 3

时长、并发与帧率为项目建议。以目标板验证锁定。

| 动效 | 建议时长／曲线 | 目标 FPS / ROI | 并发／帧数 | 资源预算例 | 实现与降级 |
| --- | --- | --- | --- | --- | --- |
| 弹窗 | 120–160 ms 入，80–100 ms 退 / ease-out | 30 / 小对话框 | 1 / 0 | 单遮罩；静态时合成一次 | 超时/倒车直接收起 |
| 数值变化 | 0–80 ms / 立即更新优先 | 事件驱动 / 单数字框 | 1 / 0 | glyph atlas 按上限 | 只更新新值；禁用滚轮翻字 |
| 音乐播放 | 进度 1 Hz；局部反馈 100 ms | 15–30 / 进度条与按键 | 1 / 0 | 无需全屏重绘 | 锁定稳定元数据。停用唱片旋转 |
| 空调风量 | 80–120 ms / ease-out | 处于交互时 30 / 风量条 | 1 / 0 | 6 档状态式平面 | 离散递增；压力时用静态档位 |
| 音频波形 | 持续 / linear | 15 Hz / 16 柱局部 | 1 / 0 | 200×60 RGB565 ≈0.023 MiB | 包络降采样；降到 8 柱或静态音符 |

## 动效规范 3 / 3

时长、并发与帧率为项目建议。以目标板验证锁定。

| 动效 | 建议时长／曲线 | 目标 FPS / ROI | 并发／帧数 | 资源预算例 | 实现与降级 |
| --- | --- | --- | --- | --- | --- |
| 开机动画 | 0–800 ms 设备就绪即退出 | 15–24 / 小徽标位置 | 1 / 12 上限 | 240×120 RGB565 ×12 ≈0.659 MiB 全驻留，3 帧≈0.165 MiB | 以静图为基线，可中断；倒挡永远抢占 |
| Loading | 0–500 ms 先反馈，慢任务后提示实因 | 15–30 / 32–48 px | 1 / 0–8 | 48² ARGB8888 ×8 ≈0.070 MiB | 最长停留后给可取消/重试；降级为静态图标 |

## 资源格式与 BSP 核验


| 格式 | 设计交付与运行建议 | 必测项 |
|---|---|---|
| PNG | 标准图标/透明贴图。离线去元数据，按需裁切；RGB/A 先确定位深和通道顺序 | PNG 解码依赖与耗时、预乘约定、关键透明边缘 |
| JPEG | 不透明背景/封面可用。U/P 初版有 JPEG 加速证据，应用调用路径需查 | 基线与渐进、EXIF 旋转、4:2:0、硬件对齐与回退 |
| WebP | 文件可能更小，先试 codec、峰值和包体 | 有损/透明、缩放/多线程、损坏文件回退 |
| BMP | 可作启动无压缩回退或工厂自检 | 16/24/32 位、行对齐、上下方向、读盘 |
| SVG | 保留源稿，发布默认离线栅格。仅保留明确子集才评估运行时解析 | 字体替换、mask/滤镜、细线和缩放偏差 |
| RAW/专用打包 | 板端允许时预转换 RGB565、RGB888、ARGB8888 或 A8 | codec/驱动支持及 stride，端序、预乘、数据校验与主题 |

RGB565 2 B/px 无 Alpha，暗色渐变评估抖动与色阶。RGB888 理论 3 B/px，实装 stride 或输出路径可能提升到 4 B/px。ARGB8888 4 B/px 含每像素 Alpha，核对内存端序与合成语义。YUV420 常见 1.5 B/px 的名义存储，摄像/解码量按实际平面对齐、扫描缓冲和驱动 reserve 查账。

### 内存模型

计算式 W × H × Bpp，按 1 MiB = 1,048,576 B。实际值使用 stride × alignedHeight，并叠加接口显式保留。压缩文件体积属于存储预算。运行期内存账本包括压缩数据、解码 scratch、解码后驻留面、CPU image cache、GPU 上传/图集、显示缓冲和媒体保留区。UMA 上图形内存也占系统 DRAM。DMA-BUF 零拷贝只记物理页一次，CPU/GPU 各持有一份时分别记账。

| 尺寸 | RGB565 单面 | RGB888 单面 | ARGB8888 单面 | ARGB8888 双缓冲 | 另加等尺寸 Alpha 一层 |
|---|---:|---:|---:|---:|---:|
| 800×480 | 0.732 MiB | 1.099 MiB | 1.465 MiB | 2.930 MiB | 4.395 MiB |
| 1024×600 | 1.172 MiB | 1.758 MiB | 2.344 MiB | 4.688 MiB | 7.031 MiB |
| 1280×720 | 1.758 MiB | 2.637 MiB | 3.516 MiB | 7.031 MiB | 10.547 MiB |
| 1920×720 | 2.637 MiB | 3.955 MiB | 5.273 MiB | 10.547 MiB | 15.820 MiB |
| 1920×1080 | 3.955 MiB | 5.933 MiB | 7.910 MiB | 15.820 MiB | 23.730 MiB |

1280×720 背景即使压缩文件假设仅 180 KiB（计算假设），ARGB 解码仍是 3.516 MiB。原图和纹理各一份合计 7.031 MiB，另加双缓冲变成 14.063 MiB，峰值再加临时解码和保留面。ARGB8888 同屏一层 Alpha 软件合成若读源、读底、写结果均是 4 B/px，720p@30 的纯像素访问量约 316.4 MiB/s，在同样假设下只更新 15% 面积约 47.5 MiB/s。此式用于比较成本，实际取决于缓存、融合、DMA、刷出和扫描。 1920×1080 ARGB 行 7680 B 若 stride 256 B 对齐且高度对齐 16，则真实分配 7680×1088≈7.969 MiB/面。

示例小序列 240×120 RGB565 ×12 帧常驻 0.659 MiB，三帧环形缓冲 0.165 MiB，另外计入文件包与每帧解码耗时。512² A8 图集 0.25 MiB，ARGB8888 1 MiB。4 个 320×180 ARGB 封面合计 0.879 MiB。UI 进程的预算应以板级可用量为起点，先扣掉 kernel/reserved CMA、摄像、连接与升级保留后再分配；初轮缓存上限建议 4 MiB，从内存低水位反馈回收。

## 切图管理


- 背景按面板族烘焙为整像素或复用实体色。超宽屏单独构图，核心内容不得由任意拉伸决定。封面统一裁切、保留占位，系统只常驻当前封面。
- 九宫格保留四角不变形，定义 pixel inset 与无效边；内阴影优先复用边条。PNG 组件可用 A8 遮罩装饰，定色时沿同一复用资源，两套主题只替换专用大图。
- 图集记录 uv / 原始大小 / 裁切偏移 / anchor / 状态。图块外填 1–2 px，实际按采样测试。透明边声明预乘与相邻纹理防串色规则。
- 帧图只裁 ROI，序列顺序固定，逐帧记录 duration、锚点、格式和首尾帧策略。静态方案与动画方案共用第一帧。资源换页采用 LRU（保留关键字体/系统图标），内存告急主动丢缩略图与可选动画，媒体通路独立记账。
- 本地化资源需语言版本、字形覆盖清单和许可。更新包对资源 manifest 做版本、哈希、回退；SVG 图标/源图单独存入设计源，量产按 manifest 取文件。

目录示例

```text
assets/
  shared/icons/ui/
  shared/icons/regulatory/
  shared/fonts/{locale}/
  shared/ui9/
  panels/{1280x720,1024x600}/{day,night}/background/
  panels/{panel}/motion/{animation}/
  vehicle/{model}/{view}/
  manifest.json
```

命名使用 `类别_语义_状态_主题_宽x高_版本.ext`，如 `ic_phone_selected_shared_32x32_v01.png`、`bg_home_default_night_1280x720_v02.jpg`、`mo_boot_f003_shared_240x120_v01.png`。记录设计页/组件 ID、设计稿源、版权、像素格式、文件字节、估算解码字节、冷加载测量、归属模块和缓存优先级。

## HMI 设计资源交付检查表


- [ ] BOM、面板、像素格式、stride、图层和驱动后端已对应交付 SKU。
- [ ] 资源 manifest 含像素宽高、锚点、主题、状态、语言、哈希和版本。
- [ ] ICC/sRGB、Alpha 预乘、565 压色、九宫接缝、图集边缘已在真实面板检查。
- [ ] 原生、CarPlay、Android Auto、CarLife 的资源和状态归属明确。
- [ ] 可见状态、选择态、按压、焦点、禁用、空白、缺图和错误资源齐全。
- [ ] 字体授权、语言回退和 glyph cache 预算已签字。
- [ ] 法规图标原稿、版权和车型适用条件已归档。
- [ ] 文件体积、解码后字节、上传副本、缓存和视频保留区独立登记。
- [ ] 启动、投屏和倒车状态下的缓存和帧时已实测，降级资源已演练。
- [ ] 交付包离线验证、校验和、回退版本和复现步骤已交付。

## 法规与人机工程 1 / 3

ISO 目录用于辨认范围与版本。认证以目标市场、车型、批准日期及适用文本为准。

| 文件 / 版本 | 属性与范围 | 读取状态 / 来源 | 设计影响 | 验证方法 |
| --- | --- | --- | --- | --- |
| ISO 15005:2017 | 推荐性国际标准，车载信息与控制系统对话管理 | ISO 摘要已读，全文未获取 R01 | 重要任务顺序稳定、操作可取消、干预后保留状态 | 评估拨号、切音源、找设置的完成率/误操作/恢复 |
| ISO 15007:2020 | 推荐性国际标准，驾驶员视觉行为测量 | ISO 摘要已读，全文未获取 R02 | 记录视线注视/转移的事件码和采集条件 | 采购全文后按定义编码，校准眼动，复核打点一致性 |
| ISO 15008:2017 | 推荐性国际标准，车内视觉呈现规范与试验 | ISO 摘要已读，全文未获取 R03 | 字号用实物字高/视角，控制眩光与昼夜可读性；核对适用范围 | 按全文布置观察位置、亮度条件、对比测量与记录 |
| ISO 16673:2017 | 推荐性国际标准，遮蔽法评估视觉需求 | ISO 摘要已读，全文未获取 R04 | 用分段可恢复任务与屏幕稳定反馈减少持续注视 | 采购全文后依遮蔽周期和任务规则实施并留存结果 |
| ISO 2575:2021 + Amd 1:2024 | 推荐性国际标准，操纵件、指示器及信号装置符号 | ISO 目录与 Amd 1，Amd 2 在研；全文未获取 R05 / R05A / R05B | 功能图标与法规符号单独维护资产来源/用途/颜色 | 法规工程师逐图比对市场、部件、车型配置 |

## 法规与人机工程 2 / 3

ISO 目录用于辨认范围与版本。认证以目标市场、车型、批准日期及适用文本为准。

| 文件 / 版本 | 属性与范围 | 读取状态 / 来源 | 设计影响 | 验证方法 |
| --- | --- | --- | --- | --- |
| UN R121 Rev.2 / 01 系列，含适用生效修正 | 适用市场的型式批准法规，控制件、指示器、信号装置 | UNECE 汇编与缔约状态 R06；修订适用随市场和批准日 | 确定适用符号、色彩、位置、组合显示规则；勿以品牌样式改绘 | 出具逐条适用性矩阵，实车观察，单独验证组合显示与优先级 |
| GB 4094-2016 | 中国强制性标准，汽车操纵件、指示器及信号装置的标志 | 国家标准信息 R07 | 建立标志主档、状态与颜色映射，车型重用时复核 | 设计图标源逐项对照标准图稿，核验实际显示位置及状态 |
| GB/T 4094.2-2017 | 中国推荐性标准，电动汽车操纵件、指示器及信号装置的标志 | 国家标准信息 R08 | 审查电动汽车说明和标识；整车要求单独确认 | 逐车型电驱/高压/充电验收，检查组合仪表与中控职责 |
| GB 15084-2022 | 中国强制性标准，机动车辆间接视野装置的性能和安装要求 | 国家标准信息 R09；实际项目适用性待法规工程师签认 | 先判定设备分类与适用范围。中控倒车页面独立建合规映射 | 标定视野/成像与安装，按适用车型条款确定试验 |
| UN R158 | 型式批准法规，倒车时后方视野或检测能力 | UNECE R158 原始正文 R10，市场/修订状态按批准日核验 | 倒挡触发抢占，设计画面失效提示及可信的辅助线 | 按适用模式验证后方视野、可用性、响应与安装 |

## 法规与人机工程 3 / 3

ISO 目录用于辨认范围与版本。认证以目标市场、车型、批准日期及适用文本为准。

| 文件 / 版本 | 属性与范围 | 读取状态 / 来源 | 设计影响 | 验证方法 |
| --- | --- | --- | --- | --- |
| 49 CFR 571.101 / .111 | 美国强制性 FMVSS，控制与显示／后方视野 | eCFR 动态正文 R11、R12 | 按车型/重量适用。适用的倒车视频须满足 S5.5 等适用要求，含倒车事件开始后 2 s 的图像响应要求 | 实车按法规步骤测试视场、图像尺寸、默认画面、响应及保持，市场单测 |
| NHTSA Visual-Manual 2013 Phase 1 | 美国自愿指南，原装车载电子设备驾驶员次要任务 | Federal Register 公告 R13，进行正式试验前核对修正/解释 | 将约 2 s 单次/12 s 累计作为筛查线索，正式判定依指南试验任务与统计准则 | 注视试验＋遮蔽试验按指南条件设计，停驶开放视频/复杂输入 |
| Google Design for Driving / AOSP UX restrictions | 平台指南，Android Auto 投屏与 AAOS 分设 | 在线文档 R14、R15 | 原生 Linux 可借鉴分心规则。投屏遵循平台 SDK，dp 要求不可直接套成本项目 px | 检查行驶限制、布局给定尺寸及像素密度，台架连真实手机 |
| 项目设计目标 | 车内舒适性与首轮工程门槛 | 见规范、台架方案 | 关键信息文本、图标和位置同时传意，受限状态明确可恢复。禁用色不承担关键提示 | 白天眩光、暗适应、戴手套、LHD/RHD、色觉差异和回归 |

## 量产评审中的人机工程验证

### 联合评测顺序

先以市场、SOP 和车型锁定法规矩阵，明确中控、组合仪表、外接 AVM 各自职责。将车身信号、符号颜色、优先级和倒车时序映射到试验。车辆信号失效、车速阈值边界和夜间最暗亮度通过台架和实车分别验证。

### 车内客观测量

在驾驶员设计眼点和边界眼点测字高、识读距离、视角及眩光。记录任务完成率、触控次数、车辆颠簸误触、回退、重复尝试和视线行为。ISO 15008 的视觉呈现与 ISO 15007 的视觉行为测量分别组织。约 2/12 s 是 NHTSA 筛查线索，正式试验按指南的时点与统计规则。适用 FMVSS 111 的场景单列认证程序。


## 三张 ARGB8888 表面的内存成本

详见资源交付规范。720p 3 面 ARGB8888 为 10.547 MiB。

## 极简卡片

建筑留白、哑光、茶青

| 维度 | 设计取舍 |
| --- | --- |
| 字体 / 图标 | Noto Sans CJK SC 400/600，等线功能图标 |
| 画布与布局 | 首页 7+5 卡；音乐封面侧栏＋主控；设置左分组右行 |
| 实现路径 / 难度 | 高 / 低。实色底和预制图标，小脏区，核心 Shell 共享 |
| 优缺点与定位 | 直观，适合入门与中端乘用；内容过少时须保持卡片层级 |

[打开交互原型](10_Design_Concepts/01_minimal.html) · [日间 · 首页](10_Design_Concepts/01_minimal_day_home.jpg) · [日间 · 音乐](10_Design_Concepts/01_minimal_day_music.jpg) · [日间 · 车辆设置](10_Design_Concepts/01_minimal_day_vehicle.jpg) · [夜间 · 首页](10_Design_Concepts/01_minimal_night_home.jpg) · [夜间 · 音乐](10_Design_Concepts/01_minimal_night_music.jpg) · [夜间 · 车辆设置](10_Design_Concepts/01_minimal_night_vehicle.jpg)

## 精致豪华

夜蓝、香槟金、细金属线

| 维度 | 设计取舍 |
| --- | --- |
| 字体 / 图标 | Noto Sans CJK + Noto Serif 大标题，细线图标保持实屏可读 |
| 画布与布局 | 首页偏轴大主卡；音乐居中录音卡；设置粗分割与细边框 |
| 实现路径 / 难度 | 高 / 中。不透明卡、静态金属边条，少数大字号 glyph |
| 优缺点与定位 | 氛围精致，适合高配与商务车；夜间细线和细字须专项测 |

[打开交互原型](10_Design_Concepts/02_luxury.html) · [日间 · 首页](10_Design_Concepts/02_luxury_day_home.jpg) · [日间 · 音乐](10_Design_Concepts/02_luxury_day_music.jpg) · [日间 · 车辆设置](10_Design_Concepts/02_luxury_day_vehicle.jpg) · [夜间 · 首页](10_Design_Concepts/02_luxury_night_home.jpg) · [夜间 · 音乐](10_Design_Concepts/02_luxury_night_music.jpg) · [夜间 · 车辆设置](10_Design_Concepts/02_luxury_night_vehicle.jpg)

## 轻量科技

蓝灰、坐标线、青蓝点亮

| 维度 | 设计取舍 |
| --- | --- |
| 字体 / 图标 | Noto Sans CJK、等宽数字、方直图标 |
| 画布与布局 | 首页左行程摘要右车况；音乐大进度；设置分屏状态 |
| 实现路径 / 难度 | 高 / 中。静态背景格／局部进度，地图采用独立路径 |
| 优缺点与定位 | 适合新能源与轻越野；小标签应避免挤压 |

[打开交互原型](10_Design_Concepts/03_tech.html) · [日间 · 首页](10_Design_Concepts/03_tech_day_home.jpg) · [日间 · 音乐](10_Design_Concepts/03_tech_day_music.jpg) · [日间 · 车辆设置](10_Design_Concepts/03_tech_day_vehicle.jpg) · [夜间 · 首页](10_Design_Concepts/03_tech_night_home.jpg) · [夜间 · 音乐](10_Design_Concepts/03_tech_night_music.jpg) · [夜间 · 车辆设置](10_Design_Concepts/03_tech_night_vehicle.jpg)

## 传统机械仪表

琥珀刻度、机械仪表板、青灰

| 维度 | 设计取舍 |
| --- | --- |
| 字体 / 图标 | Noto Sans CJK，定宽数字与 2 px 面型符号 |
| 画布与布局 | 首页圆仪表式音源摘要；音乐圆形封面；设置段式行 |
| 实现路径 / 难度 | 高 / 中。刻度与环图预渲染，数字局部更新 |
| 优缺点与定位 | 适合皮卡、商用、改装；刻度仅作可解释信息且不得仿法规表盘 |

[打开交互原型](10_Design_Concepts/04_analog.html) · [日间 · 首页](10_Design_Concepts/04_analog_day_home.jpg) · [日间 · 音乐](10_Design_Concepts/04_analog_day_music.jpg) · [日间 · 车辆设置](10_Design_Concepts/04_analog_day_vehicle.jpg) · [夜间 · 首页](10_Design_Concepts/04_analog_night_home.jpg) · [夜间 · 音乐](10_Design_Concepts/04_analog_night_music.jpg) · [夜间 · 车辆设置](10_Design_Concepts/04_analog_night_vehicle.jpg)

## 扁平模块化

平面矩形、信号橙、网格

| 维度 | 设计取舍 |
| --- | --- |
| 字体 / 图标 | Noto Sans CJK 厚重层级，面图标 |
| 画布与布局 | 首页 2×3 模块；音乐平铺按键；设置分组矩阵 |
| 实现路径 / 难度 | 高 / 低。重复组件、同一图集和回退态 |
| 优缺点与定位 | 适合商用、车队、低成本车型；利用层级保证特色与重点 |

[打开交互原型](10_Design_Concepts/05_modular.html) · [日间 · 首页](10_Design_Concepts/05_modular_day_home.jpg) · [日间 · 音乐](10_Design_Concepts/05_modular_day_music.jpg) · [日间 · 车辆设置](10_Design_Concepts/05_modular_day_vehicle.jpg) · [夜间 · 首页](10_Design_Concepts/05_modular_night_home.jpg) · [夜间 · 音乐](10_Design_Concepts/05_modular_night_music.jpg) · [夜间 · 车辆设置](10_Design_Concepts/05_modular_night_vehicle.jpg)

## 轻拟物与预渲染

砂岩、压印、同色阶表面

| 维度 | 设计取舍 |
| --- | --- |
| 字体 / 图标 | Noto Sans CJK + Noto Serif 标题，圆角实/线结合 |
| 画布与布局 | 首页静态车状态纹理＋功能；音乐实体旋钮感；设置雕刻边条 |
| 实现路径 / 难度 | 中高 / 中。固定质感背景、局部复用 PNG、九宫边缘 |
| 优缺点与定位 | 适合个性化轻豪华；静态高质感，大图与双主题占存储，低内存改纯色 |

[打开交互原型](10_Design_Concepts/06_tactile.html) · [日间 · 首页](10_Design_Concepts/06_tactile_day_home.jpg) · [日间 · 音乐](10_Design_Concepts/06_tactile_day_music.jpg) · [日间 · 车辆设置](10_Design_Concepts/06_tactile_day_vehicle.jpg) · [夜间 · 首页](10_Design_Concepts/06_tactile_night_home.jpg) · [夜间 · 音乐](10_Design_Concepts/06_tactile_night_music.jpg) · [夜间 · 车辆设置](10_Design_Concepts/06_tactile_night_vehicle.jpg)

## 台架准备与采集


1. 记录芯片丝印含后缀、BOM/DDR/SKU、板版/SDK/hash、面板 ID/时序/Hz、像素格式/stride、图形后端、CPU 调频和运行温度。记录镜像、应用包与资源 manifest。
2. 使用电源/ACC/CAN 可控节点，触控脚本或点击探头，建事件与帧日志，准备至少两型 USB 盘、支持有线及无线的两系统手机、实际倒车源与模拟器。用高速相机 240 fps 或光电二极管校正触摸/倒挡 GPIO 相对光变时间（240 fps 约 4.17 ms/帧）。
3. 时钟用 CLOCK_MONOTONIC；保存 ACC、bootloader、kernel、UI shell 首有效可交互帧、媒体服务可用、投屏视频平面、input evdev、触控应用回调、present、vblank 和视觉变化时间。不能从 CPU Render 调用结束推断屏上帧。
4. 每条件冷启动断电到电源轨放电且无缓存驻留，30 次；热启动从可唤醒态重复 30 次；操作延时每路径 ≥100 次，区分热/冷缓存。记录 p50/p95/最大，异常同步事件单独分析；所有帧使用单调时间戳与同一面板刷新口径。
5. 逐个实验单元留原始 CSV、日志、视频、波形、照片和固件哈希。记录重试和现场事件，不覆盖失败样本。执行室温和项目高/低温边界，安排存储接近满、不同转速/唤醒模式和无线干扰作为分层条件。

## 性能指标与初始门槛 1



| 指标 | 定义 / 采集 | 候选目标 / 阻断条件 |
| --- | --- | --- |
| 冷启动 | ACC 上升→首个原生可交互帧，另报首品牌帧、收音可用时间 | p95≤6 s，按项目协议整定，独立保留倒车路径预算 |
| 热启动 | 唤醒信号→首个可交互帧 | p95≤1 s |
| 页面首载 | 路由输入→首次文字与关键按钮可交互，封面完成单列 | p95≤350 ms |
| 页面切换 | 触控确认→目标首可用帧 | p95≤250 ms，内容异步加载 |
| 触控响应 | 物理触发→可见反馈（并记录内部分段） | p95≤100 ms，p99≤150 ms |
| 帧率 / 帧时间 | 动效段的独立呈现帧与帧间隔，保存 p50/p95/p99 | 30 FPS 目标，预算 33.33 ms，帧间隔 p95≤40 ms，记录 60 Hz 下隔场提交 |
| 掉帧率 | 动效计划提交间隔 33.33ms，丢失目标呈现槽÷目标槽；静态保持不计 | 标准/增强候选 ≤5%，单次卡顿>100 ms 定位；区分面板 Hz 和动画 FPS |

## 性能指标与初始门槛 2



| 指标 | 定义 / 采集 | 候选目标 / 阻断条件 |
| --- | --- | --- |
| CPU / GPU | 每核与全机 CPU 利用率，绑核/频率/降频；GPU/2D 从 BSP PMU 或 fence | 压力下整机 1 s 窗口 p95≤80% 作初筛，无计数器记 N/A，记录队列等待 |
| 内存 | smaps_rollup 的 PSS/RSS、MemAvailable、CMA、DMA-BUF、峰值与高水位 | 建立各 SKU 可用账本，保留约 20% 可用动态余量作为初值，禁止 OOM/重启；避免 PSS 与共享面双算 |
| 资源加载 | open/read→decode→upload/commit，冷/热缓存分开 | 核心图标组 p95≤80 ms，媒体封面≤300 ms 异步，坏资源有占位 |
| 长稳 | 2 h 热循环 + 24 h soak，换主题/音源/投屏，记录趋势 | 0 crash、0 OOM、0 可复现持续增长或死锁 |
| 播放并发 | 1080p 支持的编码档位或 DSP 音频 + 快速操作 | 每组保持触控目标，音频 underflow 0，记录视频丢帧/同步 |
| 手机互联 | 有线/无线投屏＋来电＋切出切回＋拔线 | 通道恢复与错误显示可解释，原生仍响应，无音频焦点死锁 |
| 倒车切入 | R 信号时间→首张有效实时图像，ACC 同时触发追踪 | 工程目标热态 p95≤700 ms，冷态 p95≤1.5 s；按市场适用法规另定合规阈值 |

## 性能指标与初始门槛 3



| 指标 | 定义 / 采集 | 候选目标 / 阻断条件 |
| --- | --- | --- |
| 高负载降级 | 相同任务逐步启用负荷，记录触发、保持和恢复 | 倒车与关键信息全程可用，恢复后状态一致，无频繁抖动 |

## 采集口径与复现

空闲/满载 CPU 归一到全部应用核，再记录主线程占据的单核比例。GPU 可用率采集缺失时同时记录渲染后端、flush/fence 时延、提交等待、每秒帧数、绘制像素与发热，指标用代理名标记。对掉帧，将期望槽与实际 present 序号配对，按 vblank 记录跳槽；若 50 Hz 屏用 25 FPS 作为整除节奏，将统计阈值同步换算。

## 四档 UI 对比实验


同分支切换配置，布局、文字、面板、视频源和任务轨迹保持一致。对每个设备执行冷启动、驻车 Home→媒体→设置、返回、投屏来电、倒车进入/退出、长按/快速点击、USB 枚举和异常断开，保存每档所有指标。

| 测试档 | 内容输入 | 步骤与场景 | 候选验收 | 首选降级 |
|---|---|---|---|---|
| 基础 | 不透明纯色、24 个 A8 图标、两字重、RAM 受限配置 | 冷启动 + 100 次 Home/音乐/设置；高/低温；测空闲资源与首帧 | 冷/暖/触控门槛全过，稳定停留；倒车 100 次成功 | 预载安全关键资源；删除早期非核心依赖 |
| 标准 | 静态卡片、预制渐变、1 主封面、同样触控范围 | A/B 纯色→不透明渐变→静态照片；冷/热 cache，音乐和 USB 枚举并行 | 系统与帧指标不超门槛；长稳无增长 | 先降封面尺寸和 LRU 上限，保留字形 |
| 增强 | 单 Alpha 面、局部 120–180ms 动效、小序列或波形 | 分别启用 10–25% ROI，扫过 0/1/2 个并发动作；手机无线与倒车抢占 | 目标帧率与触控延时达到；倒车/告警/音频优先 | 依序停波形、静切换、替换实色面、保留触觉反馈 |
| 压力 | 多 Alpha 面、大图、压力文件与投屏、并发任务 | 1080p 视频或投屏、USB 枚举、热启动、切主题、反复倒挡 200 次，长稳 24 h | 连续可用、无 crash/OOM，能力降级可复现，允许非关键动画失去目标 FPS | 停背景动画与大图解码，回收缩略图，优先 live 视频；限制恢复频率 |

建议门控：连续两轮 p95 超预算触发一级降级。500 ms 窗口出现关键输入阻塞或低水位触发直接停非核心动效，连续多个稳定窗口后按一级一级恢复。媒体正在缓冲、倒车中、内存持续低水位时保持降级。吞吐、帧间隔、物理触控与倒车延迟分开签字。最后安排人机工程：驾姿模拟、LHD/RHD、日光斜照、夜间、戴手套、视线方向、任务恢复，法规按适用车型程序另测。

## 供应商与项目待确认项 1



| 优先级 | 待确认字段 | 需要向供应商索取 / 技术问题 | 落地验证 | 签字角色 |
| --- | --- | --- | --- | --- |
| P0 | 芯片与配置 | 封装丝印、整机料号、PCB Rev、DDRx 型号、Flash 料号/分区、SDK 版本 | 板书/BOM/启动日志三方锁定 | 硬件/BSP |
| P0 | 屏与拓扑 | 屏料号、物理宽高、像素与 Hz、LVDS/MIPI 通道、方向和色深、倒车 Overlay 位置 | 驱动时序、EDID（如有）、颜色/延迟台架 | 硬件/显示组 |
| P0 | 图形加速与合成 | 查询 EGL/GL/2D 扩展、scale、alpha、格式和图层 z 序，包括并发限制 | 微基准与真实 AV/投屏/倒车 A/B | BSP/UI |
| P0 | 摄像与倒车 | 摄像输入、MIPI/AHD/CVBS、AVM、标定、信号、轨迹与启动路径 | 高速录像和 CAN + GPIO 首有效帧 | 车身/供应商 |
| P0 | 互联与授权 | 协议、认证版本、授权、无线/有线模组、兼容表、开关车型 | 至少两手机平台实测热插拔和多任务 | 投屏/项目 |
| P0 | 法规市场 | 中国、UNECE 签约市场、美国及其他区域，车型/级别和 SOP 时间 | 建立适用性、型式批准与设计职责矩阵 | 法规 |

## 供应商与项目待确认项 2



| 优先级 | 待确认字段 | 需要向供应商索取 / 技术问题 | 落地验证 | 签字角色 |
| --- | --- | --- | --- | --- |
| P0 | 可用内存与并发 | CMA 和媒体 reserve 大小，UI 预算、包体和升级分区，最低稳定余量 | 采样低水位、压测、24h soak | BSP/QA |
| P1 | 框架与资产格式 | 参考 UI、所有运行时库许可证、非公开 BSP API、图片编码与文本栅格化，获取工具链 | 同 layout 的 SDL/Qt/LVGL 样例对照 | BSP/UI |
| P1 | 网络音频与存储 | 音频焦点通路、BT DSP、USB 数据/充电口、写日志空间和故障行为 | 驾驶接听/USB 拔插/返回导航 | AV/QA |
| P1 | 整车数据与体感 | CAN 信号表、驾驶员眼位、左右舵、硬键/旋钮、亮度/温区规则 | 实车交互与异常状态/遮蔽评估 | 整车/HMI |
| P1 | 启动终点与容错 | ACC、唤醒和 logo 起点，倒挡切入优先级，日志与采样约定 | 复测 30 冷/暖与极端温度 | BSP/QA |

## 硬件与板级资料 1

- H00 · Sunplus 车用产品目录 · 页面未标日期 · A 原厂。产品谱系 / 8368 及 8388。[原始资料](https://w3.sunplus.com/products/adas.asp)
- H01 · Sunplus SPHE8368 产品页 · 页面未标日期 · A 原厂。Cortex-A9、OSD、面板上限。[原始资料](https://w3.sunplus.com/products/sphe8368.asp)
- H02 · Sunplus SPHE8368-U 产品页 · 页面未标日期 · A 原厂。Cortex-A7 + N13、1Gb DDR2、接口。[原始资料](https://w3.sunplus.com/products/sphe8368-U.asp)
- H03 · Sunplus SPHE8368-XU 产品页 · 页面未标日期 · A 原厂。2U/4U、DDR3、双 LVDS。[原始资料](https://w3.sunplus.com/products/sphe8368-XU.asp)
- H04 · Sunplus SPHE8368-P 产品页 · 页面未标日期 · A 原厂。A55、20 GFLOPS、双屏。[原始资料](https://www.sunplus.com/products/sphe8368-P.asp)
- H05 · Sunplus U Series Specification · 2022-03-22 v0.1 · B 原厂初版/展会托管。p2–5 图像、解码、面板、订货信息。[原始资料](https://storage.googleapis.com/www.taiwantradeshow.com.tw/product/202203/T-01752086.pdf)
- H06 · 上汽通用五菱 PDD-A1050D Technical Instructions · 公开归档 2025，文件签版日期待确认 · B 制造商文件公开转载。§3, §5 芯片、板级 BOM、屏与投屏。[原始资料](https://device.report/m/a4cb5f6aa49433ef6d44f1084beae570f00a3950f5a3db310d34826fb5758d18)
- H07 · Winbond 官方内存选型指南 · 2026 · A 原厂。DDR 容量与命名，Flash 料号仍按板级签版确认。[原始资料](https://www.winbond.com.tw/export/sites/winbond/product-selection-guide/file/2026-Winbond-Customized-Memory-Solution.pdf)
- H07A · Winbond W29N02KVSIAF · 在线器件规格 · A 原厂。2 Gb，ONFI 并行 NAND。[原始资料](https://www.winbond.com/hq/product/code-storage-flash/onfi-nand/w29n-kv/?__locale=en&partNo=W29N02KVSIAF)
- H08 · 武汉蓝星芯片适配页 · 页面未标日期 · B 方案商。1366×768、128M DDR/Flash、3 s 宣称仅该方案。[原始资料](https://www.whbluestar.com/chipfirm.html)
- H09 · 大联大友尚 IVI + Cluster 解决方案 · 2023-08 · B 分销商稿件转载。U + 8268K、CarLife、设计拓扑。[原始资料](https://cloud.tencent.com/developer/news/1158822)

## 硬件与板级资料 2

- H10 · Sunplus P Specification · 2021-12-01 v0.3 · B 原厂初版/展会托管。p2–4、p6 驱动/API 待签版、P 子型号。[原始资料](https://storage.googleapis.com/www.taiwantradeshow.com.tw/product/202204/T-11838027.pdf)
- H11 · Sunplus SPHE8268K · 页面未标日期 · A 原厂。独立器件，近邻参照。[原始资料](https://www.sunplus.com/products/sphe8268K.asp)
- H12 · Sunplus 2021 Q2 Investor Conference · 2021-09-01 · A 原厂演示。p18 实物箱、Linux/RTOS/图形链路。[原始资料](https://w3.sunplus.com/ir/Results-EarningsConference/Sunplus2Q21Results-EarningsConferenceReporEN.pdf#page=18)
- H13 · Sunplus + Linux 投屏核心板工程论文 · 2025 年第 2 期；2025 年转载 · B 工程资料。SPHE8368-U 板级、无线模组、扩展结构。[原始资料](https://www.eet-china.com/mp/a396131.html)
- H14 · Dasaita C-Play User Manual · 文档截图 2022-01；正式发布日期未列 · C 随机手册托管，有冲突。p3 品牌、p4 芯片名与架构冲突、p7–16 界面。[原始资料](https://m.media-amazon.com/images/I/D11gbCFDReL.pdf)
- H15 · SXT-8368XU FCC 档案镜像 · 2025-04-16 · C 注册/完整芯片证据待补。产品名和测试登记，需板图芯片丝印与 BOM 对照。[原始资料](https://fccid.io/2BOP8-SXT-8368XU)
- H16 · TI Jacinto / VW MIB II · 2016-02-23 · A 芯片厂联合公开。MIB II 对照族，不锁定所有 trim。[原始资料](https://www.ti.com/about-ti/newsroom/news-releases/2016/2016-02-23-texas-instruments--jacinto--processors-power-volkswagen-s-mib-ii-infotainment-systems.html)
- H17 · TI MIB II Standard 技术文章 · 2016-02 原始编号 · A 原厂。Jacinto、平台分级。[原始资料](https://www.ti.com.cn/cn/lit/ta/ssztbm2/ssztbm2.pdf)
- H18 · MP202S00 / 五菱 FCC User Manual 条目 · 2025 公开归档，原文日期待核 · B 监管文件镜像。核查 PDD-A1050D 与具体车型/主机的关系。[原始资料](https://fccid.io/2AVYXMP202S00/User-Manual/User-Manual-8335705)
- H19 · NXP i.MX6Solo/DualLite 车规数据手册 · Rev. 8 以 PDF 封面为准 · A 原厂。近邻参照，独立 Cortex-A9 产品。[原始资料](https://www.nxp.com/docs/en/data-sheet/IMX6SDLAEC.pdf)
- H20 · 上汽通用五菱 PDD-A1050D 用户手册 · 公开归档 2025，签版日期待确认 · B 制造商手册公开转载。功能页、车型绑定与资料下载需确认。[原始资料](https://device.report/m/7ac757a62d11261bf8164d2ac2a1ceab9b02780105694b451398fdef3f830144)

## 软件与投屏资料 1

- D01 · SDL2 RendererInfo / CreateRenderer · SDL 2 在线文档 · A 框架官方。后端能力验证与软件回退。[原始资料](https://wiki.libsdl.org/SDL2/SDL_RendererInfo)
- D02 · Qt for Embedded Linux · Qt 6.5 文档分支 · A 框架官方。EGLFS 与 LinuxFB 的不同。[原始资料](https://doc.qt.io/qt-6.5/embedded-linux.html)
- D03 · LVGL Display Interface · LVGL 在线文档，版本按 BSP 锁定 · A 框架官方。局部缓冲与显示驱动契约。[原始资料](https://lvgl.io/docs/open/9.2/porting/display)
- D04 · Linux Kernel DRM/KMS · 在线文档 · A 框架官方。Plane、格式及原子提交。[原始资料](https://docs.kernel.org/gpu/drm-kms.html)
- D05 · Noto CJK Sans License · 项目在线许可 · A 官方许可。OFL 及再分发随附。[原始资料](https://github.com/notofonts/noto-cjk/blob/main/Sans/LICENSE)
- D06 · Apple CarPlay 开发与集成 · 在线文档 · A 平台方。互联 UI 责任边界与车厂集成。[原始资料](https://developer.apple.com/carplay/)
- D07 · Baidu CarLife+ · 在线说明 · A 平台方。协议方与支持车型。[原始资料](https://online.carlife.baidu.com/carlife/moreengines)
- D08 · Google Android Auto · 在线官方产品页 · A 平台方。第三方投屏布局与职能。[原始资料](https://www.android.com/auto/)
- D09 · LVGL Lottie · LVGL 在线文档，版本按 BSP 锁定 · A 框架官方。ThorVG 及动画缓冲。[原始资料](https://lvgl.io/docs/open/9.4/details/widgets/lottie.html)
- D10 · W3C 相对亮度与对比度参考 · WCAG 2.2 · A 标准机构。对比度算法用于设计稿校核。[原始资料](https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio)

## 法规与标准资料 1

- R01 · ISO 15005 · 2017 · A ISO 目录摘要。对话管理，全文未获取。[原始资料](https://www.iso.org/standard/69238.html)
- R02 · ISO 15007 · 2020 · A ISO 目录摘要。视觉行为测量，全文未获取。[原始资料](https://www.iso.org/standard/63220.html)
- R03 · ISO 15008 · 2017，CD 新版草案在研 · A ISO 目录摘要。可读性，全文未获取。[原始资料](https://www.iso.org/standard/62784.html)
- R04 · ISO 16673 · 2017 · A ISO 目录摘要。遮蔽法，全文未获取。[原始资料](https://www.iso.org/standard/71508.html)
- R05 · ISO 2575 · 2021 · A ISO 目录摘要。符号，全文未获取。[原始资料](https://www.iso.org/standard/68409.html)
- R05A · ISO 2575:2021/Amd 1 · 2024 · A ISO 目录摘要。第 1 修正，全文未获取。[原始资料](https://www.iso.org/standard/85034.html)
- R05B · ISO 2575:2021/AWI Amd 2 · 在研 · A ISO 目录摘要。未作为现行修订使用。[原始资料](https://www.iso.org/standard/92486.html)
- R06 · UN R121 · Rev.2 / 01 series · A UNECE。国际版正文与修正目录。[原始资料](https://unece.org/transport/vehicle-regulations-wp29/standards/addenda-1958-agreement-regulations-121-140)
- R06A · UN Treaty Collection R121 · 动态状态 · A UN。生效与缔约状态。[原始资料](https://treaties.un.org/PAGES/ViewDetails.aspx?chapter=11&clang=_en&mtdsg_no=XI-B-16-121&src=TREATY)
- R07 · GB 4094-2016 · 2016 · A SAMR。操纵件标志，读取状态页。[原始资料](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=6BEE6880DF7B6DAE8627F795263B7316)
- R08 · GB/T 4094.2-2017 · 2017 · A SAMR。电动车标志，读取状态页。[原始资料](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=2D5B68D4522E7D9E824097E8CF79DAF7)

## 法规与标准资料 2

- R09 · GB 15084-2022 · 2022 · A SAMR。间接视野装置，读取状态页。[原始资料](https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=6578AB2E41D80E9AB75A7D151EC3E6C4)
- R10 · UN R158 · 原始版本，按车型核对修订 · A UNECE。后方视野与检测，官方 PDF。[原始资料](https://unece.org/sites/default/files/2021-07/R158e_0.pdf)
- R11 · FMVSS 101 · 动态现行 eCFR · A eCFR。控制件、显示与信号装置。[原始资料](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.101)
- R12 · FMVSS 111 · 动态现行 eCFR · A eCFR。Rear visibility，倒车视频适用性。[原始资料](https://www.ecfr.gov/current/title-49/subtitle-B/chapter-V/part-571/subpart-B/section-571.111)
- R13 · NHTSA Visual-Manual Driver Distraction Guidelines · 2013-04-26 Phase 1 · A Federal Register。自愿法规指南，试验判据按原文证据。[原始资料](https://www.federalregister.gov/documents/2013/04/26/2013-09883/visual-manual-nhtsa-driver-distraction-guidelines-for-in-vehicle-electronic-devices)
- R14 · Google Design for Driving · 在线文档 · A Google。Android Auto、AAOS、驾驶交互指导。[原始资料](https://developers.google.com/cars/design)
- R15 · AOSP Car UX Restrictions · 在线文档 · A Google。运动限制及活动门控。[原始资料](https://source.android.com/docs/automotive/driver_distraction/consume)
- R16 · ISO/CD 15008 · 委员会草案 · A ISO 目录摘要。追踪修订，现阶段基线 2017。[原始资料](https://www.iso.org/standard/94756.html)

## 证据追溯与使用方式

公开资料优先。检索使用中英文，并结合繁体中文、韩文、日文、印尼文及俄文资料入口。未公开发布日期的资料记录车型年、文档时点或待确认。参考图用于内部研究，具体车型、片源版权与发布许可按原始页面核实。

[完整来源索引](14_Research_Sources.md)
