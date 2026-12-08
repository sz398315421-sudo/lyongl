HmiCatalog.extend(({poly,box,ring,path,dot,part,battery,glyphText,component,group})=>{
  const filled={fill:true};
  const closed=p=>poly(p,[],true);
  const lines=(...rows)=>rows.map(p=>poly(p));
  const offSlash=()=>({...part('off_slash'),clearUnder:7});
  const label=(letters,outline=true)=>[...(outline?[box(8,13,32,22)]:[]),...glyphText(letters)];
  const badgePath=(p)=>[part('feedback_ring'),path(p)];
  const phone=path('M13 11 19 10 23 17 19 21Q22 27 28 30L32 26 39 30 38 36Q36 39 31 37Q16 32 11 17Q10 12 13 11Z');
  const eye=path('M8 24Q15 14 24 14T40 24Q33 34 24 34T8 24Z');
  const mic=[box(20,10,8,17,{fixed:4}),path('M14 23V25A10 9 0 0 0 34 25V23 M24 34V38')];
  const wireless=path('M11 18Q24 8 37 18 M15.5 24Q24 17 32.5 24 M20 29.5Q24 26 28 29.5');
  const bell=[path('M15 29Q17 26 17 20A7 7 0 0 1 31 20Q31 26 33 29Z M21 34Q24 37 27 34')];
  const frame=[box(10,13,28,21)];
  const display=[...frame,path('M24 34V38 M19 38H29')];
  const share=[path('M16 22 30 14 M16 26 30 34'),ring(12.5,24,3.5),ring(33,12.5,3.5),ring(33,35.5,3.5)];
  const horizon=[path('M11.5 30.1H37 M12.5 34.5H36 M14 30.1A10.25 10.25 0 0 1 34.5 30.1 M11.5 18.75 14 21.25 M37 18.75 34.5 21.25')];
  component('handset','电话听筒',[phone]);
  component('eye_outline','眼睛轮廓',[eye,ring(24,24,4)]);
  component('mic_outline','麦克风轮廓',mic);
  component('bell_outline','铃铛轮廓',bell);
  component('small_screen','显示屏外框',frame);
  component('shield_outline','盾牌外框',[path('M24 9 36 14V23Q36 32 24 39Q12 32 12 23V14Z')]);
  component('media_outline','媒体标记边框',[box(8,13,32,22)]);
  component('cloud_outline','云朵轮廓',[path('M14 35Q7.5 34.8 7.5 28Q7.5 21.65 14.55 20.5Q16.95 13 24 13Q31 13 33.45 20.5Q40.5 21.65 40.5 28Q40.5 34.8 34 35Z')]);
  component('alarm_outline','闹钟轮廓',[ring(24,25,10),path('M24 18V25L29 28 M16.5 32.5 13.5 36 M31.5 32.5 34.5 36')]);
  component('phone_frame','手机外框',[box(16,8.5,16,31),dot(24,35,.95)]);
  component('lock_shackle','锁扣',[path('M18.5 23V18a5.5 5.5 0 0 1 11 0v5')]);
  component('parking_corners','泊车定位框',lines('10,18 10,10 18,10','30,10 38,10 38,18','38,30 38,38 30,38','18,38 10,38 10,30'));
  component('letter_p','字母 P',label('P',false));
  component('circle_ban','禁止标记',[ring(24,24,13),poly('15,15 33,33')]);
  component('badge_check','徽标对勾',[poly('17,24 22,29 31,19')]);
  component('photo_camera','相机轮廓',[closed('11,35 11,16 18,16 21,12 27,12 30,16 37,16 37,35'),ring(24,24.5,5.5)]);
  component('camera_recording','摄像轮廓',[box(10,14,20,20),poly('30,20 38,16 38,32 30,28')]);
  component('magnifier','搜索放大镜',[ring(20.5,20,8.5),poly('26.5,26 36,36')]);
  component('wireless_symbol','无线网络符号',[wireless,dot(24,34,1.55)]);
  component('thumb_reaction','拇指反馈轮廓',[
    path('M17.5 22.25H9V37.3H17.5 M17.5 22.25 22.2 12.15Q23.6 9.95 25.15 11.1Q27.4 12.85 27.4 17.3V17.9Q27.4 18.5 28.2 18.5H38.1Q39.1 18.5 38.85 20.05L36.75 35.5Q36.5 37.3 35 37.3H17.5Z'),
  ]);
  component('heart_outline','心形外框',[path('M24 35Q21 34 13 26Q8 21 12 16Q17 10 24 17Q31 10 36 16Q40 21 35 26Q27 34 24 35Z')]);
  component('broadcast_wave','无线发射波',[path('M14.6 15.1A13 13 0 0 0 14.6 32.9 M18.5 18.85A7.8 7.8 0 0 0 18.5 29.15')]);
  component('sun_horizon','地平线太阳',horizon);
  group('general',[
    ['add_circle','圆形添加',badgePath('M18 24H30 M24 18V30'),'add'],
    ['delete','删除',[path('M12 15H36 M14.5 15 16 33Q16.3 37 20 37H28Q31.7 37 32 33L33.5 15 M19 15V13Q19 10 22 10H26Q29 10 29 13V15 M20.8 20V30 M27.2 20V30')],'垃圾桶'],
    ['edit','编辑',[poly('23,13 13,13 13,36 36,36 36,25'),poly('23,25 36,12')],'铅笔'],
    ['copy','复制',[box(17.5,18.5,17,17),path('M12 28V14Q12 12 14 12H27')]],
    ['share','分享',share],
    ['upload','上传',[part('transfer_tray'),path('M24 28V10 M18 16 24 10 30 16')]],
    ['refresh','刷新',[path('M35 20A12 12 0 1 0 35 29 M35 12V20H27')]],
    ['open','打开外部链接',[box(12,12,24,24),part('chevron',-3,0,.44),part('chevron',3,0,.44)],'external link'],
    ['expand','全屏展开',[path('M13 35 21 27 M13 28V35H20 M27 21 35 13 M28 13H35V20')]],
    ['collapse_fullscreen','退出全屏',lines('14,20 20,20 20,14','28,14 28,20 34,20','34,28 28,28 28,34','20,34 20,28 14,28')],
    ['swap','交换',[path('M13 18H35 M29 12.5 35 18 29 23.5 M35 30H13 M19 24.5 13 30 19 35.5')]],
    ['sort','排序',[path('M17.5 35V13 M12.5 18 17.5 13 22.5 18 M30.5 13V35 M25.5 30 30.5 35 35.5 30')]],
    ['filter','筛选',[closed('9,12 39,12 28,25 28,35 20,38 20,25')]],
    ['menu','菜单',lines('13,16 35,16','13,24 35,24','13,32 35,32')],
    ['more','更多',[dot(13,24,2.25),dot(24,24,2.25),dot(35,24,2.25)]],
    ['sliders','调节滑块',[path('M10 17H16 M24 17H38 M10 31H25 M33 31H38'),ring(20,17,4),ring(29,31,4)]],
    ['help','帮助',[part('feedback_ring'),path('M20 20A4 4 0 1 1 27 23Q24 25 24 27'),dot(24,32)]],
    ['bell_off','免打扰',[part('bell_outline'),offSlash()],'静音 通知'],
    ['check_circle','圆形确认',[part('feedback_ring'),part('badge_check')]],
    ['phone','电话',[part('handset')],'',{fillLayers:[0]}],
    ['phone_outgoing','拨出电话',[part('handset',-3,3,.79),path('M27 20 37 10 M29 10H37V18')]],
    ['phone_incoming','来电',[part('handset',-3,3,.79),path('M37 10 27 20 M27 12V20H35')]],
    ['phone_end','挂断电话',[path('M8 27V24Q24 11 40 24V27L33 31 29 25Q24 22 19 25L15 31Z')]],
    ['dialpad','拨号键盘',[[16,16],[24,16],[32,16],[16,24],[24,24],[32,24],[16,32],[24,32],[32,32],[24,39]]
      .map(([x,y])=>dot(x,y-3.5,2))],
    ['mail','邮件',[box(12,15,24,18),poly('12,17 24,24.5 36,17')]],
    ['camera','照片相机',[part('photo_camera')]],
    ['image','图片',[box(10,13,28,22),ring(17.5,20,2.3),poly('10,31.5 19,26 23,28.75 30,22.5 38,30.75')]],
    ['mic_off','麦克风关闭',[part('mic_outline'),offSlash()],'mute'],
    ['eye','显示密码',[part('eye_outline')]],
    ['eye_off','隐藏内容',[part('eye_outline'),offSlash()]],
    ['bookmark','书签',[closed('14,10 34,10 34,37 24,30 14,37')]],
    ['history','历史记录',[path('M12 19A12.5 12.5 0 1 1 14 33 M12 12V19H19 M24 16V24L29 27')]],
    ['sparkles','闪光',[path('M22 12Q24 22 34 24Q24 26 22 37Q20 26 10 24Q20 22 22 12Z M35 10Q36 14 40 15Q36 16 35 20Q34 16 30 15Q34 14 35 10Z')]],
    ['keyboard','键盘',[box(11,15,26,18),...[15,21,27,33].map(x=>dot(x,21,1.25)),poly('18,27 30,27')]],
    ['qr_code','二维码',[box(12,12,9,9),box(27,12,9,9),box(12,27,9,9),dot(28.5,28.5),dot(34.5,28.5),dot(28.5,34.5),dot(34.5,34.5)]],
    ['screen_lock','屏幕锁定',[...display,box(19.5,21,9,7,filled),path('M21.5 21V19a2.5 2.5 0 0 1 5 0v2')]],
    ['screen_off','关闭屏幕',[...display,offSlash()]],
    ['privacy','隐私保护',[part('shield_outline'),ring(24,22,2.6),poly('24,24.6 24,29')]],
    ['link','链接',[path('M20 28 28 20 M17 21.75 13.25 25.5Q9.5 29.25 13.25 33.1Q17.15 37 21 33.15L25 29.2 M23 18.8 27 14.85Q30.85 11 34.75 14.9Q38.5 18.75 34.75 22.5L31 26.25')],'',{layoutScale:1,offset:[0,0]}],
    ['alarm','闹钟',[part('alarm_outline'),poly('14,15 18,11.5'),poly('30,11.5 34,15')]],
    ['sunrise','日出',[part('sun_horizon'),path('M24.25 16.5V10.5 M21.1 13.75 24.25 10.5 27.4 13.75')],'',{offset:[0,0],centerNote:'日出和日落共用地平线基线，保留上移的光学重心。'}],
    ['sunset','日落',[part('sun_horizon'),path('M24.25 10.5V16.5 M21.1 13.25 24.25 16.5 27.4 13.25')],'',{offset:[0,0],centerNote:'日出和日落共用地平线基线，保留上移的光学重心。'}],
    ['checklist','检查清单',[box(14,12,20,24),path('M18 20 19.5 21.5 22 18.75 M26 20H30 M18 28 19.5 29.5 22 26.75 M26 28H30')]],
    ['data_collection','数据采集',[path('M11 14Q11 10 20 10T29 14Q29 18 20 18T11 14Z M11 14V33Q11 37 20 37Q23 37 25 36 M11 24Q12 29 25 27 M29 14V21 M34 24V37 M30 33 34 37 38 33')]],
    ['sos','紧急求助',label('SOS',false)],
    ['globe','语言与地区',[ring(24,24,14),path('M10 24H38 M24 10C14 17 14 31 24 38C34 31 34 17 24 10Z')]],
    ['hotspot','个人热点',[part('broadcast_wave'),part('broadcast_wave',0,0,1,0,true),dot(24,24,2.18)]],
    ['split_screen','分屏',[box(8,13,32,22),poly('24,13 24,35')]],
  ]);
  const screenLetter=letters=>[part('media_outline'),...label(letters,false)];
  const skip=(seconds,back)=>[
    path(back?'M12 20A13 13 0 1 1 12 30 M12 12V20H20':'M36 20A13 13 0 1 0 36 30 M36 12V20H28'),
    ...label(seconds,false),
  ];
  group('media',[
    ['playing','正在播放',[box(13,17.5,3.55,18,filled),box(22.25,11.5,3.55,24,filled),box(31.5,23,3.55,12.5,filled)],'均衡器 equalizer'],
    ['seek_forward_15','快进 15 秒',skip('15',false)],
    ['seek_backward_15','快退 15 秒',skip('15',true)],
    ['sound_field','声场',[part('broadcast_wave',0,0,.93),part('broadcast_wave',0,0,.93,0,true),dot(24,24,2)]],
    ['surround_channels','环绕声道',[box(12,14,24,20),path('M19.5 21Q17 24 19.5 27 M28.5 21Q31 24 28.5 27'),dot(24,24,1.65)]],
    ['mv','音乐视频',screenLetter('MV')],
    ['tv','电视',[box(11,15,26,19),poly('18,9.5 24,15 30,9.5'),part('play_triangle',-1,0.5,.36)]],
    ['hq','高品质',screenLetter('HQ')],
    ['cloud_download','云端下载',[part('cloud_outline'),path('M24 21V29.5 M20.25 25.75 24 29.5 27.75 25.75')],'',{layoutScale:1,offset:[0,0]}],
    ['gamepad','游戏手柄',[path('M15.5 15H32.5Q36 15 37 20L40 30Q41 36 35 36L29 29H19L13 36Q7 36 8 30L11 20Q12 15 15.5 15Z M13.5 23H20.5 M17 19.5V26.5'),dot(30,22),dot(34,25)]],
    ['star','星标',[closed('24,9 28.7,19.4 40,20.4 31.5,28 34,39 24,33.2 14,39 16.5,28 8,20.4 19.3,19.4')]],
    ['headphones_off','耳机关闭',[part('earcups'),{...part('off_slash',0,-2),clearUnder:7}],'',{layoutScale:1,offset:[0,2]}],
    ['external_speaker','车外扬声器',[part('car_front',0,0,.79),path('M8 20Q5 24 8 29 M40 20Q43 24 40 29')]],
    ['shuffle','随机播放',[path('M11 16H15Q20 16 24 24T33 32H37 M32 27 37 32 32 37 M11 32H15Q20 32 24 24T33 16H37 M32 11 37 16 32 21')]],
    ['repeat_one','单曲循环',[path('M12 20Q12 14 18 14H36 M31 9 36 14 31 19 M36 28Q36 34 30 34H12 M17 29 12 34 17 39 M22 23 25 21V28')]],
    ['queue_reverse','倒序队列',[path('M10 14H38 M10 23H38 M10 32H22 M33 40V29 M28 34 33 29 38 34')]],
    ['lyrics','歌词',[path('M10 15H37 M10 23H27 M10 31H18 M29 34V24L36 21V25'),dot(27,34,2.2)]],
    ['karaoke','K 歌',[ring(29,19,6.4),closed('25,24 13,37 10,34 23,21'),path('M15 20V11L21 9'),dot(12.5,20,2.2)]],
    ['original_vocals','原唱',[path('M12 37V32Q12 28 18 26V22Q14 21 16 16Q18 10 24 11Q30 12 30 18L34 22H30V26Q30 32 25 33V38 M35 17Q40 24 35 31 M39 13Q47 24 39 35')]],
    ['singing_score','演唱评分',[ring(30,20,6.5),closed('26,25 15,38 11,34 24,22'),closed('13,9 15,13 19,13.5 16,16 17,20 13,18 9,20 10,16 7,13.5 11,13')]],
    ['usb','USB 存储',[box(14,16,20,23),poly('17,16 17,8.5 31,8.5 31,16'),poly('21,12 22,12'),poly('26,12 27,12')]],
    ['sleep_timer','睡眠定时',[path('M34 26A12 12 0 1 1 23 13 M23 18V25L28 29 M30 9H38L30 17H38')]],
    ['podcast','播客',[dot(24,21,2.2),path('M24 26V39 M19 26A7 7 0 1 1 29 26 M16 30A12 12 0 1 1 32 30')]],
    ['favorite_list','收藏列表',[path('M9.5 13.75H30.5 M9.5 21.5H20 M9.5 29.25H17.5 M32.25 24Q35.6 20.6 38.5 23.35Q43.1 27.5 32.25 35.5Q21.4 27.5 26 23.35Q28.9 20.6 32.25 24Z')]],
    ['audiobook','有声书',[box(12,10,24,28),path('M12 32H36 M18 24V22A6 6 0 0 1 30 22V24 M18 22H20V27H18V22 M30 22H28V27H30V22')]],
    ['phone_projection','手机投屏',[path('M15 11H38V31H25'),part('phone_frame',-8,5,.64)]],
    ['album','专辑',[box(15.75,11.25,21,21.25),poly('11.25,16.25 11.25,36.75 31.75,36.75'),path('M26.85 25.25V19.05Q26.85 16.3 29.35 17.35L30.2 17.85'),dot(25.2,25.3,2.38)],'',{layoutScale:1,offset:[0,0]}],
    ['like','喜欢',[part('thumb_reaction')],'点赞 thumbs up',{layoutScale:1,offset:[0,0]}],
    ['dislike','不喜欢',[part('thumb_reaction',0,0,1,180,true)],'反对 thumbs down',{layoutScale:1,offset:[0,0]}],
    ['subtitles','字幕',[part('media_outline'),path('M13 21H19 M24 21H35 M13 27H25 M30 27H35')]],
    ['live_broadcast','直播',[ring(24,24,3),path('M17 17A10 10 0 0 0 17 31 M31 17A10 10 0 0 1 31 31 M12 12A17 17 0 0 0 12 36 M36 12A17 17 0 0 1 36 36')]],
    ['subscribe','订阅',[path('M23 34H11Q9.5 34 9.5 32V16Q9.5 14 11.5 14H34.5Q36.5 14 36.5 16V24'),closed('19.5,20 26.5,24 19.5,28'),path('M33 27.5V38.5 M27.5 33H38.5')]],
  ]);
  const bars=(count,start=18)=>Array.from({length:count},(_,i)=>poly(`${start+i*5},36 ${start+i*5},${31-i*4}`));
  const assistGlyph=tone=>[
    ring(24,24,13,{fill:true,tone}),
    ring(24,24,7.2,{tone:'contrast',weight:.96}),
    path('M18 22.5Q24 25.8 30 22.5 M24 24.5V30',{tone:'contrast',weight:.96}),
  ];
  group('status',[
    ['signal_5g','5G 信号状态',[...bars(4,20),path('M11 11H17 M11 11V16Q17 14 17 19Q17 23 11 21 M27 12Q21 8 21 16T27 21V17H24')],'signal 5g'],
    ['network_4g','4G 网络',label('4G',false),'4g'],
    ['network_5g','5G 网络',label('5G',false),'5g'],
    ['no_signal','无移动信号',[...bars(4,16),part('off_slash')]],
    ['bluetooth_audio','蓝牙音频',[poly('9.5,15.5 28,30.75 18.75,38 18.75,10 28,17 9.5,32'),path('M31 19Q35 24 31 29 M35 15.75Q41.25 24 35 32.25')],'',{layoutScale:1,offset:[0,0]}],
    ['bluetooth_off','关闭蓝牙',[path('M13 16 34 32 24 39V9L34 16 13 32'),part('off_slash')]],
    ['danger','危险警示',[closed('24,9 40,37 8,37'),poly('24,19 24,27'),dot(24,32.5)].map(shape=>({...shape,tone:'danger'}))],
    ['warning','状态警告',[part('feedback_ring'),poly('24,17 24,25.75'),dot(24,31)].map(shape=>({...shape,tone:'warning'}))],
    ['favorite','已收藏',[poly('23,12 27,20 36,21 29,27 30.8,35 23,31 15.2,35 17,27 10,21 19,20',[],true,{fill:true,tone:'favorite'}),path('M30 31H38 M32 35H38',{tone:'favorite'})]],
    ['assist_active','辅助驾驶已启用',assistGlyph('accent')],
    ['parking_assist','泊车辅助已启用',assistGlyph('neutral')],
    ['battery_mid','电量中等',[],'battery',battery(14,'var(--hmi-status-warning,#B86E00)')],
    ['battery_mid_charging','中电量充电',[],'battery charge',battery(14,'var(--hmi-status-warning,#B86E00)',true)],
    ['turn_left','左转向灯已启用',[poly('10,24 23,13 23,19 38,19 38,29 23,29 23,35',[],true,{...filled,tone:'positive'})]],
    ['turn_right','右转向灯已启用',[poly('38,24 25,13 25,19 10,19 10,29 25,29 25,35',[],true,{...filled,tone:'positive'})]],
  ]);
});
