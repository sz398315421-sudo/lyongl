HmiCatalog.extend(({poly,box,ring,path,dot,part,glyphText,component,group})=>{
  const closed=p=>poly(p,[],true);
  const area=()=>[box(9,9,30,30),part('letter_p')];
  const vehicle=(x=0,y=0,scale=.69)=>part('car_top',x,y,scale);
  const wave=(x,y,side=1)=>path(`M${x} ${y-5}q${side*4} 5 0 10 M${x+side*4} ${y-8}q${side*6} 8 0 16`);
  const highway=()=>[path('M17 10 9 38 M31 10 39 38 M24 10V16 M24 22V27 M24 33V38')];
  const booth=[path('M12 36V20H24V36 M24 22H39 M27 22 31 17 M33 22 37 17 M10 36H38 M15 15H21')];
  const weather=(type,color=false)=>{
    const t=(shape,tone)=>color?{...shape,tone}:shape;
    const cloudShape=d=>color?[path(d,{fill:true,tone:'cloud-fill'}),path(d,{tone:'cloud'})]:[path(d)];
    const cloud=cloudShape('M15.5 28A5.5 5.5 0 1 1 17.5 17.7Q19 12.5 24.2 12.5Q29.3 12.5 30.7 17.8A5.3 5.3 0 1 1 32.4 28Z');
    const larger=cloudShape('M13.5 34A6.75 6.75 0 1 1 16.3 21Q17.5 14.5 24.2 14.5Q30.2 14.5 32.25 21A6.75 6.75 0 1 1 35 34Z');
    switch(type) {
      case 'cloudy': return [
        t(path('M19.75 17.25Q22 12 26.5 11.75Q31.5 11.8 33.25 17Q37.6 17.3 39 21.75Q39.3 23.3 38.5 25'),'cloud'),
        ...cloudShape('M15.6 35.3A5.5 5.5 0 1 1 17.6 24.7Q19.45 19 24.7 19Q30.2 19 31.75 24.8A5.3 5.3 0 1 1 33.5 35.3Z'),
      ];
      case 'overcast': return larger;
      case 'partly_cloudy': return [
        t(ring(20,20,5.6,color?{fill:true}:{}),'warning'),
        t(path('M20 10V8 M12.8 13.5 10.5 11 M11 20H8 M13 27 10 30 M26.5 13.5 29 10.5'),'warning'),
        ...cloudShape('M23 37A4.6 4.6 0 1 1 25 28.2Q26.4 24 31 24Q35.25 24 36.2 28.4A4.45 4.45 0 1 1 37.2 37Z'),
      ];
      case 'rain': return [...cloud,t(path('M15 32 12 37 M24 32 21 37 M33 32 30 37'),'accent')];
      case 'snow': return [...cloud,...[dot(18,33,1.25),dot(24,33,1.25),dot(30,33,1.25),dot(21,38,1.25),dot(27,38,1.25)].map(p=>t(p,'accent'))];
      case 'fog': return [...cloud,t(path('M13 33H35 M18 38H30'),'cloud')];
      case 'thunderstorm': return [
        ...cloudShape('M16 27.5A5.5 5.5 0 1 1 17.25 16.6Q18.5 11 24 11Q29.5 11 31 16.6A5.5 5.5 0 1 1 33 27.5Z'),
        t(poly('25.75,28.5 20.5,35.5 24.3,35.5 22,41 28,33.5 24.5,33.5',[],true,{fill:true}),'warning'),
      ];
    }
  };
  component('warning_triangle','三角警示框',[closed('24,9 39,37 9,37'),poly('24,19 24,27'),dot(24,32)]);
  component('lane_lines','两侧车道线',[poly('14,10 8,38'),poly('34,10 40,38')]);
  component('road_barrier','收费站栏杆',booth);
  component('road_stem','导航道路起点',[poly('24,30 24,40')]);
  component('navigation_plus','地图缩放加号',[path('M16 24H32 M24 16V32')]);
  component('wayfinding_frame','地图定位边框',[ring(24,24,13)]);
  component('alert_radar','单侧雷达波纹',[wave(22,24)]);
  component('cross_traffic','横向来车箭头',[path('M9 24H39 M14 19 9 24 14 29 M34 19 39 24 34 29')]);
  component('pay_symbol','收费货币记号',[path('M18 16 24 23 30 16 M24 23V33 M19 23H29 M19 28H29')]);
  component('collision_flash','碰撞提示光芒',[path('M11 19 16 15 13 11 M37 19 32 15 35 11 M24 10V16'),dot(24,20)]);
  component('collision_burst','碰撞星形',[poly('24,11 27,19 35,16 31,23 38,27 29,28 29,36 23,31 16,37 17,29 10,25 18,22 15,14 21,18',[],true,{fill:true})]);
  component('work_briefcase','实心公文包',[
    path('M16.75 17.1V15.8Q16.75 11.5 20.8 11.5H27.1Q31.25 11.5 31.25 15.8V17.1H34.5Q39 17.1 39 21.3V24.4Q32.3 27.2 24 27.2Q15.7 27.2 9 24.4V21.3Q9 17.1 13.5 17.1Z M19.5 17.1H28.5V16Q28.5 14.2 26.9 14.2H21.1Q19.5 14.2 19.5 16Z',{fill:true}),
    path('M9 27.4Q15 29.6 21.25 29.95V30.5Q21.25 32.15 23 32.15H25Q26.75 32.15 26.75 30.5V29.95Q33 29.6 39 27.4V33.2Q39 37.5 34.5 37.5H13.5Q9 37.5 9 33.2Z',{fill:true}),
  ]);
  group('navigation',[
    ['search_nearby','搜索附近',[part('pin',0,-4,.78),ring(24,17.25,2.65),path('M16 30Q10 32 13 34.5Q24 42.5 35 34.5Q38 32 32 30')],'nearby'],
    ['way_point','途经点',[part('pin',0,-2,.82),dot(24,19,2.2),poly('18,38 30,38')]],
    ['add_stop','添加经停点',[part('pin'),path('M19 21H29 M24 16V26')]],
    ['city_along_route','沿途城市',[part('pin',0,-4,.79),ring(24,17.25,2.7),poly('12,28 12,37 19,34.5 28,38 36,35.5 36,28')]],
    ['search_along_route','沿途搜索',[path('M33.5 11.5H17Q10 11.5 10 17.5Q10 23.5 16.25 23.5'),part('magnifier',6,7,.84)]],
    ['follow_route','沿路线导航',[path('M12 11H22Q28 11 28 17V21'),part('navigation_pointer',4,9.5,.6)]],
    ['highway_preferred','高速优先',[path('M16 12 9 36H26 M16 12H26L31 26 M21 17V23 M21 26V31'),ring(34,33,5.5),poly('31.5,33 33.3,34.75 36.5,31.5')]],
    ['keep_head_up','车头朝上',[part('navigation_pointer',0,-.5,1.03)]],
    ['traffic_light','红绿灯',[box(16,9,16,30),dot(24,16,1.7),dot(24,24,1.7),dot(24,32,1.7)]],
    ['speed_camera','测速摄像',[part('camera_recording',1,-3,.9,25),poly('12,36 12,29 18,29'),dot(20,19,1.4)]],
    ['charging_layer','充电图层',[poly('10,25 24,32 38,25'),poly('10,31 24,38 38,31'),part('bolt',0,-9,.77)]],
    ['service_area','高速服务区',[part('letter_p',-12,-3,1.13),path('M22 18V26Q22 32 28 32Q34 32 34 26V18H22 M34 19H37Q40 19 39 23Q38 25 34 25 M9 37H39')]],
    ['parking','停车场',area(),'parking p'],
    ['parking_area','停车区域',[part('parking_corners'),part('letter_p')]],
    ['parking_reserved','预约停车',[box(11,13,26,24),path('M17 9V16 M31 9V16'),part('letter_p',0,1,1.03)]],
    ['parking_mechanical','机械式停车',[box(9,13,21,23),part('letter_p',-4.5,.5,.94),path('M37 11V38 M33.25 15.25 37 11 40.75 15.25 M33.25 33.75 37 38 40.75 33.75')]],
    ['parking_photo','停车拍照',[part('parking_corners'),part('photo_camera',0,0,.65)]],
    ['toilet','卫生间',[ring(16,12,2.5),ring(32,12,2.5),path('M10 26V22Q10 17 16 17T22 22V26 M13 24V37 M19 24V37 M26 29 29 17H35L38 29Z M30 29V37 M34 29V37')],'WC'],
    ['workplace','工作地点',[poly('10.5,36 10.5,17.5 24.4,9 24.4,36',[],true),poly('24.4,17.3 27,15.7 36.5,21.4 36.5,36 24.4,36'),poly('17.2,29.5 17.2,36')],'workplace 办公楼 办公地点',{layoutScale:1,offset:[0,0],centerNote:'办公楼沿参考的屋顶与地面基线，保留约 1 px 的上移。'}],
    ['work_filled','工作地点实心',[part('work_briefcase')],'work filled briefcase 公文包',{layoutScale:1,offset:[0,0]}],
    ['toll_fee','过路费用',[ring(24,24,13),part('pay_symbol')],'收费'],
    ['restaurant','餐饮',[path('M12 11V19Q12 23 17 23T22 19V11 M17 11V37 M33 11Q28 17 28 26H35 M35 11V37')]],
    ...[
      ['cloudy','多云'],['overcast','阴天'],['partly_cloudy','晴间多云'],['rain','下雨'],
      ['snow','降雪'],['fog','有雾'],['thunderstorm','雷阵雨'],
    ].flatMap(([type,name])=>[
      [`weather_${type}`,name,weather(type),'天气'],
      [`weather_${type}_color`,`${name}（彩色）`,weather(type,true),'天气 彩色'],
    ]),
    ['lane_departure_warning','车道偏离预警',[part('car_top',-2,0,.83,-17),path('M10 11V19 M10 26V39 M36 9V40')],'ldw'],
    ['lane_change_left','向左变道辅助',[part('vehicle_rear',1,7,.64),path('M13 19 9 27 M8 32 5 40 M35 9 43 40 M29 17Q25 12 18 13'),part('nav_arrowhead',-12,-11,.78,-90)]],
    ['lane_change_right','向右变道辅助',[part('vehicle_rear',-1,7,.64),path('M35 19 39 27 M40 32 43 40 M13 9 5 40 M19 17Q23 12 30 13'),part('nav_arrowhead',12,-11,.78,90)]],
    ['forward_collision_warning','前向碰撞预警',[part('car_side',8,3,.68),part('car_side',-16,3,.54),part('collision_burst',-4,-14.5,.82),path('M14 37H25 M18 33 14 37 18 41')],'fcw'],
    ['obstacle_collision_warning','障碍物碰撞预警',[part('car_side',-7,2,.75),part('warning_triangle',15,4,.4),part('collision_burst',12,-12,.65)]],
    ['aeb','自动紧急制动',[part('car_side',-8,4,.74),part('car_side_chassis',17,4,.51),part('warning_triangle',5,-11,.63)],'紧急刹车 aeb'],
    ['front_cross_traffic_alert','前方横向来车预警',[vehicle(0,2,.77),part('alert_radar',-12,-6,.65,-21,true),part('alert_radar',12,-6,.65,21)],'fcta'],
    ['blind_spot','盲区监测',[vehicle(-12,-5,.73),vehicle(12,8,.75),part('alert_radar',4,0,.63)],'bsd'],
    ['rear_camera_detection','后向摄像检测',[part('car_side',-7,2,.79),part('child_symbol',16,5,.65),path('M28 25Q31 28 28 31')]],
    ['traffic_sign_recognition','交通标志识别',[part('parking_corners'),ring(24,24,9),...glyphText('60',{scale:.64,spacing:8.5,weight:.78})],'tsr'],
    ['driver_monitor','驾驶员监测',[part('parking_corners'),part('eye_outline',0,0,.57)],'dms'],
    ['speed_limiter','限速器',[path('M13 34A13.5 13.5 0 1 1 35 34 M24 25 31 18 M18 34H30'),dot(24,25,1.65)],'lim'],
    ['gas_station','加油站',[box(11,11,16,26),box(14.5,14,9,8),path('M27 25H30Q33 25 33 28V32Q33 36 36 36T39 32V18L35 14 M9 37H30')]],
    ['rear_cross_traffic_alert','后方横向来车预警',[vehicle(0,-2,.77),part('alert_radar',-12,6,.65,21,true),part('alert_radar',12,6,.65,-21)],'rcta'],
    ['noa','导航辅助驾驶',[part('steering_wheel',-4,4,.85),part('nav_arrowhead',12,-14,.85,43)],'noa'],
    ['hands_on_wheel','请握住方向盘',[part('steering_wheel',0,-1,.8),path('M13.5 24Q10 25 10 30L14 36H18L20 31 M34.5 24Q38 25 38 30L34 36H30L28 31')]],
    ['zoom_in','地图放大',[part('magnifier'),part('navigation_plus',-3.5,-4,.7)]],
    ['zoom_out','地图缩小',[part('magnifier'),poly('15.5,20 25.5,20')]],
    ['view_3d','三维地图',[closed('24,8 38,16 38,32 24,40 10,32 10,16'),poly('10,16 24,24 38,16'),poly('24,24 24,40')],'3d'],
    ['view_2d','二维地图',[closed('9,14 18.5,11 29.5,14 39,11 39,34 29.5,37 18.5,34 9,37'),poly('18.5,11 18.5,34'),poly('29.5,14 29.5,37')],'2d'],
    ['report','上报道路情况',[closed('11,20 21,20 37,13 37,33 21,28 11,28'),poly('14,28 16,36 22,36 20,28')]],
    ['voice_mute','导航播报静音',[closed('11,12 37,12 37,30 31,30 24,36 24,30 11,30'),part('off_slash')]],
    ['heading_up','地图跟随车头',[path('M19 12A13 13 0 1 0 29 12'),part('nav_arrowhead',0,-15,.48),part('navigation_pointer',0,3,.54)]],
    ['north','地图正北',[path('M19 12A13 13 0 1 0 29 12'),part('nav_arrowhead',0,-15,.48),...glyphText('N',{y:25,scale:.94})]],
    ['north_compact','简洁指南针',[part('nav_arrowhead',0,-14,.63),...glyphText('N',{y:28.5,scale:1.45})]],
    ['pron','播报提示',[part('navigation_pointer',0,9,.63),path('M12 11H24V17'),dot(30,11,1.15),dot(36,11,1.15)]],
    ['along','道路继续前行',[path('M24 40.25V16',{weight:1.5}),part('nav_arrowhead',0,-18,1.03)]],
    ['tollgate','收费站',[poly('35,17 35,11 11,11 11,37 35,37'),dot(19,18,2.8),path('M15.5 31V27Q15.5 22 19.5 22Q22 22 24 24.5L27.5 27H31 M29 30H36'),box(15.5,25,7,6,{fill:true})]],
    ['avoid_toll','避开收费站',[path('M31 13A12 12 0 1 0 22 36 M17 17 22 22 27 17 M22 22V30 M18 23H26 M18 27H26'),ring(33.5,32.5,6),poly('29.5,28.5 37.5,36.5')]],
    ['avoid_highway','避开高速',[poly('24,35 10,35 17,11 25,11 29.5,23'),path('M21 15V21 M21 26V31'),ring(33.5,33,6),poly('29.5,29 37.5,37')]],
    ['nav_line','路径分类',[part('navigation_pointer',0,0,1,-40)],'',{fillLayers:[0]}],
    ['driving_line','驾驶分类',[part('car_front')]],
    ['energy_line','能源分类',[closed('28,8 13,27 22,27 20,40 35,20 26,20')],'',{fillLayers:[0]}],
    ['lights_line','灯光分类',[path('M20.75 17.6V14.25H27.25V17.6A7.5 7.5 0 1 1 20.75 17.6Z'),path('M22.25 10.5H25.75 M24 34V39 M10 23.5H13 M35 23.5H38 M14.2 14 16.2 16 M32 31 35 34 M14.2 34 16.2 31.5 M32 16 34.5 13.5')],'',{fillLayers:[0]}],
    ['service_line','服务分类',[path('M11.5 15.75Q8.3 24 14.4 29Q18.65 32.5 24 29.9L32 37L37 32L30 24.25Q32.5 18.7 28.2 14Q23.9 9.3 16.7 11.25L22.8 17.3L17.7 22.45Z')],'',{fillLayers:[0]}],
    ['smart_driving','智能驾驶分类',[part('steering_wheel')]],
  ]);

  const round = n=>Math.round(n*100)/100;
  const pt = ([x,y])=>`${round(x)},${round(y)}`;
  const secondary = {opacity:.52};
  const road = (points,muted=false)=>poly(points.map(pt).join(' '),[],false,muted?secondary:{});
  const arrow = (x,y,degrees)=>part('nav_arrowhead',x-24,y-24,1,degrees);
  const head = (end,before)=>{
    const angle=Math.atan2(end[0]-before[0],before[1]-end[1])*180/Math.PI;
    return arrow(...end,angle);
  };
  const approach = (end,previous)=>{
    const slope=Math.atan2(end[1]-previous[1],end[0]-previous[0]);
    return [end[0]-8*Math.cos(slope),end[1]-8*Math.sin(slope)];
  };
  const turn = (points)=>{
    const end=points.at(-1), previous=points.at(-2);
    return [road([...points.slice(0,-1),approach(end,previous)]),head(end,previous)];
  };
  const direction={
    left_back:['左后',[[33,40],[33,10],[26,10],[11,31]]],
    right_back:['右后',[[15,40],[15,10],[22,10],[37,31]]],
    left_front:['左前',[[31,40],[31,29],[11,8]]],
    right_front:['右前',[[17,40],[17,29],[37,8]]],
  };
  const rows=Object.entries(direction).map(([id,[name,points]])=>[id,`驶向${name}方`,turn(points)]);
  rows.push(['back_right','向右掉头',[path('M14 39V17A8 8 0 0 1 30 17V27'),arrow(30,34,180)]]);
  const patterns={
    branch_left_straight:['直行分岔靠左',[[19,40],[19,25],[19,7]],[[19,29],[35,24],[19,29],[33,16]]],
    branch_right_straight:['直行分岔靠右',[[29,40],[29,25],[29,7]],[[29,29],[13,24],[29,29],[15,16]]],
    branch_left:['分岔驶入左支路',[[24,40],[24,26],[9,8]],[[24,9],[24,26],[39,14]]],
    branch_right:['分岔驶入右支路',[[24,40],[24,26],[39,8]],[[24,9],[24,26],[9,14]]],
    branch_center:['分岔驶入中间道路',[[24,40],[24,24],[24,7]],[[11,18],[24,28],[37,18]]],
    lf_notl:['驶向左前道路 · 禁止左转',direction.left_front[1],[[31,32],[22,28],[11,28]]],
    rf_notr:['驶向右前道路 · 禁止右转',direction.right_front[1],[[17,32],[26,28],[37,28]]],
  };
  for(const [id,[name,main,branches]] of Object.entries(patterns)) {
    rows.push([id,name,[road(branches,true),...turn(main)]]);
  }
  rows.push(['lb_notback','驶向左后道路 · 禁止掉头',[
    path('M23.5 13Q22.25 19 22.25 31',secondary),
    path('M36.5 39.5V18Q36.5 9.25 29 9.25Q23.25 9.25 20.5 13.5L16.5 18.8'),
    arrow(10.25,22,-115),
  ]]);
  for(const [side,sign,name] of [['left',-1,'左'],['right',1,'右']]) {
    const x=value=>24+sign*value;
    rows.push(
      [`${side}_side`,`从${name}侧驶出`,[road([[24,28],[x(-14),13]],true),...turn([[24,40],[24,28],[x(15),8]])]],
      [`${side}_side_ic`,`${name}侧匝道`,[road([[x(-5),25],[x(-5),8]],true),path(`M${x(-5)} 40V29Q${x(-5)} 23 ${x(1)} 19L${x(7)} 14`),arrow(x(13),9,sign*50)]],
      [`${side}_side_main`,`沿${name}侧主路通过`,[road([[x(5),29],[x(-8),15]],true),...turn([[x(5),40.5],[x(5),6.5]])]],
      [`${side}_side_main_2`,`沿${name}侧主路通过 · 双支路`,[road([[x(5),31],[x(-7),25]],true),road([[x(5),24],[x(-8),13]],true),...turn([[x(5),40.5],[x(5),6.5]])]],
    );
  }
  const junctions=[
    ['lb','左后','M36 40V17Q36 7 26 8Q19 8 17 15',[17,15],[[17,34],[8,28],[7,18]],['left','right']],
    ['left','左转','M33 40V22Q33 16 28 15L21 14',[21,14],[[12,30],[10,19],[12,8]],['left','right']],
    ['lf','左前','M28.5 40V32Q28.5 26 24 23L20 19',[20,19],[[8,13],[13,9],[22,7]],['left','right']],
    ['rb','右后','M12 40V17Q12 7 22 8Q29 8 31 15',[31,15],[[41,18],[40,28],[31,34]],['right']],
    ['right','右转','M15 40V22Q15 16 20 15L27 14',[27,14],[[36,8],[38,19],[36,30]],['left','right']],
    ['rf','右前','M19.5 40V32Q19.5 26 24 23L28 19',[28,19],[[26,7],[35,9],[40,13]],['left','right']],
  ];
  const position={left:0,center:1,right:2};
  const cn={left:'左支',center:'中间',right:'右支'};
  const junctionVariants={
    left_3branch_right:{stem:'M31.5 40V22Q31.5 16 27 15L22 14',junction:[22,14],exits:[[15,28],[11,19],[14,8]]},
    right_3branch_left:{stem:'M16.5 40V22Q16.5 16 21 15L26 14',junction:[26,14],exits:[[34,8],[37,19],[33,28]]},
    rf_2branch_right:{stem:'M17.5 40V33Q17.5 28 22 24L28 17',junction:[28,17],exits:[[26,7],[35,9],[41,25]]},
  };
  for(const [id,name,stem,junction,exits,twoWay] of junctions) {
    for(const [count,choices] of [[2,twoWay],[3,['left','center','right']]]) {
      const available=count===2?[0,2]:[0,1,2];
      for(const choice of choices) {
        const index=position[choice];
        const routeId=`${id}_${count}branch_${choice}`;
        const route=junctionVariants[routeId] ?? {stem,junction,exits};
        const exit=route.exits[index],join=approach(exit,route.junction);
        const branches=available.filter(i=>i!==index).map(i=>road([route.junction,route.exits[i]],true));
        const main=path(`${route.stem}L${pt(join)}`);
        rows.push([routeId,`${name} · ${count===2?'两岔':'三岔'}路选${cn[choice]}`,[...branches,main,head(exit,route.junction)]]);
      }
    }
  }
  const rings=[
    ['ring_front','直行出口',0],['ring_left','左侧出口',-90],['ring_right','右侧出口',90],
    ['ring_leftfront','左前出口',-47],['ring_rightfront','右前出口',47],['ring_leftback','左后出口',-135],
    ['ring_rightback','右后出口',135],
  ];
  for(const [id,name,bearing] of rings) {
    const radians=bearing*Math.PI/180;
    const [dx,dy]=[Math.sin(radians),-Math.cos(radians)];
    const radius=id==='ring_right'?10:8.75, center=[24,21];
    const from=[center[0]+dx*radius,center[1]+dy*radius];
    const distance=Math.abs(bearing)<35?16:id==='ring_right'?21:id.includes('back')?19.5:18;
    const to=[center[0]+dx*distance,center[1]+dy*distance];
    const start=[24,center[1]+radius], tail=[24,40];
    const clockwise=bearing<0?1:0;
    rows.push([id,`环岛 · ${name}`,[
      ring(...center,radius,secondary),road([start,tail]),
      path(`M${pt(start)}A${radius} ${radius} 0 0 ${clockwise} ${pt(from)}`),
      road([from,[to[0]-dx*8,to[1]-dy*8]]),arrow(...to,bearing),
    ]]);
  }
  rows.push(['ring_turnback','环岛 · 掉头出口',[
    path('M24 40V34.5Q24 31.5 27.25 30.5A11.5 11.5 0 1 0 13.75 19.25V24.1'),
    arrow(9.75,25.1,-90),
  ]]);
  group('maneuver',rows.map(([id,name,shapes])=>[id,name,shapes,'路口 路线 转向 TBT',{stroke:3}]));
});
