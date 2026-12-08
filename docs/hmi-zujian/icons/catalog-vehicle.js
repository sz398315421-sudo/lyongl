HmiCatalog.extend(({poly,box,ring,path,dot,part,glyphText,component,group})=>{
  const closed=p=>poly(p,[],true);
  const solid=p=>poly(p,[],true,{fill:true});
  const front=(x=0,y=0,s=.75)=>part('car_front',x,y,s);
  const side=(x=0,y=0,s=.82)=>part('car_side',x,y,s);
  const wheel=(x=0,y=0,s=.9)=>part('steering_wheel',x,y,s);
  const seat=(x=0,y=0,s=.86,flip=false)=>part('seat',x,y,s,0,flip);
  const alert=(x=24,y=23)=>[poly(`${x},${y-4} ${x},${y+1}`),dot(x,y+5,1.2)];
  const plus=(x,y,s)=>path(`M${x-s} ${y}h${2*s} M${x} ${y-s}v${2*s}`);
  const wave=(x,y)=>path(`M${x} ${y}q3.2-3.5 6.4 0t6.4 0`);
  const headlamp=(type,flip=false)=>[part('headlamp_body',0,0,1,0,flip),...{
    drl:[path('M15.75 16.5 11.25 13.25 M13.5 24H8.5 M15.75 31.5 11.25 34.75')],
    low:[part('low_beam_rays',0,0,1,0,flip)],
    high:[part('high_beam_rays',0,0,1,0,flip)],
    fog:[part('high_beam_rays',0,0,1,0,flip),path(`M${flip?15:33} 13q-3 3 0 7t0 8t0 7`)],
  }[type]];
  const snow=()=>[path('M24 10V38 M12 17 36 31 M36 17 12 31 M20.5 13.5 24 17 27.5 13.5 M20.5 34.5 24 31 27.5 34.5')];
  const energy=(modifier)=>[part('battery_outline'),...modifier];
  const cabinGlass=path('M10 21 16 13H32L38 21 34 34H14Z');
  const outlet=[ring(24,24,13),path('M19.5 20V28 M28.5 20V28')];
  component('headlamp_body','车灯外壳',[path('M23 12Q10 13 10 24T23 36Z')]);
  component('low_beam_rays','近光灯斜光线',[path('M28 16 38 20 M28 23 38 27 M28 30 38 34')]);
  component('high_beam_rays','远光灯平光线',[path('M28 16H39 M28 24H39 M28 32H39')]);
  component('wiper_arm','雨刷臂',[path('M23 37 27 22 M18 20 34 24'),dot(23,37,1.35)]);
  component('battery_outline','动力电池外框',[box(9,15,27,18),path('M36 20H40V28H36')]);
  component('fluid_drop','液滴轮廓',[path('M24 10C20 18 14 23 14 29A10 10 0 0 0 34 29C34 23 28 18 24 10Z')]);
  component('brake_ring','制动状态外环',[ring(24,24,10),path('M13 14A15 15 0 0 0 13 34 M35 14A15 15 0 0 1 35 34')]);
  component('vehicle_window','车窗轮廓',[path('M12 34V22L19 13H34L37 18V34Z')]);
  component('card_frame','卡片外框',[box(9,14,30,20)]);
  component('vehicle_rear','车辆后视轮廓',[path('M11 32V23L15 15Q16 13 19 13H29Q32 13 33 15L37 23V32H33V35H29V32H19V35H15V32Z M15 22H33 M15 26H19 M29 26H33')]);
  component('wireless_arcs','无线补能波纹',[path('M9 20Q24 9 39 20 M14 25Q24 17 34 25 M19 30Q24 26 29 30')]);
  component('cabin_glass','前风挡轮廓',[cabinGlass]);
  component('passenger','车内乘员',[ring(24,13,4),path('M15 36V29Q15 22 24 22T33 29V36')]);
  component('headrest','座椅头枕',[box(20,11,8,9),path('M22 20V23 M26 20V23')]);
  component('engine_block','发动机轮廓',[path('M10 21H15L19 16H29L34 21H38V33H31L27 37H17L13 33H10Z M20 12H30 M25 12V16 M10 25H7 M38 25H41')]);
  component('vehicle_key','车辆钥匙',[path('M9 20A8 8 0 1 1 23 25L37 25V30H32V34H27V30H21A8 8 0 0 1 9 20Z'),ring(15.5,20,2)]);
  component('suspension_spring','悬架弹簧',[path('M24 8V13L17 16 31 20 17 24 31 28 17 32 24 35V40')]);
  component('temperature_stem','温度计主轮廓',[path('M20 27V13A4 4 0 0 1 28 13V27A7.25 7.25 0 1 1 20 27Z'),dot(24,32,1.5)]);
  component('child_symbol','儿童座位人物',[ring(24,14,3.5),path('M17 29V23Q17 19 24 19T31 23V29 M21 27V36 M27 27V36')]);
  component('windscreen_air','风挡送风指示',[path('M16 19Q24 15 32 19L29 26H19Z')]);
  component('side_mirror','外后视镜外壳',[path('M11 23Q20 18.25 32 18.25Q34 18.25 34 21V31Q34 34 31 34H17Q12 34 11 30Z M39 27 37 35')]);

  const modes=[
    ['eco','经济模式',[path('M12 33Q11 14 35 12Q36 36 17 34Z M13 36 29 20')]],
    ['sport','运动模式',[path('M8 33A16 16 0 0 1 40 33 M24 33 32 23')]],
    ['snow','雪地模式',snow()],
    ['comfort','舒适模式',[path('M13 23V17Q13 13 18 13H30Q35 13 35 17V23 M10 22Q8 22 8 25L10 32H38L40 25Q40 22 37 22Q34 22 34 25V28H14V25Q14 22 10 22Z M13 32V36 M35 32V36')]],
    ['track','赛道模式',[path('M12 39V12H37V29H12 M20 12V29 M29 12V29 M12 20.5H37'),box(12,12,8,8.5,{fill:true}),box(20,20.5,9,8.5,{fill:true}),box(29,12,8,8.5,{fill:true})]],
    ['range','长续航模式',energy([plus(22.5,24,4.25)])],
    ['custom','个性化模式',[wheel(-4,-2,.91),ring(34,33,3.6),path('M34 27.5V29 M34 37V38.5 M28.5 33H30 M38 33H39.5 M30 29 31 30 M37 36 38 37 M30 37 31 36 M37 30 38 29')]],
    ['normal','标准驾驶模式',[part('lane_lines'),path('M24 10V16 M24 22V27 M24 33V38')]],
    ['camping','露营模式',[closed('9,36 23,13 39,36'),poly('17,36 24,24 31,36'),dot(33,11,2)]],
    ['nap','小憩模式',[path('M32 30Q18 31 19 14A12 12 0 1 0 32 30Z M29 10H38L29 19H38')]],
    ['pet','宠物模式',[path('M14 32Q14 28 20 23Q24 20 28 23Q34 28 34 32Q33 38 24 35Q15 38 14 32Z'),dot(13,20,2.7),dot(20,14,2.75),dot(28,14,2.75),dot(35,20,2.7)]],
    ['wash','洗车模式',[front(0,7,.76),...[14,24,34].map(x=>part('fluid_drop',x-24,-10,.28))]],
    ['care','养护模式',[poly('31.5,12.5 20,8.5 20,39.5 31.5,34.75'),...[15,23.5,32.5].map(y=>box(11,y,2.8,2.8,{fill:true})),box(26,21,3,3,{fill:true}),box(31,20,3.1,3.1,{fill:true}),box(28,26,3,3,{fill:true}),box(35,25.5,2.6,2.6,{fill:true})]],
  ];
  const lights=[
    ['position_light','示宽灯',[part('headlamp_body',7,0,.6),part('headlamp_body',-7,0,.6,0,true),path('M6 18H12 M5 24H12 M6 30H12 M36 18H42 M36 24H43 M36 30H42')]],
    ['drl','日间行车灯',headlamp('drl',true)],
    ['low_beam','近光灯',headlamp('low',true)],
    ['high_beam','远光灯',headlamp('high',true)],
    ['auto_headlight','自动大灯',[part('headlamp_body',0,0,1,0,true),part('low_beam_rays',0,0,1,0,true),...glyphText('A',{x:30.25,scale:.74,weight:.72})]],
    ['auto_high_beam','自动远光',[part('headlamp_body',0,0,1,0,true),part('high_beam_rays',0,0,1,0,true),...glyphText('A',{x:30.25,scale:.74,weight:.72})]],
    ['front_fog','前雾灯',headlamp('fog',true)],
    ['rear_fog','后雾灯',headlamp('fog')],
    ['headlight_leveling','大灯高度调节',[part('headlamp_body',-6,0,.76,0,true),part('low_beam_rays',-6,0,.76,0,true),path('M37 14V34 M33 18 37 14 41 18 M33 30 37 34 41 30')]],
  ];
  group('vehicle',[
    ['mirror_fold','折叠外后视镜',[part('side_mirror',0,1),path('M14.5 15Q22.5 5.75 31.5 12.75 M26.25 12.65 32.5 13.3 33.05 7.9')]],
    ['seat_position','座椅位置',[seat(-1,0,.88),path('M23 20.25H38 M27 16.5 23 20.25 27 24 M34 16.5 38 20.25 34 24')]],
    ['seat_massage','座椅按摩',[seat(-2),dot(28,14,1.55),dot(34,17,1.55),dot(29,22,1.55),dot(35,25,1.55)]],
    ['ambient_light','氛围灯',[path('M9 33Q24 21 39 33 M15 18 17 22 M24 12V20 M33 18 31 22')]],
    ['interior_light','阅读灯',[path('M11 17.5H37 M16 17.5A8 8 0 0 0 32 17.5 M24 29V35 M15 27 12 32 M33 27 36 32')]],
    ['fragrance','香氛',[box(15,22,18,16),box(20,17,8,5),path('M18 12Q18 9 21 9 M25 13Q25 9 29 9 M22 29Q24 27 26 29')]],
    ['hud','抬头显示',[closed('11,13 37,13 33.5,35 14.5,35'),part('navigation_pointer',0,-.25,.43)],'HUD'],
    ['card_key','卡片钥匙',[part('card_frame'),part('vehicle_key',0,0,.55)]],
    ['phone_key','手机钥匙',[part('phone_frame'),part('navigation_pointer',0,0,.42)]],
    ['find_car','寻车',[front(0,4,.72),path('M12 16Q24 7 36 16 M17 19Q24 14 31 19')]],
    ['sentry','哨兵模式',[part('shield_outline'),plus(24,23,5.1)]],
    ['dashcam','行车记录仪',[part('camera_recording'),dot(16,20,1.6)],'',{layoutScale:1,offset:[0,0]}],
    ['fast_charge','快速充电',[part('bolt',6,0,1.05),path('M10 18H19 M10 24H17 M10 30H15')]],
    ['wireless_charging','无线充电',[box(16,12,16,24),part('bolt',0,0,.62),path('M11 18Q8 24 11 30 M37 18Q40 24 37 30')]],
    ['schedule_charge','预约充电',[box(11,13,26,24),path('M11 20H37 M17 9V16 M31 9V16'),part('bolt',0,4,.55)]],
    ...modes,
    ['parking_brake','驻车制动',[part('brake_ring'),part('letter_p')]],
    ['auto_hold','自动驻车',[part('brake_ring'),path('M20 29 24 19 28 29 M21.25 26H26.75')],'auto hold'],
    ['tire_pressure','胎压警告',[path('M13 12Q8 19 10 27L13 35H35L38 27Q40 19 35 12 M15 35V39 M20 35V39 M28 35V39 M33 35V39'),...alert(24,23)],'tpms'],
    ['ota_update','车辆 OTA 更新',[ring(24,24,13.5),path('M24 15V28 M18.5 22.5 24 28 29.5 22.5 M18 33H30')],'ota'],
    ...lights,
    ['wiper','前雨刷',[part('cabin_glass'),part('wiper_arm',0,-4,.8)]],
    ['auto_wiper','自动雨刷',[part('cabin_glass'),part('wiper_arm',-3,-4,.68),path('M28 26 31 18 34 26 M29 23H33')]],
    ['rear_wiper','后雨刷',[box(10,13,28,22),part('wiper_arm',0,-3,.73)]],
    ['air_auto','自动空气循环',[path('M10.5 32H8Q6 32 6 29.75V27Q6 24.7 9 24L15 22.4 21.5 17 M30 17 34 21 40 22.5Q42 23.1 42 25.5V30Q42 32 39.5 32H37.5 M17.5 32H30.5 M21 20 25.5 11.5 30 20 M22.7 17.4H28.3'),ring(14,32,3.5),ring(34,32,3.5)]],
    ['pm25','车内 PM2.5',[path('M10 34Q16 30 23 34T38 34'),box(13,20,3.3,3.3,{fill:true}),box(20,14,3.7,3.7,{fill:true}),box(27,23,4.1,4.1,{fill:true}),box(34,17,3.2,3.2,{fill:true}),dot(21,25,1.3)],'空气质量 pm25 pm2.5'],
    ['screen_clean','屏幕清洁',[part('small_screen'),path('M17 23 20 20 27 27 24 30Z M31 16V22 M28 19H34')]],
    ['window','车窗',[poly('9,34 17.1,20 23.5,15 32.6,15 30.25,34',[],true),path('M38 15V34 M34.75 18.5 38 15 41.25 18.5 M34.75 30.5 38 34 41.25 30.5')]],
    ['driver_profile','驾驶员档案',[part('card_frame'),ring(19,21,3),path('M13 29Q19 24 25 29 M28 20H34 M28 26H34')]],
    ['glovebox','手套箱',[box(9.5,12,29,18),poly('9.5,18 38.5,18'),poly('18.5,34.25 24,39 29.5,34.25')]],
    ['child_lock','儿童锁',[part('lock_body'),part('lock_shackle',0,-1),part('child_symbol',0,4.75,.39)]],
    ['charge_limit','充电上限',[part('battery_outline',0,4,.91),box(15,23.5,11,8,{fill:true}),solid('20,12 27,12 23.5,17')]],
    ['parking_route_learning','泊车路线学习',[ring(14,33,2.7),ring(33,14,2.7),path('M16.7 33H22.5A4.75 4.75 0 0 0 22.5 23.5H18.5A4.75 4.75 0 0 1 18.5 14H30.3 M31.5 33.5 34.75 36.75 40 31.5')]],
    ['parking_exit','驶出车位',[part('parking_corners',-3,0,.82),part('letter_p',-6,0,.75),path('M28 24H39 M34 19 39 24 34 29')]],
    ['seatbelt','未系安全带',[ring(24,15.5,6),path('M12 37Q13 27 24 27Q35 27 36 37 M15 37 31 29')],'安全带'],
    ['hazard','双闪警告灯',[closed('24,9 40,37 8,37'),closed('24,19 31,31 17,31')],'危险警告灯'],
    ['turn_left','左转向灯',[closed('10,24 22,13 22,20 38,20 38,28 22,28 22,35')]],
    ['turn_right','右转向灯',[closed('38,24 26,13 26,20 10,20 10,28 26,28 26,35')]],
    ['mirror_heat','后视镜加热',[path('M11 30Q22 25 33 27V38H17Q12 38 11 30Z M37 34 35 40'),...[-8,0,8].map(x=>part('heat_wave',x,-10,.61))]],
    ['battery_12v','12V 蓄电池',[box(12,17,24,17),path('M15 17V14.5H20V17 M28 17V14.5H33V17'),plus(18.75,25.5,2.7),poly('26.5,25.5 32,25.5')],'12v'],
    ['powertrain_fault','动力系统故障',[front(-4,0,.87),...alert(39,23)]],
    ['esc','电子稳定控制',[front(0,-4,.8),path('M17.5 31.5Q14.5 33.5 17 35.75Q18.5 37.5 16.5 39 M29.5 31.5Q26.5 33.5 29 35.75Q30.5 37.5 28.5 39')],'esc esp 防滑'],
    ['esc_off','电子稳定控制关闭',[front(0,-7,.6),path('M19 24Q15 28 19 31 M29 24Q25 28 29 31'),...glyphText('OFF',{y:37,scale:.56,weight:.76})],'esc off esp'],
    ['washer_fluid','清洗液不足',[path('M9.5 35 12 17Q12.5 14.5 15 14Q24 11 33 14Q35.5 14.5 36 17L38.5 35Q38.75 37 36.5 37H11.5Q9.25 37 9.5 35Z M24 30V37'),dot(18.5,24.5,1.45),dot(24,21.5,1.45),dot(29.5,24.5,1.45)]],
    ['hill_descent','陡坡缓降',[part('car_side',-2,-.75,.74,22),poly('9,27 38,39.5'),path('M35 18.5V29 M31 25 35 29 39 25')]],
    ['check_engine','发动机故障',[part('engine_block')],'MIL'],
    ['oil_pressure','机油压力不足',[path('M13.5 22H28.1L38.25 17.7 32 30Q31 34 28 34H16.5Q13.5 34 13.5 31Z M7.5 24 13.5 27 M22 15V22 M18 15H26'),dot(37.9,31.5,1.95)]],
    ['coolant_temp','冷却液温度过高',[part('temperature_stem',0,-4,.83),wave(8.5,37),wave(26.7,37),path('M29.35 15.5H35.7 M29.35 21.75H34.5')]],
    ['fuel_low','燃油不足',[box(11,12,16,24),box(14,15,10,7),path('M27 26H31Q34 26 34 30V33Q34 36 37 36V21L34 17'),poly('9,36 29,36')]],
    ['abs','防抱死制动',[part('brake_ring'),path('M16 27 18.4 21 20.8 27 M17 24.75H19.7 M22 27V21H24Q27 21 24 24H22 M24 24Q27 24 26 27H22 M32 21Q28 19 28 23Q28 24 30 24Q34 26 28 27')],'abs'],
    ['window_lock','车窗锁定',[poly('19,30 9.5,30 18.5,15 30,15 30,19'),part('lock_body',10.5,5.5,.62),part('lock_shackle',10.5,5.5,.62)]],
    ['rear_display_lock','后排屏幕锁',[poly('9.5,28 9.5,11.5 36.5,11.5 36.5,21'),poly('22,34 14,34 14,21 28,21'),part('lock_body',10.5,6,.6),part('lock_shackle',10.5,6,.6)]],
    ['brake_warning','制动系统警告',[part('brake_ring'),...alert(24,22)]],
    ['airbag','安全气囊',[{...part('climate_occupant',3,0,.91),tone:'danger'},dot(13.5,19,5.4,{tone:'danger'})]],
    ['steering_adjust','方向盘调节',[wheel(-5,0,.86),path('M35 14V34 M31 18 35 14 39 18 M31 30 35 34 39 30')]],
    ['sunroof','天窗',[side(0,3.2,.87),poly('16,13 32,13')]],
    ['sunshade','遮阳帘',[box(11,12,26,24),path('M11 20H37 M11 26H37 M24 26V31')]],
    ['passenger_airbag_off','副驾气囊关闭',[box(9,10.5,13,13,{tone:'warning'}),path('M12.5 14 18.5 20 M18.5 14 12.5 20',{tone:'warning'}),{...part('climate_occupant',2,0,.98),tone:'warning'}]],
    ['battery_preconditioning','电池预调温',energy([part('heat_wave',-5,0,.56),part('heat_wave',1,0,.56),part('heat_wave',7,0,.56)])],
    ['energy_stats','能耗统计',[path('M11 12V37H38 M16 31V26 M23 31V22 M30 31V25 M37 31V17'),part('bolt',-6,-9,.49)]],
    ['trip_distance','行驶里程',[part('pin',0,-4,.75),ring(24,16.6,2.45),path('M12 34H36 M17 29 12 34 17 39 M31 29 36 34 31 39')],'里程 odometer'],
    ['regen_braking','能量回收制动',[path('M35 16A12 12 0 1 0 36 28 M35 10V17H28'),part('bolt',0,0,.72)]],
    ['v2l','对外放电',[part('battery_outline',-6,0,.88),part('bolt',-6,0,.6),path('M33 24H42 M38 20 42 24 38 28')],'v2l'],
    ['power_outlet','电源插座',outlet],
    ['tow_mode','拖车模式',[side(-7,-1,.63),poly('29,27 32,27'),box(32,19,10,11)]],
    ['off_road','越野模式',[closed('7.5,33 18.5,15 26.5,25 31.5,19.5 40.5,33')]],
    ['remote_parking','遥控泊车',[part('phone_frame',-5,0,.87),part('letter_p',-5,-1,.86),path('M31 14Q39 24 31 34 M34 10Q45 24 34 38')]],
    ['isofix','ISOFIX 儿童座椅',[seat(0,-1,.93),path('M12 39H21 M16.5 36V39')],'isofix'],
    ['air_suspension','空气悬架',[side(0,-6,.94),path('M24 29.5V39.5 M20.5 33 24 29.5 27.5 33 M20.5 36 24 39.5 27.5 36')]],
    ['battery_temp','电池温度',[path('M20 20H10V35H36V20H27 M36 24H40V31H36'),part('temperature_stem',-.5,-4.75,.78)]],
    ['ev_ready','电驱就绪',[front(0,-3,.68),poly('18,32 23,37 31,27')],'ev ready'],
    ['power_steering_fault','转向助力故障',[wheel(-5,0,.77),...alert(36,23)]],
    ['brake_pad_wear','制动片磨损',[part('brake_ring'),path('M17.5 19 21 24 17.5 29 M30.5 19 27 24 30.5 29')]],
  ]);

  const temp=(modifier)=>[part('temperature_stem',-8,0,.84),...modifier];
  const occupant=(flip,feet)=>[
    seat(flip?3:-3,.5,.98,flip),
    flip?path(feet?'M10 21Q11 27 20 27 M17 24 20 27 17 30':'M10 18Q11 13 20 14 M17 11 20 14 17 17')
      :path(feet?'M38 21Q37 27 28 27 M31 24 28 27 31 30':'M38 18Q37 13 28 14 M31 11 28 14 31 17'),
  ];
  const stream=(targets)=>{
    const wind=targets.includes('windshield');
    return [
      part('climate_occupant',3,1,.83),
      ...(wind?[part('windscreen_air',-10,-6,.73)]:[]),
      ...(targets.includes('face')?[path('M10 19H24 M20 15 24 19 20 23')]:[]),
      ...(targets.includes('feet')?[path('M14 23V36 M10.5 32.5 14 36 17.5 32.5')]:[]),
    ];
  };
  component('air_quality_caption','PM2.5 标识',glyphText('PM2.5',{scale:.68,spacing:8.8,weight:.72}));
  const airQuality=(value,tone)=>[
    box(7,9.5,34,19.5,{fill:true,tone}),
    ...glyphText(value,{y:19.25,scale:1.25,weight:1.2,tone:'contrast'}),
    part('air_quality_caption',0,11.5),
  ];
  component('heat_arrows','除雾热流箭头',[path('M16 34Q18 29 16 24 M24 34Q26 29 24 24 M32 34Q34 29 32 24'),solid('16,20 12.75,25 19.25,25'),solid('24,20 20.75,25 27.25,25'),solid('32,20 28.75,25 35.25,25')]);
  const climate=[
    ['left_defrost','左侧车窗除雾',[seat(0,1,.93,true),part('windscreen_air',-10,-5,.86)]],
    ['right_face','右侧吹面',occupant(false,false)],
    ['right_foot','右侧吹脚',occupant(false,true)],
    ['pm25_status','空气颗粒物状态',airQuality('18','positive'),'pm25 pm2.5'],
    ...[['good','优','48','positive'],['light','轻度','85','warning'],['moderate','中度','130','danger'],['heavy','重度','198','violet'],['severe','严重','280','rose']].map(([id,name,value,tone])=>[
      `pm25_${id}`,`PM2.5 · ${name}`,airQuality(value,tone),'air pollution pm25 pm2.5',
    ]),
    ['interior_temperature','车内温度',[seat(-8,0,.84),part('temperature_stem',12,0,.67)]],
    ['exterior_temperature','车外温度',[front(-6,0,.75),part('temperature_stem',12,0,.67)]],
    ['temperature_difference','温差',temp([path('M27 18H38 M34 14 38 18 34 22 M38 29H27 M31 25 27 29 31 33')])],
    ['temp_sync','温度同步',[part('temperature_stem',-10,0,.65),part('temperature_stem',10,0,.65),path('M21 20H27 M23 18 21 20 23 22 M25 18 27 20 25 22')]],
    ['ion','负离子净化',[ring(21,28,8.5),poly('17,28 25,28'),dot(29.5,15,1.45),dot(34,10,1.4),dot(37.5,18.5,1.2)]],
    ['remote','远程空调',[box(12,11,14,26),path('M29 18Q36 24 29 30 M33 14Q42 24 33 34')]],
    ['fan_swing','扫风',[part('fan',0,-3,.75),path('M11 32Q24 43 37 32 M11 37V32H16 M32 32H37V37')]],
    ['steering_heat','方向盘加热',[wheel(0,5,.83),part('heat_wave',-6,-9,.48),part('heat_wave',0,-9,.48),part('heat_wave',6,-9,.48)]],
    ['airflow_feet','脚部送风',stream(['feet'])],
    ['airflow_face','面部送风',[part('climate_occupant',2.1,.05,1.01),path('M16.1 17.75H23.8 M20.75 14.75 23.8 17.75 20.75 20.75')]],
    ['airflow_windshield','前风挡送风',stream(['windshield'])],
    ['airflow_windshield_feet','风挡和脚部送风',stream(['windshield','feet'])],
    ['rear_ac_manual','后排空调手动',[part('climate_occupant',7,-8,.76),part('climate_occupant',-9,-8,.76),...glyphText('REAR',{y:35,scale:.74,weight:.76})]],
    ['max_defrost','最大除雾',[part('windscreen_air',0,-5,1.48),...glyphText('MAX',{y:34,scale:.96})]],
    ['climate_off','整车空调关闭',[path('M14 13H37V28H29 M11 13V28H22 M17 32 15 37 M24 32V37 M29 20H33'),part('off_slash')]],
    ['ac','开启制冷',glyphText('A/C',{scale:1.25,spacing:10,weight:1.1}),'ac A/C'],
    ['ac_max','最大制冷',glyphText('MAX',{scale:1.23,spacing:10,weight:1.1}),'ac max'],
  ];
  group('climate',climate);
});
