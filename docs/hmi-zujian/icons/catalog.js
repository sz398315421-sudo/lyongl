(() => {
  const poly = (points, tips = [], closed = false, extra = {}) => ({
    t:'poly', p:points.trim().split(/ +/).map(pair=>pair.split(',').map(Number)), closed, tips, ...extra,
  });
  const box = (x,y,w,h,extra={}) => ({t:'rect',x,y,w,h,...extra});
  const ring = (x,y,r,extra={}) => ({t:'circle',x,y,r,...extra});
  const ellipse = (x,y,rx,ry,extra={}) => ({t:'ellipse',x,y,rx,ry,...extra});
  const path = (d,extra={}) => ({t:'path',d,...extra});
  const dot = (x,y,r=1.3) => ring(x,y,r,{fill:true});
  const part = (id,x=0,y=0,scale=1,rotation=0,flip=false) => ({t:'part',id,x,y,scale,rotation,flip});
  const chevron = poly('18,10 30,24 18,38',[1]);
  const check = poly('10,24 20,34 38,14');
  const power = [poly('24,8 24,20'),path('M15 12.5 A14.5 14.5 0 1 0 33 12.5')];
  const wifiBase = [
    path('M8 18.5 Q24 5.5 40 18.5'),
    path('M13 24.5 Q24 15.5 35 24.5'),
    path('M18 30.5 Q24 25.5 30 30.5'),
    part('wifi_dot'),
  ];
  const lockBody = box(12,22,24,17);
  const pin = path('M24 39 C22 38 13 29 13 21 A11 11 0 0 1 35 21 C35 29 26 38 24 39Z');
  const triangle = poly('14,10 36,24 14,38',[],true);
  const speaker = poly('8,19 14,19 22,12 22,36 14,29 8,29',[],true);
  const soundNear = path('M28 18 Q39 24 28 30');
  const soundFar = path('M33 12 Q45 24 33 36');
  const displayFrame = box(8,13,32,22);
  const front = [
    path('M8.5 30V24Q8.5 22 11 20.5L14.2 14.8Q15.6 12 19 12H29Q32.4 12 33.8 14.8L37 20.5Q39.5 22 39.5 24V30Q39.5 32 37 32H11Q8.5 32 8.5 30Z M11 20.5H37 M11 32V36H15 M37 32V36H33'),
    path('M13.2 26 17.3 27 M34.8 26 30.7 27 M21.5 28H26.5'),
  ];
  const side = [
    poly('6,30 6,25 12,23 18,17 29,17 36,23 41,25 42,30 36,30'),
    poly('14,30 27,30'),ring(10,31,3),ring(32,31,3),poly('20,21 28,21 32,25'),
  ];
  const carTop = path('M17 14Q18 8.5 24 8.5Q30 8.5 31 14L32 17H34L34.5 20H32.5V31Q32 39.5 24 39.5Q16 39.5 15.5 31V20H13.5L14 17H16ZM18.8 18Q24 15.8 29.2 18L28.2 21.6Q24 20.4 19.8 21.6ZM19.8 28.8Q24 30 28.2 28.8L29 32.3Q24 34.4 19 32.3Z',{fill:true});
  const wheel = [ring(24,24,14.5),path('M9.7 21.8Q15.8 19.1 20 21L24 23.5 28 21Q32.2 19.1 38.3 21.8 M16 20.4L21.2 28.2Q22 29.5 22 32V38.3 M32 20.4L26.8 28.2Q26 29.5 26 32V38.3')];
  const seat = [
    path('M11.5 13A2.8 2.8 0 0 1 17 12L21.2 27Q21.8 29 24 29H34.4A3 3 0 0 1 34.4 35H22.8Q17.9 35 16.5 30.5Z'),
    path('M19.5 10.5 20.6 14.4 M25.2 40H33.5'),
  ];
  const heat = (x) => path(`M${x} 36 Q${x-5} 31 ${x} 25 T${x} 14`);
  const bolt = poly('26,8 13,26 22,26 21,40 35,21 25,21',[],true);
  function fanBlade(angle) {
    const radians = angle * Math.PI / 180;
    const rotate = (x,y) => {
      const a=x-24,b=y-24;
      return `${(24+a*Math.cos(radians)-b*Math.sin(radians)).toFixed(3)} ${(24+a*Math.sin(radians)+b*Math.cos(radians)).toFixed(3)}`;
    };
    return path(`M${rotate(22.4,19.5)}C${rotate(17,17.2)} ${rotate(17.3,9.2)} ${rotate(24.5,9.2)}C${rotate(31.2,9.2)} ${rotate(31.2,17)} ${rotate(26.3,20.1)}Q${rotate(24.6,18.8)} ${rotate(22.4,19.5)}Z`,{fill:true});
  }
  const thermometer = path('M21 28 V13 A3 3 0 0 1 27 13 V28 A7 7 0 1 1 21 28Z M24 23 V33');
  const masters = [
    ['chevron','折角箭头',[chevron]],
    ['arrow_tip','方向箭头尖端',[poly('16,23 24,15 32,23',[1])]],
    ['check','对勾',[check]],
    ['feedback_ring','反馈圆环',[ring(24,24,14)]],
    ['lock_body','锁身',[lockBody]],
    ['pin','地图标记轮廓',[pin]],
    ['speaker','扬声器轮廓',[speaker]],
    ['sound_wave','近端音波',[soundNear]],
    ['play_triangle','播放三角',[triangle]],
    ['display_frame','屏幕边框',[displayFrame]],
    ['car_front','车辆正视',[...front]],
    ['car_side','车辆侧视',[...side]],
    ['car_top','车辆俯视',[carTop]],
    ['steering_wheel','方向盘',[...wheel]],
    ['seat','座椅轮廓',[...seat]],
    ['bolt','充电闪电',[bolt]],
    ['heat_wave','热流曲线',[heat(24)]],
    ['plug','充电插头',[poly('15,16 33,16 33,25 27,31 21,31 15,25',[],true),poly('19,9 19,16'),poly('29,9 29,16')]],
    ['fan','空调风扇',[fanBlade(0),fanBlade(120),fanBlade(240),dot(24,24,2.5)]],
    ['wifi_dot','无线网络底点',[dot(24,35.5,1.65)]],
    ['off_slash','关闭状态斜线',[poly('13,13 35,35')]],
  ];
  function battery(level, color, charging = false) {
    return {
      locked:true, normalize:false,
      source:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" stroke="none" fill="none">
        <defs><clipPath id="battery-body"><rect x="5.75" y="15.5" width="32" height="17" rx="4"/></clipPath>
          ${charging ? '<mask id="battery-cut" maskUnits="userSpaceOnUse" x="5" y="14" width="34" height="20"><rect x="5" y="14" width="34" height="20" fill="white"/><path d="M22.7 17.8L17.8 24.8H21.4L20.8 30.2L26 23.1H22.2Z" fill="black" stroke="black" stroke-width=".8" stroke-linejoin="round"/></mask>' : ''}
        </defs><g ${charging ? 'mask="url(#battery-cut)"' : ''} clip-path="url(#battery-body)">
          <rect x="5.75" y="15.5" width="32" height="17" fill="currentColor" opacity=".28"/>
          <rect x="5.75" y="15.5" width="${level}" height="17" fill="${color}"/>
        </g><rect x="40" y="20.5" width="2.5" height="7" rx="1.1" fill="currentColor" opacity=".55"/>
      </svg>`,
    };
  }
  // Optical placements use half-unit anchors on the 48 px artboard. Paired
  // display variants and volume levels share their base geometry instead.
  const placements = {
    home:[0,.5],settings:[0,.5],calendar:[0,1],power:[0,1],favorite:[0,-.5],
    destination:[1.5,0],heading:[0,1],turn_left:[0,1],turn_right:[0,1],u_turn:[3.5,1.5],
    roundabout:[-2,-1.5],map_layers:[0,-1],cruise:[0,1],lead_vehicle:[0,1],
    previous:[2,0],next:[-2,0],music:[1.5,2],headphones:[0,1.5],radio:[0,1.5],
    car_side:[0,-1.5],seat:[-.5,-.5],doors:[-.5,-1.5],hood:[0,-1.5],charge_cable:[0,1],
    rear_camera:[0,2.5],mirror:[-1,-2],fan:[0,2],temperature:[0,-1.5],
    heating:[0,-1],airflow:[1,0],face_air:[1,0],fresh_air:[0,1.5],
    seat_heat:[-.5,-.5],seat_vent:[-.5,-.5],
    bluetooth:[1,0],moon:[1.5,-.5],
  };
  const list = [
    ['general','home','主页','home 首页 桌面', [poly('9,22 24,10 39,22 39,36 29,36 29,29 19,29 19,36 9,36',[],true)]],
    ['general','search','搜索','search 放大镜 查找', [ring(21,21,10),poly('29,29 37,37')]],
    ['general','apps','应用列表','grid 软件 菜单', [box(10,10,11,11),box(27,10,11,11),box(10,27,11,11),box(27,27,11,11)]],
    ['general','settings','系统设置','settings 调节 参数', [poly('19,9 29,9 31,14 37,17 39,24 36,28 35,34 29,38 24,36 19,38 13,34 12,28 9,24 11,17 17,14',[],true),ring(24,24,5.5)]],
    ['general','check','确认','check 对 成功', [part('check')]],
    ['general','close','关闭','close 取消 x', [poly('13,13 35,35'),poly('35,13 13,35')]],
    ['general','add','添加','plus 新建 增加', [poly('10,24 38,24'),poly('24,10 24,38')]],
    ['general','subtract','减小','minus 简化', [poly('9,24 39,24')]],
    ['general','chevron_right','向右展开','chevron 方向 下一项', [part('chevron')]],
    ['general','chevron_left','向左返回','back chevron 方向', [part('chevron',0,0,1,180)]],
    ['general','chevron_up','向上展开','up chevron 方向', [part('chevron',0,0,1,-90)]],
    ['general','chevron_down','向下展开','down chevron 方向', [part('chevron',0,0,1,90)]],
    ['general','arrow_left','向左','arrow left back 方向', [part('arrow_tip',-5,0,1,-90),poly('11,24 38,24')]],
    ['general','arrow_right','向右','arrow right forward 方向', [part('arrow_tip',5,0,1,90),poly('10,24 37,24')]],
    ['general','clock','时间','clock 时钟', [part('feedback_ring'),poly('24,16 24,24 30,28')]],
    ['general','calendar','日历','calendar 日期', [box(10,13,28,25),poly('11,20 37,20'),poly('17,8 17,15'),poly('31,8 31,15'),dot(19,27),dot(29,27),dot(19,32),dot(29,32)]],
    ['general','lock','锁定','lock 安全', [part('lock_body'),path('M17 22V16a7 7 0 0 1 14 0v6'),poly('24,28 24,33')]],
    ['general','unlock','解锁','unlock 安全', [part('lock_body'),path('M17 22V16a7 7 0 0 1 14 0'),poly('24,28 24,33')]],
    ['general','power','电源','power 开关 启动', power],
    ['general','user','用户','profile account 账户 个人', [ring(24,16,6),path('M10 37 V36 C10 25 38 25 38 36 V37Z')]],
    ['general','notification','消息通知','notification 铃铛', [path('M10 32 Q15 29 15 22 V19 A9 9 0 0 1 33 19 V22 Q33 29 38 32Z M20 37 Q24 41 28 37')]],
    ['general','info','信息','info 提示 帮助', [part('feedback_ring'),dot(24,18),poly('24,23 24,31')]],
    ['general','alert','提醒','alert attention 反馈 提示', [part('feedback_ring'),poly('24,16 24,25'),dot(24,31,1.25)]],
    ['general','favorite','收藏','heart favorite 喜欢', [path('M24 37.5 C20 34 8.5 27 8.5 18.9 C8.5 11.7 18.5 8.5 24 16 C29.5 8.5 39.5 11.7 39.5 18.9 C39.5 27 28 34 24 37.5Z')]],
    ['general','download','下载','download 保存 文件', [poly('24,9 24,32'),part('arrow_tip',0,-3,1,180),poly('9,29 9,38 39,38 39,29')]],
    ['navigation','location','地图定位点','location pin 标记 兴趣点', [part('pin'),ring(24,21,4)]],
    ['navigation','destination','目的地','flag destination 终点', [poly('12,38 12,10 35,10 30,17 35,24 18,24',[3])]],
    ['navigation','heading','导航指针','navigation compass 方位', [poly('24,8 39,38 24,31 9,38',[0],true)]],
    ['navigation','route','规划路线','route path 行程', [ring(13,35,3),ring(35,13,3),path('M16 35 H31 A5.5 5.5 0 0 0 31 24 H17 A5.5 5.5 0 0 1 17 13 H32')]],
    ['navigation','recenter','回到当前位置','gps target 定位 十字', [ring(24,24,11),ring(24,24,4),poly('24,7 24,13'),poly('24,35 24,41'),poly('7,24 13,24'),poly('35,24 41,24')]],
    ['navigation','straight','直行','straight ahead turn 道路 路口', [poly('24,37 24,12'),part('arrow_tip',0,-4)],{stroke:3}],
    ['navigation','turn_left','左转','turn left 导航 路口', [poly('35,37 35,17 13,17'),part('arrow_tip',-3,-7,1,-90)],{stroke:3}],
    ['navigation','turn_right','右转','turn right 导航 路口', [poly('13,37 13,17 35,17'),part('arrow_tip',3,-7,1,90)],{stroke:3}],
    ['navigation','u_turn','掉头','u turn 折返', [path('M34 36V19A10 10 0 0 0 14 19V28'),part('arrow_tip',-10,-4,1,180)],{stroke:3}],
    ['navigation','roundabout','环岛','roundabout 路口', [path('M24 39 V34 A11 11 0 1 1 34 24 H40'),poly('35,19 40,24 35,29',[1])]],
    ['navigation','map_layers','地图图层','map layers 路况', [poly('24,9 41,18 24,27 7,18',[],true),poly('7,25 24,34 41,25'),poly('7,32 24,41 41,32')]],
    ['navigation','charging_station','充电站','charging station ev 沿途设施', [box(9,10,18,28),part('bolt',-6,0,.43),path('M32 23 H34 Q36 23 36 27 V33 Q36 36 40 36 M37 12 L40 17 V21')]],
    ['navigation','traffic_cone','道路事件','traffic cone 施工 路况', [poly('12,36 19,13 28,13 36,36',[],true),poly('18,22 30,22'),poly('16,29 32,29')]],
    ['navigation','lane_assist','车道居中','adas lane keep 车道保持', [part('car_top',0,0,.86),poly('13,9 7,39'),poly('35,9 41,39')]],
    ['navigation','cruise','巡航','adas cruise control 定速', [path('M12 35 A15 15 0 1 1 36 35'),poly('24,25 30,17'),poly('15,31 17,29'),poly('31,29 33,31')]],
    ['navigation','lead_vehicle','跟车距离','adas following distance 前车 车距', [part('car_front',0,-9,.63),poly('15,27 33,27'),poly('12,33 36,33'),poly('9,39 39,39')]],
    ['media','play','播放','play 三角 开始', [part('play_triangle')]],
    ['media','pause','暂停','pause', [box(13,10,7,28),box(28,10,7,28)]],
    ['media','stop','停止','stop 结束', [box(11,11,26,26)]],
    ['media','previous','上一首','previous skip back', [part('play_triangle',2,0,.85,0,true),poly('10,11 10,37')]],
    ['media','next','下一首','next skip forward', [part('play_triangle',-2,0,.85),poly('38,11 38,37')]],
    ['media','volume','高音量','volume speaker 扬声器', [part('speaker'),part('sound_wave'),soundFar]],
    ['media','volume_low','低音量','volume low speaker 小声', [part('speaker'),part('sound_wave')],{centerNote:'保留音量家族的扬声器位置，按 EXC-08 复核。'}],
    ['media','volume_off','静音','mute volume off 无声', [part('speaker'),poly('29,19 39,29'),poly('39,19 29,29')]],
    ['media','music','音乐','music note 音符', [path('M18 32 V13 L35 9 V27 M18 18 L35 14'),ellipse(13.5,33,4.5,3,{fill:true}),ellipse(30.5,28,4.5,3,{fill:true})]],
    ['media','video','视频','movie video 播放器', [part('display_frame'),part('play_triangle',0,0,.44)]],
    ['media','headphones','耳机','headphones audio 音频', [path('M10 25 V22 A14 14 0 0 1 38 22 V25'),box(9,26,7,11),box(32,26,7,11)]],
    ['media','microphone','麦克风','mic voice 录音 语音', [box(19,9,10,20,{fixed:4}),path('M13 24 V26 A11 9.5 0 0 0 35 26 V24 M24 36V40 M18 40H30')]],
    ['media','playlist','播放列表','playlist queue 队列', [poly('9,12 31,12'),poly('9,19 31,19'),poly('9,26 21,26'),poly('9,33 21,33'),poly('29,25 40,31 29,37',[],true)]],
    ['media','repeat','循环播放','repeat loop 循环', [path('M12 20V19 Q12 14 18 14 H35 M36 28 V29 Q36 34 30 34 H13'),poly('30,9 36,14 30,19',[1]),poly('18,29 12,34 18,39',[1])]],
    ['media','equalizer','均衡器','equalizer audio 音效', [poly('12,15 12,21'),poly('12,29 12,35'),ring(12,25,4),poly('24,10 24,14'),poly('24,22 24,35'),ring(24,18,4),poly('36,15 36,26'),poly('36,34 36,38'),ring(36,30,4)]],
    ['media','radio','收音机','radio fm 电台', [box(9,16,30,22),poly('13,11 34,7'),ring(17,27,4),poly('26,24 34,24'),poly('26,30 34,30')]],
    ['vehicle','car_front','车辆正视','car front 车头 车身', [part('car_front')]],
    ['vehicle','car_side','车辆侧视','car side 车身', [part('car_side')]],
    ['vehicle','car_top','车辆俯视','car top 车身', [part('car_top')]],
    ['vehicle','steering','方向盘','steering wheel 转向', [part('steering_wheel')]],
    ['vehicle','seat','座椅','seat chair 调节', [part('seat')]],
    ['vehicle','doors','车门','door 车锁', [poly('11,34 11,25 20,13 34,13 38,19 38,34 31,38 15,38',[],true),poly('17,24 22,17 32,17 35,24',[],true),poly('30,29 34,29')]],
    ['vehicle','trunk','后备厢','trunk 后备箱 尾门', [poly('10,31 10,38 38,38 38,31 33,29 30,24 16,24 13,29',[],true),poly('16,24 19,10 33,10'),poly('31,20 35,14 39,20',[1])]],
    ['vehicle','hood','前舱盖','hood frunk 引擎盖 前备箱', [poly('6,34 6,30 12,28 18,21 28,21 36,28 42,30 42,34 37,34'),ring(13,34,3),ring(34,34,3),poly('16,34 31,34'),poly('28,21 36,14 41,14')]],
    ['vehicle','rear_camera','倒车影像','rear camera 摄像头 泊车', [box(9,13,30,22),ring(24,24,6),poly('18,8 30,8'),dot(33,18,1)]],
    ['vehicle','surround_view','全景影像','360 surround 车机 泊车', [part('car_top'),poly('8.5,17 8.5,8.5 17,8.5'),poly('31,8.5 39.5,8.5 39.5,17'),poly('39.5,31 39.5,39.5 31,39.5'),poly('17,39.5 8.5,39.5 8.5,31')]],
    ['vehicle','front_display','前排屏幕','display 仪表 中控', [part('display_frame'),poly('24,35 24,40'),poly('17,40 31,40')],{centerNote:'为对齐前后排屏幕主体，底部支架产生纵向偏移，按 FAM-01 复核。'}],
    ['vehicle','rear_display','后排屏幕','display entertainment 吸顶', [part('display_frame'),poly('24,8 24,13'),poly('17,8 31,8')],{centerNote:'为对齐前后排屏幕主体，顶部吊架产生纵向偏移，按 FAM-01 复核。'}],
    ['vehicle','charging','车辆充电','ev bolt 电量 能源', [part('bolt')]],
    ['vehicle','charge_port','充电接口','plug port 插头', [part('plug'),poly('24,31 24,39')]],
    ['vehicle','charge_cable','充电线缆','plug cable connector 插头 电缆', [part('plug',-2,-1),path('M22 30V33.5Q22 38 27 38H35')]],
    ['vehicle','mirror','外后视镜','mirror 折叠 反光镜', [poly('10,19 14,14 36,14 39,18 38,29 33,33 17,33 9,27',[],true),poly('34,33 36,38 41,38')]],
    ['vehicle','tire','车轮','wheel tire 轮胎', [ring(24,24,14),ring(24,24,8),path('M24 16V21 M31 28L27 26 M17 28L21 26')]],
    ['climate','fan','风量','fan 空调 通风', [part('fan')]],
    ['climate','temperature','温度','temperature thermometer 空调 冷暖', [thermometer]],
    ['climate','cooling','制冷','snowflake cooling 雪花 冷风', [poly('24,8 24,40'),poly('10,16 38,32'),poly('38,16 10,32'),poly('19,11 24,15 29,11'),poly('19,37 24,33 29,37')]],
    ['climate','heating','制热','heat 暖风 热', [part('heat_wave',-10),part('heat_wave'),part('heat_wave',10)]],
    ['climate','airflow','气流方向','airflow vent 风向 出风口', [poly('9,14 37,14'),poly('31,9 38,14 31,19',[1]),poly('9,24 31,24'),poly('25,19 32,24 25,29',[1]),poly('9,34 37,34'),poly('31,29 38,34 31,39',[1])]],
    ['climate','face_air','吹面','air face 出风', [ring(33,15,5),path('M26 38 V34 Q26 28 32 28 H36'),poly('8,21 21,21'),poly('16,16 22,21 16,26',[1]),poly('10,30 19,30')]],
    ['climate','foot_air','吹脚','air foot 出风', [path('M32 10 V27 Q32 33 38 33 H40 V38 H30 Q24 38 24 32 V26'),poly('8,14 18,23'),poly('18,17 19,24 12,24',[1])]],
    ['climate','front_defog','前挡除雾','defog defrost windshield 前窗', [poly('14,13 34,13 41,35 7,35',[],true),poly('17,29 17,20'),poly('24,29 24,20'),poly('31,29 31,20')]],
    ['climate','rear_defog','后挡除雾','defog defrost rear 后窗', [box(8,12,32,24),poly('17,29 17,19'),poly('24,29 24,19'),poly('31,29 31,19')]],
    ['climate','recirculation','内循环','recirculation cabin 空气', [poly('8,35 8,23 15,13 33,13 40,23 40,35',[],true),path('M17 25 Q23 18 30 25 Q31 31 20 31'),poly('23,27 19,31 23,34',[1])]],
    ['climate','fresh_air','外循环','fresh outside 外部换气', [poly('8,35 8,25 13,17 19,17'),poly('29,17 35,17 40,25 40,35 8,35'),poly('24,10 24,28'),poly('19,23 24,29 29,23',[1])]],
    ['climate','seat_heat','座椅加热','seat heating 暖座', [part('seat'),part('heat_wave',6,-10,.48),part('heat_wave',13,-10,.48)]],
    ['climate','seat_vent','座椅通风','seat vent 座椅风量', [part('seat'),part('fan',7,-9,.49)]],
    ['climate','humidity','湿度','humidity water 水滴', [path('M24 9 C21 15 13 23 13 29 A11 11 0 0 0 35 29 C35 23 27 15 24 9Z M19 30 Q20 34 24 34')]],
    ['climate','air_quality','空气质量','air quality pm 空气净化', [path('M8 17 H27 Q34 17 34 12 Q34 8 30 8 M8 24 H35 Q41 24 41 19 M8 31 H26 Q32 31 32 36 Q32 40 28 40')]],
    ['climate','system_power','空调开关','climate power 开关', [box(8,15,32,18,{fixed:8}),ring(30,24,4)]],
    ['status','wifi','无线网络','wifi wlan 网络 连接', wifiBase,{locked:true}],
    ['status','wifi_off','无线网络关闭','wifi off 断开 网络', [path('M8 18.5Q9.3902 17.3705 10.7804 16.4372 M18.4414 12.7845Q29.2207 9.7418 40 18.5 M13 24.5Q14.7292 23.0852 16.4584 22.1152 M25.7739 20.117Q30.3869 20.7257 35 24.5 M18 30.5Q20.2497 28.6252 22.4995 28.1564'),part('wifi_dot'),part('off_slash')],{locked:true}],
    ['status','bluetooth','蓝牙','bluetooth bt 无线', [poly('14,15 33,32 24,40 24,8 33,16 14,33')]],
    ['status','signal','移动信号','signal bars 通讯 网络', [poly('12,35 12,30'),poly('20,35 20,24'),poly('28,35 28,18'),poly('36,35 36,12')]],
    ['status','battery','电量较高','battery full 电池 电量', [],battery(26,'var(--hmi-status-positive,#43904d)')],
    ['status','battery_low','电量较低','battery low 电池 低电量', [],battery(7,'var(--hmi-status-warning,#b45231)')],
    ['status','battery_charging','电池充电','battery charging 电池 闪电', [],battery(22,'var(--hmi-status-positive,#43904d)',true)],
    ['status','sun','日间','sun light 亮度 日间模式', [ring(24,24,7),poly('24,7 24,12'),poly('24,36 24,41'),poly('7,24 12,24'),poly('36,24 41,24'),poly('12,12 15.5,15.5'),poly('32.5,32.5 36,36'),poly('36,12 32.5,15.5'),poly('15.5,32.5 12,36')]],
    ['status','moon','夜间','moon dark 夜间模式', [path('M35.5 30.8 C23.3 32.9 16 23.4 18.4 12 C11.9 14 9 21 10.5 28 C12.5 36.9 23 40.1 30.7 35.2 Q33 33.8 35.5 30.8Z')]],
    ['status','cloud','多云','cloud weather 云 天气', [path('M14 34 A7 7 0 0 1 12 20.3 Q14.6 19.8 16.6 20.4 A10 10 0 0 1 36 23 A5.6 5.6 0 0 1 34 34Z')]],
    ['status','location_active','定位已开启','location gps active 状态', [poly('11,21 36,12 27,37 23,26',[],true)]],
    ['status','message','新消息','message chat 通知', [poly('10,12 38,12 38,31 23,31 15,38 15,31 10,31',[],true),dot(17,21),dot(24,21),dot(31,21)]],
  ];
  const categories = [
    {id:'general', label:'通用操作'},
    {id:'navigation', label:'导航与驾驶辅助'},
    {id:'media', label:'媒体与娱乐'},
    {id:'vehicle', label:'车辆控制'},
    {id:'climate', label:'空调与舒适'},
    {id:'status', label:'连接与状态'},
  ];
  window.HmiCatalog = {
    categories,
    parts:new Map(masters.map(([id,name,shapes])=>[id,{id,name,shapes,category:'part'}])),
    icons:list.map(([category,id,name,tags,shapes,options]) => ({category,id,name,tags,shapes,offset:placements[id],...options})),
  };
})();
