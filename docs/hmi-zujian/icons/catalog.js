(() => {
  const poly = (points, tips = [], closed = false, extra = {}) => ({
    t:'poly', p:points.trim().split(/ +/).map(pair=>pair.split(',').map(Number)), closed, tips, ...extra,
  });
  const box = (x,y,w,h,extra={}) => ({t:'rect',x,y,w,h,...extra});
  const ring = (x,y,r,extra={}) => ({t:'circle',x,y,r,...extra});
  const ellipse = (x,y,rx,ry,extra={}) => ({t:'ellipse',x,y,rx,ry,...extra});
  const path = (d,extra={}) => ({t:'path',d,...extra});
  const dot = (x,y,r=1.3,extra={}) => ring(x,y,r,{...extra,fill:true});
  const part = (id,x=0,y=0,scale=1,rotation=0,flip=false) => ({t:'part',id,x,y,scale,rotation,flip});
  const letterPaths = {
    A:'M0 10 3 0 6 10 M1.5 6H4.5',B:'M0 10V0H3Q6 0 6 2.5T3 5H0M3 5Q6 5 6 7.5T3 10H0',
    C:'M6 1Q0-2 0 5T6 9',D:'M0 0H2Q6 0 6 5T2 10H0Z',E:'M6 0H0V10H6 M0 5H5',
    F:'M0 10V0H6 M0 5H5',G:'M6 1Q0-2 0 5T6 10V6H3.5',H:'M0 0V10 M6 0V10 M0 5H6',
    I:'M0 0H6 M3 0V10 M0 10H6',L:'M0 0V10H6',M:'M0 10V0L3 6 6 0V10',N:'M0 10V0L6 10V0',
    O:'M3 0Q0 0 0 5T3 10Q6 10 6 5T3 0Z',P:'M0 10V0H3Q6 0 6 2.5T3 5H0',
    Q:'M3 0Q0 0 0 5T3 10Q6 10 6 5T3 0Z M4 7 6.5 10.5',R:'M0 10V0H3Q6 0 6 2.5T3 5H0M3 5 6 10',
    S:'M6 1.25Q1-2 0 2.65Q0 4 3 5T6 7.5Q6 12 0 8.65',T:'M0 0H6 M3 0V10',U:'M0 0V7Q0 10 3 10T6 7V0',
    V:'M0 0 3 10 6 0',X:'M0 0 6 10 M6 0 0 10',Z:'M0 0H6L0 10H6',
    0:'M3 0Q0 0 0 5T3 10Q6 10 6 5T3 0Z',1:'M0 2 3 0V10 M0 10H6',2:'M0 2Q0 0 3 0Q6 0 6 2.7Q6 4 0 10H6',
    3:'M0 1Q5-2 6 2.5Q6 5 3 5Q6 5 6 7.5Q6 12 0 9',4:'M5 10V0L0 7H6',
    5:'M6 0H0V4Q6 3 6 7Q6 11 0 9',7:'M0 0H6L2 10',8:'M3 5Q0 5 0 2.5T3 0Q6 0 6 2.5T3 5Q0 5 0 7.5T3 10Q6 10 6 7.5T3 5Z',
    6:'M5.5 0.5Q0-2 0 5.5V7.25Q0 10 3 10T6 7Q6 3 0 5',
    9:'M0.5 9.5Q6 12 6 4.5V2.75Q6 0 3 0T0 3Q0 7 6 5',
    '.':'M3 9.9V10.05','/':'M0 10 6 0',
  };
  function glyphText(text,{x=24,y=24,scale=1,spacing=9,weight=.83,tone}={}) {
    return [...text].map((char,i)=>{
      const ox=x+((i-(text.length-1)/2)*spacing-3)*scale;
      const oy=y-5*scale;
      const d=letterPaths[char].replace(/([MLQTHVZ])([^MLQTHVZ]*)/g,(_,command,coords)=>{
        const values=coords.match(/-?\d+(?:\.\d+)?/g)||[];
        return command+values.map((value,j)=>{
          const vertical=command==='V'||(command!=='H'&&j%2===1);
          return Number(value)*scale+(vertical?oy:ox);
        }).join(' ');
      });
      return path(d,{weight,tone});
    });
  }
  const chevron = poly('19,14 29,24 19,34',[1]);
  const check = poly('12.5,24.5 20.4,33.4 35.5,16.5');
  const power = [path('M24.125 11V23 M17.3 15.5A11.625 11.625 0 1 0 30.95 15.5')];
  const wifiBase = [
    path('M9 19.125 Q23.875 6.875 38.75 19.125'),
    path('M13.8 24.5 Q23.875 15.8 33.95 24.5'),
    path('M18.7 29.65 Q23.875 25.05 29.05 29.65'),
    part('wifi_dot'),
  ];
  const lockBody = box(14,22,20,13.5);
  const pin = path('M24 10A10.5 10.5 0 0 1 34.5 20.5C34.5 26.65 29.4 33.1 25.05 37.2Q24 38.15 22.95 37.2C18.6 33.1 13.5 26.65 13.5 20.5A10.5 10.5 0 0 1 24 10Z');
  const triangle = poly('16.5,9.75 39,24 16.5,38.25',[1],true);
  const speaker = poly('8,19.5 15,19.5 23,11.7 23,36.3 15,28.5 8,28.5',[],true);
  const soundNear = path('M28.5 18.6A8.3 8.3 0 0 1 28.5 29.4');
  const soundFar = path('M33.875 13.125A15.5 15.5 0 0 1 33.875 34.875');
  const displayFrame = box(11.5,12.5,25,17.5);
  const headphones = path('M10.625 28V22A13.375 13.375 0 0 1 37.375 22V33.5Q37.375 35.375 35.2 35.375H32.25Q30.25 35.375 30.25 33.4V28Q30.25 26 32.25 26H35.1Q37.375 26 37.375 28 M10.625 28Q10.625 26 12.9 26H15.75Q17.75 26 17.75 28V33.4Q17.75 35.375 15.75 35.375H12.8Q10.625 35.375 10.625 33.5V28');
  const front = [
    path('M9.75 34.375V24Q9.75 22.5 11.4 21.2L14.4 14.7Q15 13.25 17 13.25H31Q33 13.25 33.6 14.7L36.6 21.2Q38 22.5 38 24V34.375H34V31.8H14V34.375Z M11.4 21.2Q24 24.7 36.6 21.2'),
    path('M9.8 18.4H12.7 M35.3 18.4H38'),
  ];
  const sideChassis = [
    path('M5 27V30Q5 31.75 7 31.75H8.5M15.5 31.75H30.5M37.5 31.75H41Q43 31.75 43 30V27'),
    path('M12 23.5 17.75 17.55Q19 16 21.25 16H27.75Q30 16 31.65 17.85L36.5 23.75'),
    ring(12,31.75,3.5),ring(34,31.75,3.5),
  ];
  const hood = poly('5,27 12,23.5');
  const trunk = poly('36.5,23.75 43,27');
  const side = [...sideChassis,hood,trunk];
  const openCarEnd = [
    path('M10 33.8H19 M35.5 32.25Q38 32.25 38 29.75V23.8Q38 20.95 34.85 20.35L31.1 19.6 22 13Q19.9 11.5 17.6 11.5H10'),
    ring(27.2,31.65,4.85),
  ];
  const carTop = path('M15.8 14.8Q16.3 7 24 7Q31.7 7 32.2 14.8L32.5 16.4H34.1L34.75 19.3H32.8V32Q32.8 41 24 41Q15.2 41 15.2 32V19.3H13.25L13.9 16.4H15.5ZM17.2 19.5V32.4Q17.2 39 24 39Q30.8 39 30.8 32.4V19.5Q30.8 15.55 28 15.1Q24 14.4 20 15.1Q17.2 15.55 17.2 19.5ZM18.6 19.5Q18.6 16.95 20.4 16.65Q24 16.1 27.6 16.65Q29.4 16.95 29.4 19.5V32.4Q29.4 37.55 24 37.55Q18.6 37.55 18.6 32.4Z',{fill:true});
  const wheel = [
    ring(24,24.125,12),
    path('M12.35 22.1C16.4 20.9 20.4 23.2 24 23.2S31.6 20.9 35.65 22.1C34.7 26.6 28.5 31.2 24 31.2S13.3 26.6 12.35 22.1Z',{fill:true}),
  ];
  const seat = [
    poly('12.2,11.5 15.4,10.875 16.6,15.45 12.7,16.3',[],true,{fill:true}),
    path('M11.125 19.2Q11.125 18.4 12.1 18.1L15.2 17.6Q16.35 17.45 16.6 18.5L20.5 30.7Q20.8 31.8 19.5 32.3L17.1 33.25Q16.2 33.6 15.8 32.6Q12.3 26.75 11.125 19.2Z',{fill:true}),
    path('M17 35.9C18.8 32 24.8 31.6 27.8 31.6C32 31.6 35.6 32.55 36.8 34.9Q37.7 36.95 35.1 37H18.45Q16.45 37 17 35.9Z',{fill:true}),
  ];
  const heat = (x) => path(`M${x} 33 Q${x-4} 29 ${x} 24 T${x} 15`);
  const bolt = poly('25.7,14.2 18.05,25.65 22.8,25.65 21.85,33.8 29.95,22.4 25.1,22.4',[0,1,3,4],true,{fill:true,fixed:.22});
  const airflow = (x,y,length) => [poly(`${x},${y} ${x+length-.9},${y}`),part('arrow_tip', x+length-30.12,y-24,.68,90)];
  const filledArrowTip = (x,y,rotation=0,scale=1) => part('nav_arrowhead',x-24,y-24,scale,rotation);
  const occupant = [
    dot(33.25,16.9,2.9),
    path('M30.75 21.5Q32.6 21.7 31.95 23.4L29.6 29.2Q29.15 30.35 27.45 30.35H23.1L19.5 37.15Q18.6 38.55 17.2 37.8Q15.9 37.05 16.65 35.55L20.45 28Q20.9 27.1 22.3 27.1H26.9L28.8 22.75Q29.4 21.35 30.75 21.5Z',{fill:true}),
  ];
  const cabin = [part('seat',0,.25,1,0,true)];
  const defogArrow = (x,bottom=35.5) => [path(`M${x-.8} ${bottom}q1.75-2.75 .55-5.5 t.25-6.5`,{weight:.8}),filledArrowTip(x,20.5,0,.42)];
  function fanBlade(angle) {
    const radians = angle * Math.PI / 180;
    const rotate = (x,y) => {
      const a=x-24,b=y-24;
      return `${(24+a*Math.cos(radians)-b*Math.sin(radians)).toFixed(3)} ${(24+a*Math.sin(radians)+b*Math.cos(radians)).toFixed(3)}`;
    };
    return path(`M${rotate(23.4,23.15)}C${rotate(17,22.2)} ${rotate(16.85,14.2)} ${rotate(21.15,11.35)}C${rotate(24.4,9.7)} ${rotate(29.5,12.7)} ${rotate(27.8,16.35)}Q${rotate(25.1,19.35)} ${rotate(24.85,23.15)}Z`,{fill:true});
  }
  const thermometer = path('M19.25 26.9V13A4 4 0 0 1 27.25 13V26.9A7.75 6.7 0 1 1 19.25 26.9Z');
  const masters = [
    ['chevron','折角箭头',[chevron]],
    ['arrow_tip','方向箭头尖端',[poly('16,23 24,15 32,23',[1])]],
    ['nav_arrowhead','导航箭头尖端',[poly('24,24 16.25,35.5 24,34.15 31.75,35.5',[0,1,2,3],true,{fill:true})]],
    ['check','对勾',[check]],
    ['feedback_ring','反馈圆环',[ring(24,24,12)]],
    ['lock_body','锁身',[lockBody]],
    ['pin','地图标记轮廓',[pin]],
    ['navigation_pointer','导航指针',[poly('24,8 36.65,37 24,31.25 11.35,37',[0],true)]],
    ['speaker','扬声器轮廓',[speaker]],
    ['sound_wave','近端音波',[soundNear]],
    ['play_triangle','播放三角',[triangle]],
    ['pause_bar','暂停竖条',[box(21.25,12,5.5,24)]],
    ['transfer_tray','传输托盘',[poly('12.125,27.5 12.125,34.375 35.875,34.375 35.875,27.5')]],
    ['display_frame','屏幕边框',[displayFrame]],
    ['earcups','头戴式耳机外框',[headphones]],
    ['car_front','车辆正视',[...front]],
    ['car_side','车辆侧视',[...side]],
    ['car_side_chassis','侧视车身骨架',sideChassis],
    ['car_open_end','车舱开启半侧轮廓',openCarEnd],
    ['car_top','车辆俯视',[carTop]],
    ['steering_wheel','方向盘',[...wheel]],
    ['seat','座椅轮廓',[...seat]],
    ['bolt','充电闪电',[bolt]],
    ['heat_wave','热流曲线',[heat(24)]],
    ['climate_occupant','空调乘员轮廓',occupant],
    ['plug','充电插头',[path('M14 16.75H34V23.4Q34 26.5 31.75 28.4L27.5 31.3H20.5L16.25 28.4Q14 26.5 14 23.4Z M18.75 10V16.75 M29.25 10V16.75')]],
    ['fan','空调风扇',[fanBlade(0),fanBlade(90),fanBlade(180),fanBlade(270),dot(24,24,2.1)]],
    ['wifi_dot','无线网络底点',[dot(23.875,34.25,1.625)]],
    ['off_slash','关闭状态斜线',[poly('13,13 35,35')]],
  ];
  function battery(level, color, charging = false) {
    return {
      locked:true, normalize:false,
      ...(charging?{knockout:part('bolt',-2,0,1.04)}:{}),
      source:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" stroke="none" fill="none">
        <defs><clipPath id="battery-body"><rect x="6" y="15.5" width="32" height="17" rx="4"/></clipPath>
          ${charging ? '<mask id="battery-cut" maskUnits="userSpaceOnUse" x="5" y="14" width="34" height="20"><rect x="5" y="14" width="34" height="20" fill="white"/><!--charge-bolt--></mask>' : ''}
        </defs><g ${charging ? 'mask="url(#battery-cut)"' : ''} clip-path="url(#battery-body)">
          <rect x="6" y="15.5" width="32" height="17" fill="currentColor" opacity=".28"/>
          <rect x="6" y="15.5" width="${level}" height="17" fill="${color}"/>
        </g><rect x="39.5" y="20.5" width="2.5" height="7" rx="1.1" fill="${level===32?color:'currentColor'}" opacity="${level===32?1:.55}"/>
      </svg>`,
    };
  }
  // Optical placements use half-unit anchors on the 48 px artboard. Paired
  // display variants and volume levels share their base geometry instead.
  const placements = {
    settings:[0,.5],favorite:[0,-.5],heading:[0,.875],roundabout:[0,.25],
    music:[0,1],headphones:[0,2],radio:[0,.5],
    car_side:[0,-1.5],doors:[0,-.5],charge_cable:[0,.5],
    mirror:[0,-1.5],
    bluetooth:[1,0],moon:[1.25,-.5],location_active:[2.25,-2.5],air_quality:[0,1.5],
  };
  const list = [
    ['general','home','主页','home 首页 桌面', [poly('11,21.5 24,10.75 37,21.5 37,36.25 29,36.25 29,25.5 19,25.5 19,36.25 11,36.25',[],true)],{fillLayers:[0]}],
    ['general','search','搜索','search 放大镜 查找', [path('M28.1 28.1A10.04 10.04 0 1 1 13.9 13.9A10.04 10.04 0 0 1 28.1 28.1L37 37')]],
    ['general','apps','应用列表','grid 软件 菜单', [box(13.375,13.375,8.25,8.25),box(26.375,13.375,8.25,8.25),box(13.375,26.375,8.25,8.25),box(26.375,26.375,8.25,8.25)]],
    ['general','settings','系统设置','settings 调节 参数', [poly('20,10.75 28,10.75 29,14.6 32,16.15 35.1,15.15 36.6,20.6 33.9,23.5 34,26 36.6,28.85 34.1,34 30.8,33.05 28.4,34.5 27.4,36.25 20.6,36.25 19.6,34.5 17.2,33.05 13.9,34 11.4,28.85 14,26 14.1,23.5 11.4,20.6 12.9,15.15 16,16.15 19,14.6',[],true),ring(24,23.5,4.4)]],
    ['general','check','确认','check 对 成功', [part('check')]],
    ['general','close','关闭','close 取消 x', [path('M14.5 14.5 33.5 33.5M33.5 14.5 14.5 33.5')]],
    ['general','add','添加','plus 新建 增加', [path('M13 24H35M24 13V35')]],
    ['general','subtract','减小','minus 简化', [poly('13,24 35,24')]],
    ['general','chevron_right','向右展开','chevron 方向 下一项', [part('chevron')]],
    ['general','chevron_left','向左返回','back chevron 方向', [part('chevron',0,0,1,180)]],
    ['general','chevron_up','向上展开','up chevron 方向', [part('chevron',0,0,1,-90)]],
    ['general','chevron_down','向下展开','down chevron 方向', [part('chevron',0,0,1,90)]],
    ['general','arrow_left','向左','arrow left back 方向', [part('arrow_tip',-4.8,0,.8125,-90),poly('12.8,24 35.5,24')]],
    ['general','arrow_right','向右','arrow right forward 方向', [part('arrow_tip',4.8,0,.8125,90),poly('12.5,24 35.2,24')]],
    ['general','clock','时间','clock 时钟', [part('feedback_ring'),poly('24,16 24,24 30,28')]],
    ['general','calendar','日历','calendar 日期', [box(12.5,15,23,21),path('M12.5 21.5H35.5 M18.5 12V15 M29.5 12V15')]],
    ['general','lock','锁定','lock 安全', [part('lock_body'),path('M18.5 22V18a5.5 5.5 0 0 1 11 0v4')],{fillLayers:[0]}],
    ['general','unlock','解锁','unlock 安全', [part('lock_body'),path('M18.5 22V18a5.5 5.5 0 0 1 10.6 -2.05')],{fillLayers:[0]}],
    ['general','power','电源','power 开关 启动', power],
    ['general','user','用户','profile account 账户 个人', [ring(24,16.65,6),path('M12.5 36.75V34Q12.5 26.5 20 26.5H28Q35.5 26.5 35.5 34V36.75Z')]],
    ['general','notification','消息通知','notification 铃铛', [path('M14.25 28.75Q16 26 16 20.5V19.1A8 8 0 0 1 32 19.1V20.5Q32 26 33.75 28.75Q35.1 30.3 32.9 30.3H15.1Q12.9 30.3 14.25 28.75Z M21.75 35.85Q24 38.1 26.25 35.85')]],
    ['general','info','信息','info 提示 帮助', [part('feedback_ring'),dot(24,18),poly('24,23 24,31')]],
    ['general','alert','提醒','alert attention 反馈 提示', [part('feedback_ring'),poly('24,16 24,25'),dot(24,31,1.25)]],
    ['general','favorite','收藏','heart favorite 喜欢', [path('M25.15 35.05Q24 36 22.85 35.05C16.35 30.05 11.375 25.4 11.375 19.6C11.375 13.25 18.45 11.25 22.7 15.55Q24 17 25.3 15.55C29.55 11.25 36.625 13.25 36.625 19.6C36.625 25.4 31.65 30.05 25.15 35.05Z')],{fillLayers:[0]}],
    ['general','download','下载','download 保存 文件', [poly('24,11.125 24,26.7'),part('arrow_tip',0,-4.25,.82,180),part('transfer_tray')],{centerNote:'下载箭头与托盘组合沿用向上的光学偏移。'}],
    ['navigation','location','地图定位点','location pin 标记 兴趣点', [part('pin'),ring(24,21,4)]],
    ['navigation','destination','目的地','flag destination 终点', [poly('13.75,36.875 13.75,11.125 35.9,11.125 31.1,17.9 35.9,24.675 13.75,24.675')]],
    ['navigation','heading','导航指针','navigation compass 方位', [part('navigation_pointer')],{centerNote:'保留导航指针端点朝向的光学校正。'}],
    ['navigation','route','规划路线','route path 行程', [ring(15,13.5,3),ring(33,34.5,3),path('M15 16.5V30A4.5 4.5 0 0 0 24 30V17.5A4.5 4.5 0 0 1 33 17.5V31.5')]],
    ['navigation','recenter','回到当前位置','gps target 定位 十字', [ring(24,24,9),path('M24 9V15 M24 33V39 M9 24H15 M33 24H39'),ring(24,24,3.25)]],
    ['navigation','straight','直行','straight ahead turn 道路 路口', [poly('24,40.25 24,16.2'),filledArrowTip(24,5.375,0,1.09)],{stroke:3}],
    ['navigation','turn_left','左转','turn left 导航 路口', [poly('36.125,39.375 36.125,14.75 21,14.75'),filledArrowTip(10.25,14.75,-90)],{stroke:3}],
    ['navigation','turn_right','右转','turn right 导航 路口', [poly('11.875,39.375 11.875,14.75 27,14.75'),filledArrowTip(37.75,14.75,90)],{stroke:3}],
    ['navigation','u_turn','掉头','u turn 折返', [path('M34.25 40.5V15A7.5 7.5 0 0 0 19.25 15V25.8'),filledArrowTip(19.25,35.75,180)],{stroke:3}],
    ['navigation','roundabout','环岛','roundabout 路口', [path('M22.5 38.75V26.75 M22.5 26.75A8.875 8.875 0 1 1 28.9 12'),path('M22.5 26.75C29.7 26.75 31 21.5 30.25 16.3'),filledArrowTip(29.5,7.125,0,.85)],{stroke:3}],
    ['navigation','map_layers','地图图层','map layers 路况', [poly('24,12.45 36,17.8 24,24 12,17.8',[],true),poly('12,23.55 24,29.75 36,23.55'),poly('12,29.5 24,35.625 36,29.5')]],
    ['navigation','charging_station','充电站','charging station ev 沿途设施', [box(13.25,11.375,21.5,25.25),part('bolt',0,0,.76)]],
    ['navigation','traffic_cone','道路事件','traffic cone 施工 路况', [path('M16.5 37.5L20.8 13Q21.15 11 23 11H25Q26.85 11 27.2 13L31.5 37.5 M19.45 20.5H28.55 M17.85 29H30.15 M10 37.5H37.625')]],
    ['navigation','lane_assist','车道居中','adas lane keep 车道保持', [part('car_top',0,0,.79),poly('12,9 12,39'),poly('36,9 36,39')]],
    ['navigation','cruise','巡航','adas cruise control 定速', [path('M14.25 34.25C7 24 11.25 13.375 24 13.375C36.75 13.375 41 24 33.9 34.25 M29.5 33.15 33.9 34.25 37.5 31'),poly('24,25 28.5,18.3'),dot(24,25,1.75)]],
    ['navigation','lead_vehicle','跟车距离','adas following distance 前车 车距', [part('car_front',0,-7.125,.71),poly('13.125,28.5 34.875,28.5'),poly('18,33.5 30,33.5'),poly('21.25,38.5 26.75,38.5')]],
    ['media','play','播放','play 三角 开始', [part('play_triangle',-.5)],{fillLayers:[0],centerNote:'播放三角沿参照的光学重心向右放置。'}],
    ['media','pause','暂停','pause', [part('pause_bar',-7),part('pause_bar',7)],{fillLayers:[0,1]}],
    ['media','stop','停止','stop 结束', [box(12.5,12.5,23,23)],{fillLayers:[0]}],
    ['media','previous','上一首','previous skip back', [part('play_triangle',5.25,0,.8,0,true),poly('13.25,13.5 13.25,34.5')],{fillLayers:[0],centerNote:'沿用上一首与下一首的对称锚点。'}],
    ['media','next','下一首','next skip forward', [part('play_triangle',-5.25,0,.8),poly('34.75,13.5 34.75,34.5')],{fillLayers:[0],centerNote:'沿用上一首与下一首的对称锚点。'}],
    ['media','volume','高音量','volume speaker 扬声器', [part('speaker',.875),part('sound_wave',.875),soundFar]],
    ['media','volume_low','低音量','volume low speaker 小声', [part('speaker',.875),path('M33.05 21.75Q35.5 24 33.05 26.25')],{centerNote:'按 FAM-01 对齐高、低音量的扬声器主体。'}],
    ['media','volume_off','静音','mute volume off 无声', [part('speaker',.875),path('M28.75 20.5 37.5 27.5 M37.5 20.5 28.75 27.5')],{centerNote:'沿用音量家族的扬声器轮廓与位置。'}],
    ['media','music','音乐','music note 音符', [path('M19.8 31.6V15Q19.8 13.2 22 12.8L34.4 10.125Q37.4 9.5 37.4 12.1V28.5'),ellipse(15.25,32,4.55,4.4),ellipse(32.85,28.5,4.55,4.15)]],
    ['media','video','视频','movie video 播放器', [box(10.125,14,20.25,20),poly('30.375,20.5 37.875,16.375 37.875,31.625 30.375,27.5')]],
    ['media','headphones','耳机','headphones audio 音频', [part('earcups')]],
    ['media','microphone','麦克风','mic voice 录音 语音', [box(19.5,9.5,9,17,{fixed:4}),path('M14 23V24.5A10 9 0 0 0 34 24.5V23 M24 33.5V38.125')]],
    ['media','playlist','播放列表','playlist queue 队列', [poly('11.25,13 36.75,13'),poly('11.25,22.5 36.75,22.5'),poly('11.25,32 19.75,32'),poly('28.5,27 36.6,31.5 28.5,36',[1],true)]],
    ['media','repeat','循环播放','repeat loop 循环', [path('M13 24V19Q13 14.75 18 14.75H35.375 M35 24V29Q35 33.25 30 33.25H12.625'),part('arrow_tip',6.85,-9.25,.45,90),part('arrow_tip',-6.85,9.25,.45,-90)]],
    ['media','equalizer','均衡器','equalizer audio 音效', [path('M11.25 18H15M22 18H36.75M11.25 30H25.5M32.5 30H36.75'),ring(18.5,18,3.5),ring(29,30,3.5)]],
    ['media','radio','收音机','radio fm 电台', [box(9.875,17,28.25,18.75),poly('17.5,17 29.25,11.375'),ring(18.85,26.5,3.5),poly('27.5,23.5 33.5,23.5'),poly('27.5,29.5 33.5,29.5')]],
    ['vehicle','car_front','车辆正视','car front 车头 车身', [part('car_front')]],
    ['vehicle','car_side','车辆侧视','car side 车身', [part('car_side')]],
    ['vehicle','car_top','车辆俯视','car top 车身', [part('car_top')]],
    ['vehicle','steering','方向盘','steering wheel 转向', [part('steering_wheel')]],
    ['vehicle','seat','座椅','seat chair 调节', [part('seat')]],
    ['vehicle','doors','车门','door 车锁', [part('car_top',-.6,0,.93),poly('13.45,21 17,24'),poly('33.2,21 29.65,24')],{centerNote:'开门提示沿用车辆俯视轮廓。'}],
    ['vehicle','trunk','后备厢','trunk 后备箱 尾门', [part('car_open_end',.125),poly('31.225,19.6 35.4,14.2')]],
    ['vehicle','hood','前舱盖','hood frunk 引擎盖 前备箱', [part('car_open_end',0,0,1,0,true),poly('16.9,19.6 12.25,15.25 10,13.1')]],
    ['vehicle','rear_camera','倒车影像','rear camera 摄像头 泊车', [poly('12,34.5 12,16.5 18,16.5 20.5,13.5 27.5,13.5 30,16.5 36,16.5 36,34.5',[],true),ring(24,24.75,5.1)]],
    ['vehicle','surround_view','全景影像','360 surround 车机 泊车', [part('car_top',0,0,.72),poly('10.375,17.75 10.375,10.375 17.5,10.375'),poly('30.5,10.375 37.875,10.375 37.875,17.75'),poly('37.875,30.625 37.875,37.875 30.5,37.875'),poly('17.5,37.875 10.375,37.875 10.375,30.625')]],
    ['vehicle','front_display','前排屏幕','display 仪表 中控', [part('display_frame'),path('M24 30V35.5 M18 35.5H30')]],
    ['vehicle','rear_display','后排屏幕','display entertainment 吸顶', [poly('10.625,29 10.625,12 37.375,12 37.375,29'),part('display_frame',0,7,.83)]],
    ['vehicle','charging','车辆充电','ev bolt 电量 能源', [part('bolt')]],
    ['vehicle','charge_port','充电接口','plug port 插头', [part('plug'),poly('24,31.3 24,38.25')]],
    ['vehicle','charge_cable','充电线缆','plug cable connector 插头 电缆', [part('plug',-.5,-.75),path('M23.5 30.55V33.5Q23.5 37.75 28.5 37.75H34.5')],{centerNote:'线缆主体和插头沿同一轴线。'}],
    ['vehicle','mirror','外后视镜','mirror 折叠 反光镜', [path('M9.2 20.35C14.15 16.9 22.95 16.2 29.55 16.05Q33.65 16 33.65 20.2V30.4Q33.65 33.9 29.65 34.35H15.9Q10.6 34.35 9.85 30.2L8.65 23.75Q8.25 21.65 9.2 20.35Z M39.3 27.5 37.45 35.4')]],
    ['vehicle','tire','车轮','wheel tire 轮胎', [ring(24,24,14),ring(24,24,8),path('M24 16V21 M31 28L27 26 M17 28L21 26')]],
    ['climate','fan','风量','fan 空调 通风', [part('fan')]],
    ['climate','temperature','温度','temperature thermometer 空调 冷暖', [thermometer,dot(23.25,32,1.65),path('M31.5 13.75H35.625 M31.5 20H34')],{centerNote:'温标刻度使外接框轻微向右偏移。'}],
    ['climate','cooling','制冷','snowflake cooling 雪花 冷风', [path('M24 12V36 M13.65 18 34.35 30 M34.35 18 13.65 30')]],
    ['climate','heating','制热','heat 暖风 热', [part('heat_wave',-10),part('heat_wave'),part('heat_wave',10)]],
    ['climate','airflow','气流方向','airflow vent 风向 出风口', [part('climate_occupant',2.25),...airflow(10.75,19.75,17),...airflow(10.75,28.5,10)],{centerNote:'气流箭头对应乘员的面部与脚部。'}],
    ['climate','face_air','左侧吹面','air face 出风', [...cabin,path('M10.75 19Q10.75 14.65 15.75 14.65H20'),part('arrow_tip',-1.6,-9.35,.5,90)],{centerNote:'与吹脚共用座椅轮廓，气流只改变位置。'}],
    ['climate','foot_air','左侧吹脚','air foot 出风', [...cabin,path('M10.75 15Q11.5 21 18 21H20'),part('arrow_tip',-1.6,-3,.5,90)],{centerNote:'与吹面共用座椅轮廓，气流只改变位置。'}],
    ['climate','front_defog','前挡除雾','defog defrost windshield 前窗', [path('M15.25 31.5 9 16.5Q24 8.5 39.5 16.5L33.25 31.5 M15.25 31.5H33.25'),...[17.75,24.25,30.75].flatMap(x=>defogArrow(x))]],
    ['climate','rear_defog','后挡除雾','defog defrost rear 后窗', [box(11.5,13.5,25,16.5),...[17.5,24,30.5].flatMap(x=>defogArrow(x,34.625))]],
    ['climate','recirculation','内循环','recirculation cabin 空气', [part('car_side',0,-1.5,.947),path('M17.2 24.65Q22.55 19.3 29.6 23.25Q32.4 25.25 29 27.6H22.75'),part('arrow_tip',2.5,3.6,.5,-90)]],
    ['climate','fresh_air','外循环','fresh outside 外部换气', [part('car_side',0,-1.5,.947),path('M11 20.75Q18.2 18.25 24.4 22Q27.15 23.55 28.6 25.75'),part('arrow_tip',-.35,2.2,.55,126)]],
    ['climate','seat_heat','座椅加热','seat heating 暖座', [part('seat'),part('heat_wave',-.2,-6.5,.59),part('heat_wave',5.5,-6.5,.59),part('heat_wave',11.2,-6.5,.59)]],
    ['climate','seat_vent','座椅通风','seat vent 座椅风量', [part('seat'),part('fan',5.8,-3.85,.54)]],
    ['climate','humidity','湿度','humidity water 水滴', [path('M23.75 9.625C20.25 15.8 13.375 23.15 13.375 28.1A10.375 10.375 0 0 0 34.125 28.1C34.125 23.15 27.25 15.8 23.75 9.625Z M18.75 29.4Q20 33 23.7 33.5')]],
    ['climate','air_quality','空气质量','air quality pm 空气净化', [path('M11.75 19H28.2A3.8 3.8 0 1 0 24.9 12.9 M11.75 25.5H33.0A3.8 3.8 0 1 1 30.1 32.0 M11.75 32H22.25')]],
    ['climate','system_power','空调开关','climate power 开关', power],
    ['status','wifi','无线网络','wifi wlan 网络 连接', wifiBase,{locked:true}],
    ['status','wifi_off','无线网络关闭','wifi off 断开 网络', [path('M9 19.125Q10.2 18.1 11.4 17.25 M19.3 13.55Q28.7 10.85 38.75 19.125 M13.8 24.5Q15.4 23.1 17 22.15 M25.6 20.25Q29.75 20.95 33.95 24.5 M18.7 29.65Q20.65 28.1 22.65 27.55'),part('wifi_dot'),part('off_slash')],{locked:true}],
    ['status','bluetooth','蓝牙','bluetooth bt 无线', [poly('13.5,16.5 32.85,31.75 23,37.85 23,9.625 32.85,16.25 13.5,31.5',[],false,{fixed:.35})]],
    ['status','signal','移动信号','signal bars 通讯 网络', [poly('11.25,35.75 11.25,30.5'),poly('19.75,35.75 19.75,24.25'),poly('28.25,35.75 28.25,18'),poly('36.75,35.75 36.75,11.75')]],
    ['status','battery','电量较高','battery full 电池 电量', [],battery(32,'currentColor')],
    ['status','battery_low','电量较低','battery low 电池 低电量', [],battery(5.125,'var(--hmi-status-danger,#C62828)')],
    ['status','battery_charging','电池充电','battery charging 电池 闪电', [],battery(32,'var(--hmi-status-positive,#1F9D3A)',true)],
    ['status','sun','日间','sun light 亮度 日间模式', [ring(24,24,6),path('M24 10.5V14 M24 34V37.5 M10.5 24H14 M34 24H37.5 M14.45 14.45 16.8 16.8 M31.2 31.2 33.55 33.55 M33.55 14.45 31.2 16.8 M16.8 31.2 14.45 33.55')]],
    ['status','moon','夜间','moon dark 夜间模式', [path('M34.25 30.05C23.05 32.1 16.25 23.3 18.55 13C12.75 15.05 10.35 21.85 11.65 27.4C13.25 35.5 22.05 38.5 29.2 34.35Q32 32.8 34.25 30.05Z')]],
    ['status','cloud','多云','cloud weather 云 天气', [path('M14.35 35A7 7 0 0 1 12.35 21.3Q14.2 20.75 16.25 20.95C17.05 16.2 21.5 12.875 26.05 12.875C31.2 12.875 35 16.65 36 22.15A6.6 6.6 0 0 1 34.45 35Z')]],
    ['status','location_active','定位已开启','location gps active 状态', [part('navigation_pointer',0,0,1,45)],{centerNote:'与导航指针共用轮廓，使用独立旋转与光学校正。'}],
    ['status','message','新消息','message chat 通知', [poly('12,14 36,14 36,31 25,31 19,35 19,31 12,31',[],true)]],
  ];
  const categories = [
    {id:'general', label:'通用操作'},
    {id:'navigation', label:'导航与驾驶辅助'},
    {id:'maneuver', label:'路口导航指令'},
    {id:'media', label:'媒体与娱乐'},
    {id:'vehicle', label:'车辆控制'},
    {id:'climate', label:'空调与舒适'},
    {id:'status', label:'连接与状态'},
  ];
  // Uniform optical scale, then the horizontal and vertical placement in the 48 px artboard.
  const iconLayouts = {
    general:{
      delete:[1,0,0.5], edit:[0.98,0,0.5], copy:[0.95,0.5,0],
      share:[0.87,1,0], upload:[1,0,1.5], refresh:[0.97,0.5,0],
      open:[0.95,0,0], collapse_fullscreen:[1.18,0,0], filter:[0.9,0,-0.5],
      more:[0.87,0,0], sliders:[0.88,0,0], bell_off:[1.07,0,-0.5],
      phone:[0.95,-1,0], phone_outgoing:[0.9,0,0], phone_incoming:[0.9,0,0],
      phone_end:[0.94,0,-0.5], dialpad:[0.93,0,0], camera:[0.91,0,0.5],
      eye:[0.9,0,0], eye_off:[0.88,0,0], bookmark:[0.97,0,1],
      history:[1,0.5,-0.5], sparkles:[1,-1,0.5], qr_code:[0.95,0,0],
      screen_lock:[0.89,0,-1.5], screen_off:[0.89,0,-1.5], privacy:[0.91,0,0],
      data_collection:[0.93,0,0.5], sos:[1.27,0,0], globe:[0.83,0,0],
      split_screen:[0.88,0,0],
    },
    media:{
      playing:[1,0,0.5], seek_forward_15:[1,1,-1], seek_backward_15:[1,-0.5,-1],
      sound_field:[1.02,0,0], mv:[0.91,0,0], tv:[1,0,2.5],
      hq:[0.91,0,0], gamepad:[1.03,0,-1.5], star:[1.04,0,-0.5],
      headphones_off:[1,0,2], external_speaker:[1.02,0,0], shuffle:[0.87,0,0],
      repeat_one:[0.9,0,0], queue_reverse:[0.91,0,-2.5], lyrics:[1,0.5,-1],
      karaoke:[1,1,1.5], original_vocals:[0.97,-3.5,-0.5], singing_score:[1.03,2,0.5],
      usb:[0.96,0,0.5], sleep_timer:[0.92,0,1], podcast:[1,0,0.5],
      favorite_list:[0.97,-0.5,-0.5], audiobook:[0.94,0,0], phone_projection:[1,-0.5,-1],
      subtitles:[0.88,0,0], live_broadcast:[0.9,0,0], subscribe:[0.88,0,-2],
    },
    status:{
      signal_5g:[1,1,0.5], network_4g:[1.53,0,0], network_5g:[1.53,0,0],
      no_signal:[1,0,-0.5], bluetooth_audio:[0.95,0.5,0], bluetooth_off:[0.93,0,0],
      danger:[0.98,0,0.5], favorite:[0.97,-1.5,-1], turn_left:[1,-0.5,0],
      turn_right:[1,0.5,0],
    },
    navigation:{
      search_nearby:[0.88,0,0], way_point:[1.08,0,0], city_along_route:[0.94,0,1],
      search_along_route:[0.88,-1,-2], follow_route:[0.96,0.5,-1.5], highway_preferred:[1,0,-1],
      keep_head_up:[0.94,0,1.5], traffic_light:[0.92,0,0], speed_camera:[0.93,-0.5,1.5],
      charging_layer:[0.92,0,1], service_area:[1,0,-2], parking:[0.8,0,0],
      parking_area:[0.92,0,0], parking_reserved:[0.96,0,1], parking_mechanical:[0.97,-1,-0.5],
      toilet:[0.85,0,0.5], workplace:[1,0.5,0.5], toll_fee:[0.92,0,0],
      restaurant:[0.96,0,0.5], weather_cloudy:[0.97,-0.5,0.5], weather_cloudy_color:[0.97,-0.5,0.5],
      weather_overcast:[0.9,-0.5,0], weather_overcast_color:[0.9,-0.5,0], weather_partly_cloudy:[0.86,-1,1.5],
      weather_partly_cloudy_color:[0.86,-1,1.5], weather_rain:[0.93,0.5,-1], weather_rain_color:[0.93,0.5,-1],
      weather_snow:[0.93,0.5,-1.5], weather_snow_color:[0.93,0.5,-1.5], weather_fog:[0.92,0.5,-1.5],
      weather_fog_color:[0.92,0.5,-1.5], weather_thunderstorm:[1,0,-0.5], weather_thunderstorm_color:[1,0,-0.5],
      lane_departure_warning:[0.92,0.5,-0.5], lane_change_left:[0.94,0,-0.5], lane_change_right:[0.94,0,-0.5],
      forward_collision_warning:[0.75,2,1.5], obstacle_collision_warning:[0.87,0.5,3], aeb:[0.73,-2,2],
      front_cross_traffic_alert:[1.08,0,-2], blind_spot:[0.84,0,-1.5], rear_camera_detection:[0.84,0.5,-4],
      traffic_sign_recognition:[0.93,0,0], driver_monitor:[0.93,0,0], speed_limiter:[1.02,0,0.5],
      gas_station:[0.85,0,0], rear_cross_traffic_alert:[1.06,0,2], noa:[0.99,1.5,-1],
      hands_on_wheel:[0.93,0,-0.5], zoom_in:[1.06,0,0.5], zoom_out:[1.06,0,0.5],
      view_3d:[0.87,0,0], view_2d:[0.9,0,0], report:[0.97,0,-1],
      voice_mute:[0.92,0,0.5], north_compact:[1.06,0,0.5], pron:[0.89,0,-1.5],
      along:[1.02,0,0], tollgate:[0.95,1,0], avoid_toll:[1,-3,-1.5],
      avoid_highway:[0.97,-1,-1], nav_line:[1.03,-3,-2], energy_line:[1.15,0,0],
      lights_line:[1.02,0,-1], service_line:[0.98,0,0],
    },
    maneuver:{
      left_back:[1.03,1.5,-1], right_back:[0.97,-1.5,-1], left_front:[1.03,2.5,-0.5],
      right_front:[1.03,-2.5,-0.5], back_right:[1.03,-0.5,0], branch_left_straight:[1,0,-0.5],
      branch_right_straight:[1,0.5,-0.5], branch_left:[1,-0.5,0], branch_right:[1,1,0],
      branch_center:[0.97,0,-0.5], lf_notl:[1.03,3,-0.5], rf_notr:[1.03,-3,-0.5],
      lb_notback:[1.02,0,0], left_side:[1.03,0,-0.5], left_side_ic:[1,3.5,0],
      left_side_main:[1,1.5,-0.5], left_side_main_2:[1,1.5,-0.5], right_side:[1.03,0,-0.5],
      right_side_ic:[1,-3.5,0], right_side_main:[1,-1.5,-0.5], right_side_main_2:[1,-1,-0.5],
      lb_2branch_left:[0.93,2.5,0], lb_2branch_right:[0.96,1.5,0], lb_3branch_left:[0.93,2,0.5],
      lb_3branch_center:[0.98,2.5,0], lb_3branch_right:[0.96,2,0.5], left_2branch_left:[1.02,1.5,0],
      left_2branch_right:[1,1.5,-0.5], left_3branch_left:[1,2.5,0.5], left_3branch_center:[1.02,1.5,0],
      left_3branch_right:[1,2.5,-0.5], lf_2branch_left:[1,5,0.5], lf_2branch_right:[1,6,-0.5],
      lf_3branch_left:[1,4.5,0.5], lf_3branch_center:[1,6,1], lf_3branch_right:[1,5.5,0],
      rb_2branch_right:[0.93,-2,0], rb_3branch_left:[0.96,-1.5,0.5], rb_3branch_center:[1,-2.5,0],
      rb_3branch_right:[0.93,-2,0.5], right_2branch_left:[1,-1.5,-0.5], right_2branch_right:[1.02,-1.5,0],
      right_3branch_left:[1,-2.5,-0.5], right_3branch_center:[1.02,-1.5,0], right_3branch_right:[1,-2.5,0.5],
      rf_2branch_left:[1,-5.5,-0.5], rf_2branch_right:[1,-4.5,0.5], rf_3branch_left:[1,-5.5,0],
      rf_3branch_center:[1,-6,1], rf_3branch_right:[1,-4.5,0.5], ring_front:[0.97,0,0.5],
      ring_left:[1,3.5,-2], ring_right:[1,-4.5,-1.5], ring_leftfront:[1.06,1.5,-1],
      ring_rightfront:[1.06,-1.5,-1], ring_leftback:[1.06,2,-2], ring_rightback:[1.06,-2,-2],
      ring_turnback:[0.96,0,0],
    },
    vehicle:{
      mirror_fold:[0.96,-1,2], seat_position:[1,-1,-0.5], ambient_light:[1,0,1.5],
      interior_light:[0.95,0,-2], fragrance:[0.88,0,0.5], card_key:[0.93,0,0],
      phone_key:[0.9,0,0], find_car:[1.03,0,0.5], sentry:[0.83,0,0],
      dashcam:[0.89,0,0], fast_charge:[1.02,1.5,0], wireless_charging:[0.82,0,0],
      schedule_charge:[0.89,0,1], eco:[1.12,1,0], sport:[0.96,0,-0.5],
      snow:[0.85,0,0], comfort:[0.88,0,-0.5], track:[0.87,-0.5,-1],
      range:[0.86,-0.5,0], custom:[0.78,-0.5,-0.5], normal:[0.81,0,0],
      camping:[1.03,0,1], nap:[0.8,0.5,0], pet:[0.91,0,0],
      wash:[0.92,0,-0.5], care:[0.94,0,0], parking_brake:[0.95,0,0],
      auto_hold:[0.95,0,0], tire_pressure:[0.89,0,-1], position_light:[0.94,0,0],
      drl:[0.87,0.5,0], low_beam:[0.87,0,0], high_beam:[0.88,0.5,0],
      auto_headlight:[0.87,0,0], auto_high_beam:[0.88,0.5,0], front_fog:[0.9,0.5,0],
      rear_fog:[0.9,-0.5,0], headlight_leveling:[0.94,0,0], wiper:[1,0,0.5],
      auto_wiper:[1,0,0.5], rear_wiper:[0.94,0,0], air_auto:[0.97,0,0.5],
      pm25:[1.03,-0.5,-1.5], screen_clean:[1,0,0.5], window:[0.95,-1.5,-0.5],
      driver_profile:[0.87,0,0], glovebox:[0.92,0,-1], child_lock:[1.05,0,0.5],
      charge_limit:[0.91,-0.5,-0.5], parking_route_learning:[0.88,-1.5,0], parking_exit:[0.89,0,0],
      seatbelt:[0.95,0,0.5], hazard:[0.92,0,0.5], turn_left:[1,-0.5,0],
      turn_right:[1,0.5,0], mirror_heat:[0.97,0,0], powertrain_fault:[0.96,0.5,0.5],
      esc:[0.94,0.5,-1], esc_off:[1,0.5,-1], washer_fluid:[0.84,0,-0.5],
      hill_descent:[1.12,1,-4.5], check_engine:[0.75,0,-0.5], oil_pressure:[1,0.5,-0.5],
      coolant_temp:[0.88,0,1], fuel_low:[0.9,1,0], window_lock:[0.98,-1.5,-2],
      rear_display_lock:[0.95,-0.5,0], airbag:[0.95,1,-1], steering_adjust:[0.93,0,0],
      sunroof:[0.97,0,-0.5], sunshade:[0.98,0,0], passenger_airbag_off:[0.93,1,0.5],
      battery_preconditioning:[1.03,-0.5,0], energy_stats:[0.93,-0.5,-0.5], trip_distance:[0.97,0,0],
      regen_braking:[1,-0.5,1.5], v2l:[0.92,0.5,0], power_outlet:[0.88,0,0],
      tow_mode:[0.96,0.5,0.5], off_road:[1.02,0,-0.5], remote_parking:[0.95,-2,0],
      isofix:[1,0.5,-1.5], air_suspension:[1,0,-1], battery_temp:[0.97,-1,2.5],
      ev_ready:[1.24,0,-1], power_steering_fault:[0.96,1,0], brake_pad_wear:[0.95,0,0],
    },
    climate:{
      left_defrost:[0.95,3,-0.5], right_face:[0.92,0.5,0], right_foot:[0.95,0.5,-0.5],
      pm25_status:[1,0,-0.5], pm25_good:[1,0,-0.5], pm25_light:[1,0,-0.5],
      pm25_moderate:[1,0,-0.5], pm25_heavy:[1,0,-0.5], pm25_severe:[1,0,-0.5],
      interior_temperature:[0.95,0.5,0], exterior_temperature:[1,0,-0.5], temperature_difference:[0.91,0,-0.5],
      temp_sync:[0.95,0,-0.5], ion:[1,-1,1], remote:[0.92,-0.5,0],
      fan_swing:[0.97,0,-0.5], steering_heat:[0.91,0,-0.5], airflow_feet:[1.08,1,-3],
      airflow_face:[1,-2.5,-1.5], airflow_windshield:[1.03,1.5,0], airflow_windshield_feet:[1.03,1.5,0],
      rear_ac_manual:[0.99,-1,0], max_defrost:[0.87,0,0.5], climate_off:[1.03,0,-1],
      ac:[1,0,0.5],
    },
  };
  const catalog = {
    categories,
    parts:new Map(masters.map(([id,name,shapes])=>[id,{id,name,shapes,category:'part'}])),
    icons:list.map(([category,id,name,tags,shapes,options]) => ({category,id,name,tags,shapes,offset:placements[id],...options})),
  };
  catalog.extend = build => build({
    poly,box,ring,ellipse,path,dot,part,battery,glyphText,
    component(id,name,shapes) {
      if (catalog.parts.has(id)) throw Error(`重复部件 ${id}`);
      catalog.parts.set(id,{id,name,shapes,category:'part'});
    },
    group(category,rows) {
      catalog.icons.push(...rows.map(([id,name,shapes,tags='',options])=>{
        const layout = iconLayouts[category]?.[id];
        return {id,category,name,shapes,tags,...(layout?{layoutScale:layout[0],offset:layout.slice(1)}:{}),...options};
      }));
    },
  });
  window.HmiCatalog = catalog;
})();
