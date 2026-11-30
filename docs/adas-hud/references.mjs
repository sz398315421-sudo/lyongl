export const researchSources=[
 {id:'xpeng',title:'小鹏 G7 · 车道级光毯',image:'./assets/xpeng-g7-reference.jpg',url:'https://www.pinterest.com/pin/940689440921740070/',kind:'量产方案',date:'方案发布：2025-06-05',source:'Supercar Blondie · Pinterest',verify:'https://www.xiaopeng.com/news/company_news/5473.html',details:'连续渐变光毯贴合车道，转向距离位于道路上方；大车速居中，限速与驾驶状态放在同一信息带。',elements:['渐变光毯','空间导航','集中信息带']},
 {id:'huawei',title:'Huawei XHUD-AR · 目标与安全',image:'./assets/huawei-ar-reference.jpg',url:'https://www.pinterest.com/pin/1129066569082013037/',kind:'产品展示',date:'图钉发布日期未显示',source:'StraNotizie.it · Pinterest',verify:'https://auto.huawei.com/en/intelligent-automotive-optics',details:'分段透视引导与目标高亮分开表达。正常引导用冷色，风险才使用暖色；底部驾驶数据保持稳定。',elements:['分段引导','目标高亮','语义告警']},
 {id:'wayray',title:'WayRay AR HUD Interface',image:'./assets/wayray-interface-reference.jpg',url:'https://www.pinterest.com/pin/636203884889176057/',kind:'设计师作品',date:'作品年份未在图钉显示',source:'Kirill Mamonov / Behance · Pinterest',original:'https://www.behance.net/gallery/177443437/WayRay-AR-HUD-Interface',details:'用点状路标勾出道路两侧，将空间标签锚定在街景中。低占屏的路线表达可以转化为点阵光轨。',elements:['点状路标','空间锚点','低遮挡']},
 {id:'spatial',title:'空间 AR HUD · 概念探索',image:'./assets/spatial-concept-reference.jpg',url:'https://www.pinterest.com/pin/762656518149638961/',kind:'概念图',date:'作者与年份未核实',source:'Hudeyi 收藏 · Pinterest',details:'远景轮廓、悬浮 POI 与近景道路光带构成多个深度层。提取空间锚点和轻量悬浮标签，控制轮廓描边的使用范围。',elements:['多层空间','悬浮标签','轮廓定位']},
 {id:'amap',title:'高德 AR 导航 · 空间方向',image:'./assets/amap-ar-reference.jpg',url:'https://www.pinterest.com/pin/216735800813217710/',kind:'相邻领域参考',date:'非 HUD 量产证明',source:'优设 · Pinterest',original:'https://www.uisdc.com/gaode-ar-map',details:'箭头沿路线透视递进，远端转向与近端行驶信息分层。借鉴方向轮廓与前后层级，原图属于 AR 导航。',elements:['透视箭头','方向轮廓','远近分层']},
 {id:'compact',title:'紧凑驾驶 HUD · 信息层级',image:'./assets/compact-hud-reference.jpg',url:'https://www.pinterest.com/pin/664492120062060038/',kind:'界面概念',date:'作者与年份未核实',source:'Tianle 收藏 · Pinterest',details:'车速、限速、巡航和导航分组排列，路面识别信息居中。提取统一基线、字号对比和稀疏辅助文字。',elements:['统一基线','状态分组','字号对比']}
];
export const designElements=[
 ['贴地光毯','路线从近到远渐隐，边界细、中心轻。','carpet'],
 ['点阵光轨','用小光点和细线提示路径，保留路面可见性。','dots'],
 ['空间悬浮','将转向箭头与距离放在抬高的空间锚点上。','floating'],
 ['目标锁定','短角标、底部目标线与距离标签组合。','all'],
 ['近远分层','道路负责路线，悬浮层负责下一步，底部负责车速与状态。','all'],
 ['语义色与动效','常态冷色、风险暖色；动效沿路流动，数据带稳定。','all']
];
export const projectionReferences={carpet:['xpeng','huawei','compact'],dots:['wayray','compact'],floating:['spatial','amap','huawei'],blender:[]};
const historicalReferences=[
 {title:'Huawei XHUD-AR · 路面投影',image:'./assets/huawei-ar-reference.jpg',url:'https://www.pinterest.com/pin/1129066569082013037/',details:'参考道路上的分段引导、前车识别框，以及视野下方紧凑的车速、限速与导航信息带。AR 图形使用驾驶员相机的透视投影重新绘制。'},
 {title:'WayRay · AR HUD',image:'./assets/wayray-reference.jpg',url:'https://www.pinterest.com/pin/333266441178415177/',details:'道路透视引导、悬浮导航箭头，以及与远处目标保持空间关系的 AR 信息。应用于「AR 导航」预设。'},
 {title:'Car HUD · 驾驶信息投影',url:'https://www.pinterest.com/pin/699113542131907353/',details:'将车速、限速和转向信息分组，减少背景遮挡。应用于经典 HUD 与极简驾驶的信息层级。'},
 {title:'Navdy · HUD Display',image:'./assets/navdy-reference.jpg',url:'https://www.pinterest.com/pin/73535406390900927/',details:'紧凑的转向提示与距离信息，在有限投影区域中保留关键驾驶数据。'},
 {title:'Hudway · Head-up Display',url:'https://www.pinterest.com/pin/228276274836040065/',details:'高对比线条、简化道路和清晰的前方路线提示。用于投影配色与车道引导图形的探索。'}
];
export const references=[...researchSources,...historicalReferences.filter(r=>!researchSources.some(s=>s.url===r.url))];
