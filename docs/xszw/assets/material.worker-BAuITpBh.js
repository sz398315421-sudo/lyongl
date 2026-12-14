(function(){"use strict";var z=Uint8Array,J=Uint16Array,Me=Int32Array,Se=new z([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),Fe=new z([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),Le=new z([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),He=function(t,e){for(var n=new J(31),a=0;a<31;++a)n[a]=e+=1<<t[a-1];for(var o=new Me(n[30]),a=1;a<30;++a)for(var r=n[a];r<n[a+1];++r)o[r]=r-n[a]<<5|a;return{b:n,r:o}},Ve=He(Se,2),It=Ve.b,Ce=Ve.r;It[28]=258,Ce[258]=28;for(var Bt=He(Fe,0),ze=Bt.r,Pe=new J(32768),D=0;D<32768;++D){var re=(D&43690)>>1|(D&21845)<<1;re=(re&52428)>>2|(re&13107)<<2,re=(re&61680)>>4|(re&3855)<<4,Pe[D]=((re&65280)>>8|(re&255)<<8)>>1}for(var me=(function(t,e,n){for(var a=t.length,o=0,r=new J(e);o<a;++o)t[o]&&++r[t[o]-1];var i=new J(e);for(o=1;o<e;++o)i[o]=i[o-1]+r[o-1]<<1;var g;if(n){g=new J(1<<e);var l=15-e;for(o=0;o<a;++o)if(t[o])for(var v=o<<4|t[o],p=e-t[o],f=i[t[o]-1]++<<p,k=f|(1<<p)-1;f<=k;++f)g[Pe[f]>>l]=v}else for(g=new J(a),o=0;o<a;++o)t[o]&&(g[o]=Pe[i[t[o]-1]++]>>15-t[o]);return g}),se=new z(288),D=0;D<144;++D)se[D]=8;for(var D=144;D<256;++D)se[D]=9;for(var D=256;D<280;++D)se[D]=7;for(var D=280;D<288;++D)se[D]=8;for(var ye=new z(32),D=0;D<32;++D)ye[D]=5;var Gt=me(se,9,0),At=me(ye,5,0),qe=function(t){return(t+7)/8|0},Ke=function(t,e,n){return(n==null||n>t.length)&&(n=t.length),new z(t.subarray(e,n))},Et=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],ve=function(t,e,n){var a=new Error(e||Et[t]);if(a.code=t,Error.captureStackTrace&&Error.captureStackTrace(a,ve),!n)throw a;return a},ae=function(t,e,n){n<<=e&7;var a=e/8|0;t[a]|=n,t[a+1]|=n>>8},fe=function(t,e,n){n<<=e&7;var a=e/8|0;t[a]|=n,t[a+1]|=n>>8,t[a+2]|=n>>16},Oe=function(t,e){for(var n=[],a=0;a<t.length;++a)t[a]&&n.push({s:a,f:t[a]});var o=n.length,r=n.slice();if(!o)return{t:Ze,l:0};if(o==1){var i=new z(n[0].s+1);return i[n[0].s]=1,{t:i,l:1}}n.sort(function(h,u){return h.f-u.f}),n.push({s:-1,f:25001});var g=n[0],l=n[1],v=0,p=1,f=2;for(n[0]={s:-1,f:g.f+l.f,l:g,r:l};p!=o-1;)g=n[n[v].f<n[f].f?v++:f++],l=n[v!=p&&n[v].f<n[f].f?v++:f++],n[p++]={s:-1,f:g.f+l.f,l:g,r:l};for(var k=r[0].s,a=1;a<o;++a)r[a].s>k&&(k=r[a].s);var w=new J(k+1),s=Ie(n[p-1],w,0);if(s>e){var a=0,_=0,b=s-e,y=1<<b;for(r.sort(function(u,c){return w[c.s]-w[u.s]||u.f-c.f});a<o;++a){var x=r[a].s;if(w[x]>e)_+=y-(1<<s-w[x]),w[x]=e;else break}for(_>>=b;_>0;){var C=r[a].s;w[C]<e?_-=1<<e-w[C]++-1:++a}for(;a>=0&&_;--a){var P=r[a].s;w[P]==e&&(--w[P],++_)}s=e}return{t:new z(w),l:s}},Ie=function(t,e,n){return t.s==-1?Math.max(Ie(t.l,e,n+1),Ie(t.r,e,n+1)):e[t.s]=n},Je=function(t){for(var e=t.length;e&&!t[--e];);for(var n=new J(++e),a=0,o=t[0],r=1,i=function(l){n[a++]=l},g=1;g<=e;++g)if(t[g]==o&&g!=e)++r;else{if(!o&&r>2){for(;r>138;r-=138)i(32754);r>2&&(i(r>10?r-11<<5|28690:r-3<<5|12305),r=0)}else if(r>3){for(i(o),--r;r>6;r-=6)i(8304);r>2&&(i(r-3<<5|8208),r=0)}for(;r--;)i(o);r=1,o=t[g]}return{c:n.subarray(0,a),n:e}},he=function(t,e){for(var n=0,a=0;a<e.length;++a)n+=t[a]*e[a];return n},Xe=function(t,e,n){var a=n.length,o=qe(e+2);t[o]=a&255,t[o+1]=a>>8,t[o+2]=t[o]^255,t[o+3]=t[o+1]^255;for(var r=0;r<a;++r)t[o+r+4]=n[r];return(o+4+a)*8},Qe=function(t,e,n,a,o,r,i,g,l,v,p){ae(e,p++,n),++o[256];for(var f=Oe(o,15),k=f.t,w=f.l,s=Oe(r,15),_=s.t,b=s.l,y=Je(k),x=y.c,C=y.n,P=Je(_),h=P.c,u=P.n,c=new J(19),d=0;d<x.length;++d)++c[x[d]&31];for(var d=0;d<h.length;++d)++c[h[d]&31];for(var m=Oe(c,7),S=m.t,M=m.l,F=19;F>4&&!S[Le[F-1]];--F);var O=v+5<<3,I=he(o,se)+he(r,ye)+i,B=he(o,k)+he(r,_)+i+14+3*F+he(c,S)+2*c[16]+3*c[17]+7*c[18];if(l>=0&&O<=I&&O<=B)return Xe(e,p,t.subarray(l,l+v));var G,A,R,T;if(ae(e,p,1+(B<I)),p+=2,B<I){G=me(k,w,0),A=k,R=me(_,b,0),T=_;var U=me(S,M,0);ae(e,p,C-257),ae(e,p+5,u-1),ae(e,p+10,F-4),p+=14;for(var d=0;d<F;++d)ae(e,p+3*d,S[Le[d]]);p+=3*F;for(var j=[x,h],te=0;te<2;++te)for(var X=j[te],d=0;d<X.length;++d){var V=X[d]&31;ae(e,p,U[V]),p+=S[V],V>15&&(ae(e,p,X[d]>>5&127),p+=X[d]>>12)}}else G=Gt,A=se,R=At,T=ye;for(var d=0;d<g;++d){var H=a[d];if(H>255){var V=H>>18&31;fe(e,p,G[V+257]),p+=A[V+257],V>7&&(ae(e,p,H>>23&31),p+=Se[V]);var de=H&31;fe(e,p,R[de]),p+=T[de],de>3&&(fe(e,p,H>>5&8191),p+=Fe[de])}else fe(e,p,G[H]),p+=A[H]}return fe(e,p,G[256]),p+A[256]},Tt=new Me([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),Ze=new z(0),Rt=function(t,e,n,a,o,r){var i=r.z||t.length,g=new z(a+i+5*(1+Math.ceil(i/7e3))+o),l=g.subarray(a,g.length-o),v=r.l,p=(r.r||0)&7;if(e){p&&(l[0]=r.r>>3);for(var f=Tt[e-1],k=f>>13,w=f&8191,s=(1<<n)-1,_=r.p||new J(32768),b=r.h||new J(s+1),y=Math.ceil(n/3),x=2*y,C=function(Ue){return(t[Ue]^t[Ue+1]<<y^t[Ue+2]<<x)&s},P=new Me(25e3),h=new J(288),u=new J(32),c=0,d=0,m=r.i||0,S=0,M=r.w||0,F=0;m+2<i;++m){var O=C(m),I=m&32767,B=b[O];if(_[I]=B,b[O]=I,M<=m){var G=i-m;if((c>7e3||S>24576)&&(G>423||!v)){p=Qe(t,l,0,P,h,u,d,S,F,m-F,p),S=c=d=0,F=m;for(var A=0;A<286;++A)h[A]=0;for(var A=0;A<30;++A)u[A]=0}var R=2,T=0,U=w,j=I-B&32767;if(G>2&&O==C(m-j))for(var te=Math.min(k,G)-1,X=Math.min(32767,m),V=Math.min(258,G);j<=X&&--U&&I!=B;){if(t[m+R]==t[m+R-j]){for(var H=0;H<V&&t[m+H]==t[m+H-j];++H);if(H>R){if(R=H,T=j,H>te)break;for(var de=Math.min(j,H-2),Ft=0,A=0;A<de;++A){var Ne=m-j+A&32767,Wn=_[Ne],Ct=Ne-Wn&32767;Ct>Ft&&(Ft=Ct,B=Ne)}}}I=B,B=_[I],j+=I-B&32767}if(T){P[S++]=268435456|Ce[R]<<18|ze[T];var Pt=Ce[R]&31,Ot=ze[T]&31;d+=Se[Pt]+Fe[Ot],++h[257+Pt],++u[Ot],M=m+R,++c}else P[S++]=t[m],++h[t[m]]}}for(m=Math.max(m,M);m<i;++m)P[S++]=t[m],++h[t[m]];p=Qe(t,l,v,P,h,u,d,S,F,m-F,p),v||(r.r=p&7|l[p/8|0]<<3,p-=7,r.h=b,r.p=_,r.i=m,r.w=M)}else{for(var m=r.w||0;m<i+v;m+=65535){var We=m+65535;We>=i&&(l[p/8|0]=v,We=i),p=Xe(l,p+1,t.subarray(m,We))}r.i=i}return Ke(g,0,a+qe(p)+o)},Dt=(function(){for(var t=new Int32Array(256),e=0;e<256;++e){for(var n=e,a=9;--a;)n=(n&1&&-306674912)^n>>>1;t[e]=n}return t})(),jt=function(){var t=-1;return{p:function(e){for(var n=t,a=0;a<e.length;++a)n=Dt[n&255^e[a]]^n>>>8;t=n},d:function(){return~t}}},Ye=function(){var t=1,e=0;return{p:function(n){for(var a=t,o=e,r=n.length|0,i=0;i!=r;){for(var g=Math.min(i+2655,r);i<g;++i)o+=a+=n[i];a=(a&65535)+15*(a>>16),o=(o&65535)+15*(o>>16)}t=a,e=o},d:function(){return t%=65521,e%=65521,(t&255)<<24|(t&65280)<<8|(e&255)<<8|e>>8}}},$e=function(t,e,n,a,o){if(!o&&(o={l:1},e.dictionary)){var r=e.dictionary.subarray(-32768),i=new z(r.length+t.length);i.set(r),i.set(t,r.length),t=i,o.w=r.length}return Rt(t,e.level==null?6:e.level,e.mem==null?o.l?Math.ceil(Math.max(8,Math.min(13,Math.log(t.length)))*1.5):20:12+e.mem,n,a,o)},et=function(t,e){var n={};for(var a in t)n[a]=t[a];for(var a in e)n[a]=e[a];return n},L=function(t,e,n){for(;n;++e)t[e]=n,n>>>=8},Nt=function(t,e){var n=e.level,a=n==0?0:n<6?1:n==9?3:2;if(t[0]=120,t[1]=a<<6|(e.dictionary&&32),t[1]|=31-(t[0]<<8|t[1])%31,e.dictionary){var o=Ye();o.p(e.dictionary),L(t,2,o.d())}};function Wt(t,e){return $e(t,e||{},0,0)}function Ut(t,e){e||(e={});var n=Ye();n.p(t);var a=$e(t,e,e.dictionary?6:2,4);return Nt(a,e),L(a,a.length-4,n.d()),a}var tt=function(t,e,n,a){for(var o in t){var r=t[o],i=e+o,g=a;Array.isArray(r)&&(g=et(a,r[1]),r=r[0]),ArrayBuffer.isView(r)?n[i]=[r,g]:(n[i+="/"]=[new z(0),g],tt(r,i,n,a))}},nt=typeof TextEncoder<"u"&&new TextEncoder,Lt=typeof TextDecoder<"u"&&new TextDecoder,Ht=0;try{Lt.decode(Ze,{stream:!0}),Ht=1}catch{}function at(t,e){var n;if(nt)return nt.encode(t);for(var a=t.length,o=new z(t.length+(t.length>>1)),r=0,i=function(v){o[r++]=v},n=0;n<a;++n){if(r+5>o.length){var g=new z(r+8+(a-n<<1));g.set(o),o=g}var l=t.charCodeAt(n);l<128||e?i(l):l<2048?(i(192|l>>6),i(128|l&63)):l>55295&&l<57344?(l=65536+(l&1047552)|t.charCodeAt(++n)&1023,i(240|l>>18),i(128|l>>12&63),i(128|l>>6&63),i(128|l&63)):(i(224|l>>12),i(128|l>>6&63),i(128|l&63))}return Ke(o,0,r)}var Be=function(t){var e=0;if(t)for(var n in t){var a=t[n].length;a>65535&&ve(9),e+=a+4}return e},ot=function(t,e,n,a,o,r,i,g){var l=a.length,v=n.extra,p=g&&g.length,f=Be(v);L(t,e,i!=null?33639248:67324752),e+=4,i!=null&&(t[e++]=20,t[e++]=n.os),t[e]=20,e+=2,t[e++]=n.flag<<1|(r<0&&8),t[e++]=o&&8,t[e++]=n.compression&255,t[e++]=n.compression>>8;var k=new Date(n.mtime==null?Date.now():n.mtime),w=k.getFullYear()-1980;if((w<0||w>119)&&ve(10),L(t,e,w<<25|k.getMonth()+1<<21|k.getDate()<<16|k.getHours()<<11|k.getMinutes()<<5|k.getSeconds()>>1),e+=4,r!=-1&&(L(t,e,n.crc),L(t,e+4,r<0?-r-2:r),L(t,e+8,n.size)),L(t,e+12,l),L(t,e+14,f),e+=16,i!=null&&(L(t,e,p),L(t,e+6,n.attrs),L(t,e+10,i),e+=14),t.set(a,e),e+=l,f)for(var s in v){var _=v[s],b=_.length;L(t,e,+s),L(t,e+2,b),t.set(_,e+4),e+=4+b}return p&&(t.set(g,e),e+=p),e},Vt=function(t,e,n,a,o){L(t,e,101010256),L(t,e+8,n),L(t,e+10,n),L(t,e+12,a),L(t,e+16,o)};function zt(t,e){e||(e={});var n={},a=[];tt(t,"",n,e);var o=0,r=0;for(var i in n){var g=n[i],l=g[0],v=g[1],p=v.level==0?0:8,f=at(i),k=f.length,w=v.comment,s=w&&at(w),_=s&&s.length,b=Be(v.extra);k>65535&&ve(11);var y=p?Wt(l,v):l,x=y.length,C=jt();C.p(l),a.push(et(v,{size:l.length,crc:C.d(),c:y,f,m:s,u:k!=i.length||s&&w.length!=_,o,compression:p})),o+=30+k+b+x,r+=76+2*(k+b)+(_||0)+x}for(var P=new z(r+22),h=o,u=r-o,c=0;c<a.length;++c){var f=a[c];ot(P,f.o,f,f.f,f.u,f.c.length);var d=30+f.f.length+Be(f.extra);P.set(f.c,f.o+d),ot(P,o,f,f.f,f.u,f.c.length,f.o,f.m),o+=16+d+(f.m?f.m.length:0)}return Vt(P,o,a.length,u,h),P}const rt=new TextEncoder,it=t=>Math.max(0,Math.min(1,t)),qt=Uint32Array.from({length:256},(t,e)=>{let n=e;for(let a=0;a<8;a++)n=n>>>1^(n&1?3988292384:0);return n});function ge(t){const e=new Uint8Array(t.reduce((a,o)=>a+o.length,0));let n=0;for(const a of t)e.set(a,n),n+=a.length;return e}function Ge(t,e){const n=new Uint8Array(e.length+12),a=new DataView(n.buffer);a.setUint32(0,e.length),n.set(rt.encode(t),4),n.set(e,8);let o=4294967295;for(let r=4;r<n.length-4;r++)o=o>>>8^qt[(o^n[r])&255];return a.setUint32(n.length-4,o^4294967295),n}function Kt(t,e){const n=new Uint8Array(13),a=new DataView(n.buffer);a.setUint32(0,e),a.setUint32(4,e),n[8]=16,n[9]=6;const o=e*8+1,r=new Uint8Array(o*e);for(let i=0,g=0;i<e;i++){r[i*o]=1;let l=i*o+1;for(let v=0;v<e*4;v++,g++,l+=2){const p=Math.round(it(t[g])*65535),f=v>=4?Math.round(it(t[g-4])*65535):0;r[l]=(p>>>8)-(f>>>8),r[l+1]=(p&255)-(f&255)}}return ge([Uint8Array.of(137,80,78,71,13,10,26,10),Ge("IHDR",n),Ge("IDAT",Ut(r,{level:3})),Ge("IEND",new Uint8Array)])}function ie(t,e,n){const a=new Uint8Array(4);return new DataView(a.buffer).setUint32(0,n.length,!0),ge([rt.encode(t+"\0"+e+"\0"),a,n])}function Jt(t,e){const n=new Uint8Array(8);new DataView(n.buffer).setUint32(0,20000630,!0),n[4]=2;const a=new Uint8Array(16),o=new DataView(a.buffer);o.setInt32(8,e-1,!0),o.setInt32(12,e-1,!0);const r=Uint8Array.of(0,0,128,63),i=ge([...["A","B","G","R"].map(k=>Uint8Array.of(k.charCodeAt(0),0,2,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0)),Uint8Array.of(0)]),g=ge([n,ie("channels","chlist",i),ie("compression","compression",Uint8Array.of(0)),ie("dataWindow","box2i",a),ie("displayWindow","box2i",a),ie("lineOrder","lineOrder",Uint8Array.of(0)),ie("pixelAspectRatio","float",r),ie("screenWindowCenter","v2f",new Uint8Array(8)),ie("screenWindowWidth","float",r),Uint8Array.of(0)]),l=e*16,v=g.length+e*8,p=new Uint8Array(v+e*(l+8));p.set(g);const f=new DataView(p.buffer);for(let k=0;k<e;k++){let w=v+k*(l+8);f.setBigUint64(g.length+k*8,BigInt(w),!0),f.setInt32(w,k,!0),f.setUint32(w+4,l,!0),w+=8;for(let s=3;s>=0;s--)for(let _=0;_<e;_++,w+=4)f.setFloat32(w,t[(k*e+_)*4+s],!0)}return p}var Xt={format_version:1,settings:{resolution:2048,seed:0,normal_format:"OpenGl",height_scale:.14},nodes:{0:{kind:"tile_generator",params:{bevel:{type:"Float",value:.1},columns:{type:"Int",value:4},gap:{type:"Float",value:.01},luminance_jitter:{type:"Float",value:.2},offset:{type:"Float",value:.5},rows:{type:"Int",value:6},seed:{type:"Seed",value:1},size_jitter:{type:"Float",value:.05}},position:[-352.53195,450.61115]},1:{kind:"uniform_color",params:{color:{type:"Color",value:[.42,.4,.38,1]}},position:[0,624]},2:{kind:"uniform_color",params:{color:{type:"Color",value:[.55,.28,.2,1]}},position:[0,864]},3:{kind:"blend",params:{mode:{type:"Enum",value:"Copy"}},position:[264,624]},4:{kind:"clouds",params:{scale:{type:"Int",value:6},seed:{type:"Seed",value:7},softness:{type:"Float",value:.6}},position:[264,912]},5:{kind:"blend",params:{mode:{type:"Enum",value:"Multiply"},opacity:{type:"Float",value:.3}},position:[504,744]},6:{kind:"height_to_normal",params:{intensity:{type:"Float",value:2}},position:[504,504]},9:{kind:"output_base_color",params:{},position:[987.03864,744.862]},10:{kind:"output_normal",params:{},position:[750,500]},11:{kind:"output_height",params:{},position:[750,0]},12:{kind:"output_roughness",params:{},position:[990.9433,1029.8972]},14:{kind:"output_ambient_occlusion",params:{},position:[750,250]},15:{kind:"blend",params:{mode:{type:"Enum",value:"Multiply"},opacity:{type:"Float",value:.4}},position:[264,216]},16:{kind:"bevel",params:{convexity:{type:"Float",value:1},distance:{type:"Float",value:.155},tiling_mode:{type:"Enum",value:"Both (Seamless)"}},position:[0,216]},17:{kind:"height_to_ao",params:{intensity:{type:"Float",value:1.45},radius:{type:"Float",value:.007},tiling_mode:{type:"Enum",value:"Both (Seamless)"}},position:[505.89352,254.40236]},20:{kind:"invert",params:{},position:[504.11575,1039.7471]},21:{kind:"material_preset",params:{amount:{type:"Float",value:.5},preset:{type:"Enum",value:"Brick"}},position:[749.6177,747.9353]}},connections:[{from_node:1,from_port:"output",to_node:3,to_port:"base"},{from_node:2,from_port:"output",to_node:3,to_port:"blend"},{from_node:0,from_port:"output",to_node:3,to_port:"mask"},{from_node:3,from_port:"output",to_node:5,to_port:"base"},{from_node:4,from_port:"output",to_node:5,to_port:"blend"},{from_node:0,from_port:"output",to_node:5,to_port:"mask"},{from_node:6,from_port:"output",to_node:10,to_port:"input"},{from_node:4,from_port:"output",to_node:15,to_port:"blend"},{from_node:15,from_port:"output",to_node:11,to_port:"input"},{from_node:15,from_port:"output",to_node:6,to_port:"input"},{from_node:0,from_port:"output",to_node:16,to_port:"input"},{from_node:16,from_port:"output",to_node:15,to_port:"base"},{from_node:17,from_port:"output",to_node:14,to_port:"input"},{from_node:5,from_port:"output",to_node:21,to_port:"base_color"},{from_node:21,from_port:"base_color",to_node:9,to_port:"input"},{from_node:15,from_port:"output",to_node:20,to_port:"input"},{from_node:21,from_port:"roughness",to_node:12,to_port:"input"},{from_node:20,from_port:"output",to_node:21,to_port:"roughness"},{from_node:15,from_port:"output",to_node:17,to_port:"input"}],comments:{},frames:{}},Qt={format_version:1,settings:{resolution:512,seed:0,normal_format:"OpenGl",height_scale:.02},nodes:{0:{kind:"fractal_sum",params:{gain:{type:"Float",value:.5},octaves:{type:"Int",value:3},scale:{type:"Int",value:24},seed:{type:"Seed",value:21}},position:[0,0]},1:{kind:"directional_blur",params:{angle:{type:"Float",value:0},radius:{type:"Float",value:.04}},position:[250,0]},2:{kind:"height_to_normal",params:{intensity:{type:"Float",value:.6}},position:[500,0]},3:{kind:"levels",params:{out_high:{type:"Float",value:.45},out_low:{type:"Float",value:.25}},position:[500,250]},4:{kind:"material_preset",params:{amount:{type:"Float",value:.6},preset:{type:"Enum",value:"Stainless Steel"}},position:[750,0]},5:{kind:"uniform_color",params:{color:{type:"Color",value:[1,1,1,1]}},position:[0,250]},6:{kind:"output_base_color",params:{},position:[1e3,500]},7:{kind:"output_normal",params:{},position:[1e3,250]},8:{kind:"output_height",params:{},position:[1e3,0]},9:{kind:"output_roughness",params:{},position:[1e3,750]},10:{kind:"output_metallic",params:{},position:[1e3,1e3]},11:{kind:"output_ambient_occlusion",params:{},position:[1e3,1250]}},connections:[{from_node:0,from_port:"output",to_node:1,to_port:"input"},{from_node:1,from_port:"output",to_node:2,to_port:"input"},{from_node:1,from_port:"output",to_node:3,to_port:"input"},{from_node:1,from_port:"output",to_node:4,to_port:"base_color"},{from_node:3,from_port:"output",to_node:4,to_port:"roughness"},{from_node:4,from_port:"base_color",to_node:6,to_port:"input"},{from_node:2,from_port:"output",to_node:7,to_port:"input"},{from_node:1,from_port:"output",to_node:8,to_port:"input"},{from_node:4,from_port:"roughness",to_node:9,to_port:"input"},{from_node:4,from_port:"metallic",to_node:10,to_port:"input"},{from_node:5,from_port:"output",to_node:11,to_port:"input"}],comments:{},frames:{}},Zt={format_version:1,settings:{resolution:512,seed:0,normal_format:"OpenGl",height_scale:.03},nodes:{0:{kind:"thread_shape",params:{plies:{type:"Int",value:3}},position:[0,0]},1:{kind:"fabric_generator",params:{columns:{type:"Int",value:24},rows:{type:"Int",value:24},weave_type:{type:"Enum",value:"Plain Weave"}},position:[250,0]},2:{kind:"fractal_sum",params:{gain:{type:"Float",value:.5},octaves:{type:"Int",value:4},scale:{type:"Int",value:32},seed:{type:"Seed",value:32}},position:[0,310]},3:{kind:"blend",params:{mode:{type:"Enum",value:"Overlay"},opacity:{type:"Float",value:.3}},position:[500,250]},4:{kind:"gradient_map",params:{gradient:{type:"Gradient",value:[{position:0,color:[.1,.16,.3,1]},{position:1,color:[.22,.32,.52,1]}]}},position:[750,0]},5:{kind:"gradient_map",params:{gradient:{type:"Gradient",value:[{position:0,color:[.12,.16,.35,1]},{position:.5,color:[.55,.3,.12,1]},{position:1,color:[.8,.75,.6,1]}]}},position:[500,0]},6:{kind:"blend",params:{mode:{type:"Enum",value:"Copy"},opacity:{type:"Float",value:.5}},position:[1e3,0]},7:{kind:"height_to_normal",params:{intensity:{type:"Float",value:.8}},position:[750,250]},8:{kind:"uniform_color",params:{color:{type:"Color",value:[.9,.9,.9,1]}},position:[0,560]},9:{kind:"uniform_color",params:{color:{type:"Color",value:[0,0,0,1]}},position:[0,810]},10:{kind:"output_base_color",params:{},position:[1250,0]},11:{kind:"output_normal",params:{},position:[1250,750]},12:{kind:"output_height",params:{},position:[1250,250]},13:{kind:"output_roughness",params:{},position:[1250,1e3]},14:{kind:"output_metallic",params:{},position:[1250,1250]},15:{kind:"output_ambient_occlusion",params:{},position:[1250,500]}},connections:[{from_node:0,from_port:"height",to_node:1,to_port:"fiber"},{from_node:0,from_port:"ply_id",to_node:1,to_port:"fiber_ply_id"},{from_node:1,from_port:"output",to_node:3,to_port:"base"},{from_node:2,from_port:"output",to_node:3,to_port:"blend"},{from_node:3,from_port:"output",to_node:4,to_port:"input"},{from_node:1,from_port:"ply_id",to_node:5,to_port:"input"},{from_node:4,from_port:"output",to_node:6,to_port:"base"},{from_node:5,from_port:"output",to_node:6,to_port:"blend"},{from_node:3,from_port:"output",to_node:7,to_port:"input"},{from_node:6,from_port:"output",to_node:10,to_port:"input"},{from_node:7,from_port:"output",to_node:11,to_port:"input"},{from_node:3,from_port:"output",to_node:12,to_port:"input"},{from_node:8,from_port:"output",to_node:13,to_port:"input"},{from_node:9,from_port:"output",to_node:14,to_port:"input"},{from_node:3,from_port:"output",to_node:15,to_port:"input"}],comments:{},frames:{}},Yt={format_version:1,settings:{resolution:512,seed:0,normal_format:"OpenGl",height_scale:.03},nodes:{0:{kind:"perlin_noise",params:{octaves:{type:"Int",value:4},scale:{type:"Int",value:6},seed:{type:"Seed",value:2}},position:[0,0]},1:{kind:"gradient_map",params:{gradient:{type:"Gradient",value:[{position:0,color:[.05,.05,.2,1]},{position:.5,color:[.9,.45,.1,1]},{position:1,color:[1,1,1,1]}]}},position:[250,0]},2:{kind:"block_shift",params:{amount:{type:"Float",value:.25},columns:{type:"Int",value:12},direction:{type:"Enum",value:"Both"},max_offset:{type:"Float",value:.08},rows:{type:"Int",value:12},seed:{type:"Seed",value:3}},position:[500,0]},3:{kind:"channel_split",params:{offset_b:{type:"Vec2",value:[-.015,0]},offset_g:{type:"Vec2",value:[0,0]},offset_r:{type:"Vec2",value:[.015,0]},strength:{type:"Float",value:.8}},position:[750,0]},4:{kind:"ordered_dither",params:{cells:{type:"Int",value:96},levels:{type:"Int",value:5},mode:{type:"Enum",value:"Luminance"},pattern:{type:"Enum",value:"Bayer 4x4"},spread:{type:"Float",value:.8}},position:[1e3,0]},5:{kind:"output_base_color",params:{},position:[1250,0]}},connections:[{from_node:0,from_port:"output",to_node:1,to_port:"input"},{from_node:1,from_port:"output",to_node:2,to_port:"image"},{from_node:2,from_port:"output",to_node:3,to_port:"image"},{from_node:3,from_port:"output",to_node:4,to_port:"image"},{from_node:4,from_port:"output",to_node:5,to_port:"input"}],comments:{},frames:{}},$t={format_version:1,settings:{resolution:512,seed:0,normal_format:"OpenGl",height_scale:.06},nodes:{0:{kind:"panel_layout",params:{},position:[0,0]},1:{kind:"gradient_map",params:{gradient:{type:"Gradient",value:[{position:0,color:[.75,.75,.75,1]},{position:.2499,color:[.75,.75,.75,1]},{position:.2501,color:[1,1,1,1]},{position:.8499,color:[1,1,1,1]},{position:.8501,color:[1.25,1.25,1.25,1]},{position:1,color:[1.25,1.25,1.25,1]}]}},position:[250,0]},2:{kind:"bevel_profile",params:{depth:{type:"Float",value:.5},preset:{type:"Enum",value:"Round"},wall:{type:"Float",value:.35},width:{type:"Float",value:.006}},position:[250,250]},3:{kind:"blend",params:{mode:{type:"Enum",value:"Multiply"}},position:[500,0]},4:{kind:"fasteners",params:{head_height:{type:"Float",value:.22},head_radius:{type:"Float",value:.0055},kind:{type:"Enum",value:"Rivet Dome"},missing:{type:"Float",value:.04},seed:{type:"Seed",value:3},spacing:{type:"Float",value:.045}},position:[750,0]},5:{kind:"edge_wear",params:{amount:{type:"Float",value:.45}},position:[1e3,0]},6:{kind:"height_to_normal",params:{},position:[1250,0]},7:{kind:"height_to_ao",params:{},position:[1250,250]},8:{kind:"uniform_color",params:{color:{type:"Color",value:[.3,.31,.33,1]}},position:[0,370]},9:{kind:"uniform_color",params:{color:{type:"Color",value:[.45,.24,.11,1]}},position:[0,620]},10:{kind:"uniform_color",params:{color:{type:"Color",value:[.16,.1,.06,1]}},position:[0,870]},11:{kind:"blend",params:{mode:{type:"Enum",value:"Copy"}},position:[1250,500]},12:{kind:"blend",params:{mode:{type:"Enum",value:"Copy"}},position:[1500,0]},13:{kind:"uniform_color",params:{color:{type:"Color",value:[.18,.19,.2,1]}},position:[0,1120]},14:{kind:"blend",params:{mode:{type:"Enum",value:"Copy"},opacity:{type:"Float",value:.6}},position:[1750,0]},15:{kind:"uniform_color",params:{color:{type:"Color",value:[1,1,1,1]}},position:[0,1370]},16:{kind:"uniform_color",params:{color:{type:"Color",value:[.5,.5,.5,1]}},position:[0,1620]},17:{kind:"blend",params:{mode:{type:"Enum",value:"Add"}},position:[1250,790]},18:{kind:"blend",params:{mode:{type:"Enum",value:"Add"}},position:[1500,290]},19:{kind:"uniform_color",params:{color:{type:"Color",value:[.18,.18,.18,1]}},position:[0,1870]},20:{kind:"blend",params:{mode:{type:"Enum",value:"Subtract"}},position:[1250,1080]},21:{kind:"blend",params:{mode:{type:"Enum",value:"Subtract"}},position:[1500,580]},22:{kind:"output_base_color",params:{},position:[2e3,500]},23:{kind:"output_normal",params:{},position:[2e3,250]},24:{kind:"output_height",params:{},position:[2e3,0]},25:{kind:"output_ambient_occlusion",params:{},position:[2e3,750]},26:{kind:"output_roughness",params:{},position:[2e3,1e3]},27:{kind:"output_metallic",params:{},position:[2e3,1250]}},connections:[{from_node:0,from_port:"panel_id",to_node:1,to_port:"input"},{from_node:0,from_port:"sdf",to_node:2,to_port:"sdf"},{from_node:2,from_port:"height",to_node:3,to_port:"base"},{from_node:1,from_port:"output",to_node:3,to_port:"blend"},{from_node:0,from_port:"path",to_node:4,to_port:"path"},{from_node:3,from_port:"output",to_node:4,to_port:"base"},{from_node:0,from_port:"sdf",to_node:5,to_port:"sdf"},{from_node:4,from_port:"height",to_node:5,to_port:"height"},{from_node:5,from_port:"height",to_node:6,to_port:"input"},{from_node:5,from_port:"height",to_node:7,to_port:"input"},{from_node:8,from_port:"output",to_node:11,to_port:"base"},{from_node:9,from_port:"output",to_node:11,to_port:"blend"},{from_node:5,from_port:"wear",to_node:11,to_port:"mask"},{from_node:11,from_port:"output",to_node:12,to_port:"base"},{from_node:10,from_port:"output",to_node:12,to_port:"blend"},{from_node:5,from_port:"cavity",to_node:12,to_port:"mask"},{from_node:12,from_port:"output",to_node:14,to_port:"base"},{from_node:13,from_port:"output",to_node:14,to_port:"blend"},{from_node:4,from_port:"mask",to_node:14,to_port:"mask"},{from_node:16,from_port:"output",to_node:17,to_port:"base"},{from_node:15,from_port:"output",to_node:17,to_port:"blend"},{from_node:5,from_port:"wear",to_node:17,to_port:"mask"},{from_node:17,from_port:"output",to_node:18,to_port:"base"},{from_node:15,from_port:"output",to_node:18,to_port:"blend"},{from_node:5,from_port:"cavity",to_node:18,to_port:"mask"},{from_node:19,from_port:"output",to_node:20,to_port:"base"},{from_node:15,from_port:"output",to_node:20,to_port:"blend"},{from_node:5,from_port:"wear",to_node:20,to_port:"mask"},{from_node:20,from_port:"output",to_node:21,to_port:"base"},{from_node:15,from_port:"output",to_node:21,to_port:"blend"},{from_node:5,from_port:"cavity",to_node:21,to_port:"mask"},{from_node:14,from_port:"output",to_node:22,to_port:"input"},{from_node:6,from_port:"output",to_node:23,to_port:"input"},{from_node:5,from_port:"height",to_node:24,to_port:"input"},{from_node:7,from_port:"output",to_node:25,to_port:"input"},{from_node:18,from_port:"output",to_node:26,to_port:"input"},{from_node:21,from_port:"output",to_node:27,to_port:"input"}],comments:{},frames:{}},en={format_version:1,settings:{resolution:512,seed:0,normal_format:"OpenGl",height_scale:.12},nodes:{0:{kind:"voronoi",params:{jitter:{type:"Float",value:.85},mode:{type:"Enum",value:"F1"},scale:{type:"Int",value:5},seed:{type:"Seed",value:20}},position:[0,0]},1:{kind:"bevel",params:{convexity:{type:"Float",value:.5},distance:{type:"Float",value:.08}},position:[250,0]},2:{kind:"fractal_sum",params:{gain:{type:"Float",value:.55},octaves:{type:"Int",value:5},scale:{type:"Int",value:6},seed:{type:"Seed",value:12}},position:[0,250]},3:{kind:"blend",params:{mode:{type:"Enum",value:"Overlay"},opacity:{type:"Float",value:.3}},position:[500,0]},4:{kind:"voronoi",params:{jitter:{type:"Float",value:.9},mode:{type:"Enum",value:"Edges"},scale:{type:"Int",value:8},seed:{type:"Seed",value:11}},position:[0,500]},5:{kind:"voronoi",params:{jitter:{type:"Float",value:.95},mode:{type:"Enum",value:"Edges"},scale:{type:"Int",value:14},seed:{type:"Seed",value:17}},position:[0,750]},6:{kind:"blend",params:{mode:{type:"Enum",value:"Max"}},position:[250,250]},7:{kind:"uniform_color",params:{color:{type:"Color",value:[0,0,0,1]}},position:[0,1e3]},8:{kind:"blend",params:{mode:{type:"Enum",value:"Multiply"},opacity:{type:"Float",value:.85}},position:[750,290]},9:{kind:"gradient_map",params:{gradient:{type:"Gradient",value:[{position:0,color:[.12,.11,.1,1]},{position:.5,color:[.35,.33,.3,1]},{position:1,color:[.58,.55,.49,1]}]}},position:[1e3,0]},10:{kind:"fractal_sum",params:{gain:{type:"Float",value:.5},octaves:{type:"Int",value:3},scale:{type:"Int",value:3},seed:{type:"Seed",value:33}},position:[0,1250]},11:{kind:"blend",params:{mode:{type:"Enum",value:"Overlay"},opacity:{type:"Float",value:.3}},position:[1250,0]},12:{kind:"fractal_sum",params:{gain:{type:"Float",value:.6},octaves:{type:"Int",value:2},scale:{type:"Int",value:4},seed:{type:"Seed",value:44}},position:[0,1500]},13:{kind:"threshold",params:{threshold:{type:"Float",value:.6}},position:[250,540]},14:{kind:"invert",params:{},position:[500,290]},15:{kind:"blend",params:{mode:{type:"Enum",value:"Multiply"}},position:[750,0]},16:{kind:"uniform_color",params:{color:{type:"Color",value:[.22,.35,.16,1]}},position:[0,1750]},17:{kind:"blend",params:{mode:{type:"Enum",value:"Copy"},opacity:{type:"Float",value:.8}},position:[1500,0]},18:{kind:"height_to_normal",params:{intensity:{type:"Float",value:1.5}},position:[1e3,250]},19:{kind:"uniform_color",params:{color:{type:"Color",value:[.85,.85,.85,1]}},position:[0,2e3]},20:{kind:"uniform_color",params:{color:{type:"Color",value:[0,0,0,1]}},position:[0,2250]},21:{kind:"output_base_color",params:{},position:[1750,0]},22:{kind:"output_normal",params:{},position:[1750,750]},23:{kind:"output_height",params:{},position:[1750,250]},24:{kind:"output_roughness",params:{},position:[1750,1e3]},25:{kind:"output_metallic",params:{},position:[1750,1250]},26:{kind:"output_ambient_occlusion",params:{},position:[1750,500]}},connections:[{from_node:0,from_port:"output",to_node:1,to_port:"input"},{from_node:1,from_port:"output",to_node:3,to_port:"base"},{from_node:2,from_port:"output",to_node:3,to_port:"blend"},{from_node:4,from_port:"output",to_node:6,to_port:"base"},{from_node:5,from_port:"output",to_node:6,to_port:"blend"},{from_node:3,from_port:"output",to_node:8,to_port:"base"},{from_node:7,from_port:"output",to_node:8,to_port:"blend"},{from_node:6,from_port:"output",to_node:8,to_port:"mask"},{from_node:8,from_port:"output",to_node:9,to_port:"input"},{from_node:9,from_port:"output",to_node:11,to_port:"base"},{from_node:10,from_port:"output",to_node:11,to_port:"blend"},{from_node:12,from_port:"output",to_node:13,to_port:"input"},{from_node:6,from_port:"output",to_node:14,to_port:"input"},{from_node:13,from_port:"output",to_node:15,to_port:"base"},{from_node:14,from_port:"output",to_node:15,to_port:"blend"},{from_node:11,from_port:"output",to_node:17,to_port:"base"},{from_node:16,from_port:"output",to_node:17,to_port:"blend"},{from_node:15,from_port:"output",to_node:17,to_port:"mask"},{from_node:8,from_port:"output",to_node:18,to_port:"input"},{from_node:17,from_port:"output",to_node:21,to_port:"input"},{from_node:18,from_port:"output",to_node:22,to_port:"input"},{from_node:8,from_port:"output",to_node:23,to_port:"input"},{from_node:19,from_port:"output",to_node:24,to_port:"input"},{from_node:20,from_port:"output",to_node:25,to_port:"input"},{from_node:8,from_port:"output",to_node:26,to_port:"input"}],comments:{},frames:{}},tn={format_version:1,settings:{resolution:512,seed:0,normal_format:"OpenGl",height_scale:.05},nodes:{0:{kind:"tile_generator",params:{bevel:{type:"Float",value:.05},columns:{type:"Int",value:10},gap:{type:"Float",value:.025},layout:{type:"Enum",value:"Herringbone"},luminance_jitter:{type:"Float",value:.5},offset:{type:"Float",value:0},seed:{type:"Seed",value:41},size_jitter:{type:"Float",value:0}},position:[0,0]},1:{kind:"gradient_map",params:{gradient:{type:"Gradient",value:[{position:0,color:[.06676761,.060221728,.0555461,1]},{position:.5,color:[.34676555,.26153266,.19334643,1]},{position:1,color:[.7729863,.60969305,.44639957,1]}]}},position:[250,0]},2:{kind:"fractal_sum",params:{gain:{type:"Float",value:.5},octaves:{type:"Int",value:4},scale:{type:"Int",value:8},seed:{type:"Seed",value:41}},position:[-4.3450513,991.71576]},3:{kind:"perlin_noise",params:{octaves:{type:"Int",value:2},scale:{type:"Int",value:4},seed:{type:"Seed",value:7}},position:[-3.6634722,1234.8595]},4:{kind:"warp",params:{amount:{type:"Float",value:.04}},position:[250,1e3]},5:{kind:"blend",params:{mode:{type:"Enum",value:"Multiply"},opacity:{type:"Float",value:.25}},position:[500,0]},6:{kind:"anisotropic_noise",params:{octaves:{type:"Int",value:3},scale_x:{type:"Int",value:1},scale_y:{type:"Int",value:27},seed:{type:"Seed",value:60}},position:[251.18213,499.11487]},7:{kind:"perlin_noise",params:{octaves:{type:"Int",value:2},persistence:{type:"Float",value:.75},scale:{type:"Int",value:6},seed:{type:"Seed",value:61}},position:[-3.8894386,750.4277]},8:{kind:"levels",params:{gamma:{type:"Float",value:1.2},in_high:{type:"Float",value:.72},in_low:{type:"Float",value:.21},out_low:{type:"Float",value:0}},position:[250.28256,747.71814]},9:{kind:"warp",params:{amount:{type:"Float",value:.08}},position:[546.635,492.11398]},10:{kind:"uniform_color",params:{color:{type:"Color",value:[.20725513,.13642149,.09392131,1]}},position:[753.88635,67.38611]},11:{kind:"threshold",params:{threshold:{type:"Float",value:.05}},position:[250,250]},12:{kind:"blend",params:{mode:{type:"Enum",value:"Multiply"},opacity:{type:"Float",value:.89}},position:[771.44824,486.41293]},13:{kind:"blend",params:{mode:{type:"Enum",value:"Copy"},opacity:{type:"Float",value:.6}},position:[1e3,0]},14:{kind:"height_to_normal",params:{intensity:{type:"Float",value:.2}},position:[999.7451,491.86188]},15:{kind:"height_to_ao",params:{},position:[1003.76154,761.2278]},16:{kind:"uniform_color",params:{color:{type:"Color",value:[.6027446,.6027446,.6027446,1]}},position:[1008.75336,1000.6947]},17:{kind:"uniform_color",params:{color:{type:"Color",value:[0,0,0,1]}},position:[1008.60925,1253.9491]},18:{kind:"output_base_color",params:{},position:[1250,250]},19:{kind:"output_normal",params:{},position:[1250,500]},20:{kind:"output_height",params:{},position:[1250,0]},21:{kind:"output_roughness",params:{},position:[1250,1e3]},22:{kind:"output_metallic",params:{},position:[1250,1250]},23:{kind:"output_ambient_occlusion",params:{},position:[1250,750]}},connections:[{from_node:0,from_port:"output",to_node:1,to_port:"input"},{from_node:2,from_port:"output",to_node:4,to_port:"input"},{from_node:3,from_port:"output",to_node:4,to_port:"intensity"},{from_node:1,from_port:"output",to_node:5,to_port:"base"},{from_node:4,from_port:"output",to_node:5,to_port:"blend"},{from_node:7,from_port:"output",to_node:8,to_port:"input"},{from_node:6,from_port:"output",to_node:9,to_port:"input"},{from_node:8,from_port:"output",to_node:9,to_port:"intensity"},{from_node:0,from_port:"output",to_node:11,to_port:"input"},{from_node:9,from_port:"output",to_node:12,to_port:"base"},{from_node:11,from_port:"output",to_node:12,to_port:"blend"},{from_node:5,from_port:"output",to_node:13,to_port:"base"},{from_node:10,from_port:"output",to_node:13,to_port:"blend"},{from_node:12,from_port:"output",to_node:13,to_port:"mask"},{from_node:0,from_port:"output",to_node:15,to_port:"input"},{from_node:13,from_port:"output",to_node:18,to_port:"input"},{from_node:14,from_port:"output",to_node:19,to_port:"input"},{from_node:0,from_port:"output",to_node:20,to_port:"input"},{from_node:16,from_port:"output",to_node:21,to_port:"input"},{from_node:17,from_port:"output",to_node:22,to_port:"input"},{from_node:15,from_port:"output",to_node:23,to_port:"input"},{from_node:12,from_port:"output",to_node:14,to_port:"input"}],comments:{},frames:{}},nn={perlin_noise:{label:"Perlin Noise",family:"Generators/Noise",inputs:[],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{scale:{name:"Scale",type:"Int",value:4},octaves:{name:"Octaves",type:"Int",value:4},persistence:{name:"Persistence",type:"Float",value:.5},seed:{name:"Seed",type:"Seed",value:0},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},anisotropic_noise:{label:"Anisotropic Noise",family:"Generators/Noise",inputs:[],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{scale_x:{name:"Scale X",type:"Int",value:4},scale_y:{name:"Scale Y",type:"Int",value:16},octaves:{name:"Octaves",type:"Int",value:4},persistence:{name:"Persistence",type:"Float",value:.5},seed:{name:"Seed",type:"Seed",value:0},sharpness:{name:"Sharpness",type:"Float",value:1},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},gabor_noise:{label:"Gabor Noise",family:"Generators/Noise",inputs:[],outputs:[{id:"value",name:"Value",type:"Gray"},{id:"phasor",name:"Phasor",type:"Gray"},{id:"phase",name:"Phase",type:"Gray"},{id:"intensity",name:"Intensity",type:"Gray"},{id:"raw",name:"Raw",type:"Gray"}],fields:{cells:{name:"Cells",type:"Int",value:16},frequency:{name:"Frequency",type:"Float",value:48},angle:{name:"Angle",type:"Float",value:0},spread:{name:"Spread",type:"Float",value:0},impulses:{name:"Impulses",type:"Int",value:4},seed:{name:"Seed",type:"Seed",value:1}}},levels:{label:"Levels",family:"Filters/Adjustments",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{in_low:{name:"In Low",type:"Float",value:0},in_high:{name:"In High",type:"Float",value:1},gamma:{name:"Gamma",type:"Float",value:1},out_low:{name:"Out Low",type:"Float",value:0},out_high:{name:"Out High",type:"Float",value:1}}},blend:{label:"Blend",family:"Filters/Blending & Masking",inputs:[{id:"base",name:"Base",type:"Color"},{id:"blend",name:"Blend",type:"Color"},{id:"mask",name:"Mask",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{mode:{name:"Mode",type:"Enum",value:"Copy",options:["Copy","Add","Subtract","Multiply","Screen","Overlay","Max","Min","Difference"]},opacity:{name:"Opacity",type:"Float",value:1}}},voronoi:{label:"Voronoi",family:"Generators/Noise",inputs:[],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{scale:{name:"Scale",type:"Int",value:4},jitter:{name:"Jitter",type:"Float",value:1},seed:{name:"Seed",type:"Seed",value:0},mode:{name:"Mode",type:"Enum",value:"F1",options:["F1","F2","F2-F1","Edges"]},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},fractal_sum:{label:"Fractal Sum",family:"Generators/Noise",inputs:[],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{base:{name:"Base Noise",type:"Enum",value:"Perlin",options:["Perlin","Voronoi"]},scale:{name:"Scale",type:"Int",value:4},octaves:{name:"Octaves",type:"Int",value:4},lacunarity:{name:"Lacunarity",type:"Float",value:2},gain:{name:"Gain",type:"Float",value:.5},seed:{name:"Seed",type:"Seed",value:0},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},tile_generator:{label:"Pattern Generator",family:"Generators/Patterns",inputs:[{id:"shape",name:"Shape",type:"Gray"},{id:"distribution_map",name:"Distribution Map",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{layout:{name:"Layout",type:"Enum",value:"Grid",options:["Grid","Herringbone"]},plank_length:{name:"Plank Length",type:"Float",value:2},plank_width:{name:"Plank Width",type:"Float",value:1},rows:{name:"Rows",type:"Int",value:6},columns:{name:"Columns",type:"Int",value:4},offset:{name:"Offset",type:"Float",value:0},gap:{name:"Gap",type:"Float",value:.04},overlap_blend_mode:{name:"Overlap Blend",type:"Enum",value:"Max",options:["Add","Max","Add Sub"]},overlap_opacity:{name:"Overlap Opacity",type:"Float",value:1},bevel:{name:"Edge Darkening",type:"Float",value:0},shape_size:{name:"Shape Size",type:"Float",value:.1},size_jitter:{name:"Size Jitter",type:"Float",value:0},rotation_jitter:{name:"Rotation Jitter",type:"Float",value:0},luminance_jitter:{name:"Luminance Jitter",type:"Float",value:0},seed:{name:"Seed",type:"Seed",value:0},luminance_seed:{name:"Luminance Seed",type:"Seed",value:0},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]},position_jitter:{name:"Position Jitter",type:"Float",value:0},position_seed:{name:"Position Seed",type:"Seed",value:0},mirror_jitter:{name:"Mirror Jitter",type:"Float",value:0},mirror_seed:{name:"Mirror Seed",type:"Seed",value:0},distribution_amount:{name:"Distribution Amount",type:"Float",value:1},distribution_seed:{name:"Distribution Seed",type:"Seed",value:0}}},fabric_generator:{label:"Fabric Generator",family:"Generators/Patterns",inputs:[{id:"fiber",name:"Thread",type:"Gray"},{id:"fiber_ply_id",name:"Thread Ply ID",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Gray"},{id:"ply_id",name:"Ply ID",type:"Gray"}],fields:{weave_type:{name:"Weave Type",type:"Enum",value:"Plain Weave",options:["Plain Weave","Twill","Herringbone","Rib Knit","Stockinette"]},rows:{name:"Rows",type:"Int",value:24},columns:{name:"Columns",type:"Int",value:24},thread_width:{name:"Thread Width",type:"Float",value:.85},thread_group_size:{name:"Thread Group Size",type:"Int",value:1},twill_count:{name:"Twill Count",type:"Int",value:4},rib_width:{name:"Rib Width",type:"Int",value:1},size_jitter:{name:"Size Jitter",type:"Float",value:.06},luminance_jitter:{name:"Luminance Jitter",type:"Float",value:.1},seed:{name:"Seed",type:"Seed",value:0}}},thread_shape:{label:"Thread",family:"Generators/Patterns",inputs:[],outputs:[{id:"height",name:"Height",type:"Gray"},{id:"ply_id",name:"Ply ID",type:"Gray"},{id:"fiber",name:"Fiber",type:"Gray"},{id:"mask",name:"Mask",type:"Gray"}],fields:{threads:{name:"Threads",type:"Int",value:4},thickness:{name:"Thickness",type:"Float",value:.8},plies:{name:"Plies",type:"Int",value:2},ply_direction:{name:"Ply Twist",type:"Enum",value:"S",options:["S","Z"]},twist_angle:{name:"Twist Angle",type:"Float",value:30},fiber_mode:{name:"Fiber Twist",type:"Enum",value:"Balanced",options:["Balanced","Crepe","None"]},fibers_per_ply:{name:"Fibers per Ply",type:"Int",value:7},fiber_depth:{name:"Fiber Depth",type:"Float",value:.12},cable_groups:{name:"Cable Groups",type:"Int",value:0},cable_angle:{name:"Cable Angle",type:"Float",value:25},seed:{name:"Seed",type:"Seed",value:1}}},scattered_streaks:{label:"Streaks",family:"Generators/Noise",inputs:[{id:"angle_map",name:"Angle Map",type:"Gray"}],outputs:[{id:"height",name:"Height",type:"Gray"},{id:"mask",name:"Mask",type:"Gray"},{id:"streak_id",name:"Streak ID",type:"Gray"},{id:"along",name:"Along",type:"Gray"},{id:"direction",name:"Direction",type:"Color"}],fields:{cells:{name:"Cells",type:"Int",value:24},per_cell:{name:"Per Cell",type:"Int",value:2},length:{name:"Length",type:"Float",value:.1},length_random:{name:"Length Random",type:"Float",value:.5},width:{name:"Width",type:"Float",value:.004},width_random:{name:"Width Random",type:"Float",value:.3},angle:{name:"Angle",type:"Float",value:0},angle_spread:{name:"Angle Spread",type:"Float",value:.05},bend:{name:"Bend",type:"Float",value:.03},taper:{name:"Taper",type:"Float",value:.35},profile:{name:"Profile",type:"Enum",value:"round",options:["round","soft","flat"]},brightness_random:{name:"Brightness Random",type:"Float",value:.5},blend:{name:"Blend",type:"Enum",value:"max",options:["max","add"]},seed:{name:"Seed",type:"Seed",value:1}}},path:{label:"Path",family:"Generators/Path",inputs:[{id:"reference",name:"Reference",type:"Path"},{id:"stamp",name:"Stamp",type:"Gray"}],outputs:[{id:"preview_mask",name:"Preview Mask",type:"Gray"},{id:"path",name:"Path",type:"Path"}],fields:{path:{name:"Path",type:"Path",value:{subpaths:[],wrap:!0}},show_curve:{name:"Show Curve",type:"Bool",value:!0},stamp_spacing:{name:"Stamp Spacing",type:"Float",value:.1},stamp_size:{name:"Stamp Size",type:"Float",value:.08},stamp_rotation:{name:"Stamp Rotation",type:"Float",value:0},stamp_align_to_curve:{name:"Align to Curve",type:"Bool",value:!0}}},image_trace:{label:"Image Trace",family:"Generators/Path",inputs:[{id:"image",name:"Image",type:"Color"}],outputs:[{id:"preview_mask",name:"Preview Mask",type:"Gray"},{id:"path",name:"Path",type:"Path"}],fields:{path:{name:"Path",type:"Path",value:{paths:[],wrap:!0}},threshold:{name:"Threshold",type:"Float",value:.5},invert:{name:"Invert",type:"Bool",value:!1},turn_policy:{name:"Turn Policy",type:"Enum",value:"Minority",options:["Minority","Majority","Black","White","Left","Right"]},despeckle:{name:"Despeckle",type:"Int",value:2},alpha_max:{name:"Alpha Max",type:"Float",value:1},optimize:{name:"Optimize",type:"Bool",value:!0},opt_tolerance:{name:"Tolerance",type:"Float",value:.2}}},path_simplify:{label:"Path Simplify",family:"Generators/Path",inputs:[{id:"input",name:"Path",type:"Path"}],outputs:[{id:"preview_mask",name:"Preview Mask",type:"Gray"},{id:"path",name:"Path",type:"Path"}],fields:{path:{name:"Path",type:"Path",value:{paths:[],wrap:!0}},tolerance:{name:"Tolerance",type:"Float",value:.002}}},path_to_mask:{label:"Path to Mask",family:"Generators/Path",inputs:[{id:"input",name:"Path",type:"Path"}],outputs:[{id:"output",name:"Mask",type:"Gray"}],fields:{mode:{name:"Mode",type:"Enum",value:"Fill",options:["Fill","Outline"]},outline_width:{name:"Outline Width",type:"Float",value:.01}}},path_to_sdf:{label:"Path to SDF",family:"Generators/Path",inputs:[{id:"input",name:"Path",type:"Path"}],outputs:[{id:"output",name:"Sdf",type:"Sdf"}],fields:{mode:{name:"Mode",type:"Enum",value:"Fill",options:["Fill","Stroke"]},width:{name:"Width",type:"Float",value:.012}}},fasteners:{label:"Fasteners",family:"Generators/Path",inputs:[{id:"path",name:"Path",type:"Path"},{id:"base",name:"Base",type:"Gray"}],outputs:[{id:"height",name:"Height",type:"Gray"},{id:"mask",name:"Mask",type:"Gray"},{id:"fastener_id",name:"Fastener ID",type:"Gray"}],fields:{kind:{name:"Kind",type:"Enum",value:"Rivet Dome",options:["Rivet Dome","Rivet Flush","Hex Bolt","Screw Slot","Screw Cross","Socket Cap"]},spacing:{name:"Spacing",type:"Float",value:.05},head_radius:{name:"Head Radius",type:"Float",value:.006},head_height:{name:"Head Height",type:"Float",value:.6},seed:{name:"Seed",type:"Seed",value:1},missing:{name:"Missing",type:"Float",value:0},rotate:{name:"Rotate",type:"Bool",value:!0}}},knit:{label:"Knit",family:"Generators/Patterns",inputs:[],outputs:[{id:"height",name:"Height",type:"Gray"},{id:"mask",name:"Mask",type:"Gray"},{id:"ply_id",name:"Ply ID",type:"Gray"},{id:"stitch_id",name:"Stitch ID",type:"Gray"},{id:"stitch_type",name:"Stitch Type",type:"Gray"}],fields:{preset:{name:"Preset",type:"Enum",value:"Jersey",options:["Jersey","Reverse Jersey","Purl","1x1 Rib","2x2 Rib","2x1 Rib","6x3 Rib","Interlock","Custom"]},chart:{name:"Chart",type:"Text",value:""},side:{name:"Side",type:"Enum",value:"Front",options:["Front","Back"]},wales:{name:"Wales",type:"Int",value:8},auto_courses:{name:"Auto Courses",type:"Bool",value:!0},courses:{name:"Courses",type:"Int",value:11},tension:{name:"Tension",type:"Enum",value:"Normal",options:["Loose","Normal","Tight"]},thickness:{name:"Thickness",type:"Float",value:0},loop_height:{name:"Loop Height",type:"Float",value:0},roundness:{name:"Roundness",type:"Float",value:1.5},depth:{name:"Depth",type:"Float",value:1.25},plies:{name:"Plies",type:"Int",value:1},ply_direction:{name:"Ply Twist",type:"Enum",value:"S",options:["S","Z"]},twist_angle:{name:"Twist Angle",type:"Float",value:30},rib_depth:{name:"Rib Depth",type:"Float",value:1.5},rib_compaction:{name:"Rib Compaction",type:"Float",value:.5},seed:{name:"Seed",type:"Seed",value:1}}},shape:{label:"Shape",family:"Generators/Patterns",inputs:[],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{kind:{name:"Kind",type:"Enum",value:"Disc",options:["Disc","Square","Polygon","Star","Leaf"]},sides:{name:"Sides",type:"Int",value:5},size:{name:"Size",type:"Float",value:.6},scale_x:{name:"Scale X",type:"Float",value:1},scale_y:{name:"Scale Y",type:"Float",value:1},softness:{name:"Softness",type:"Float",value:0},rotation:{name:"Rotation",type:"Float",value:0},offset_x:{name:"Offset X",type:"Float",value:0},offset_y:{name:"Offset Y",type:"Float",value:0},point_depth:{name:"Point Depth",type:"Float",value:.5},curvature_top:{name:"Curvature Top",type:"Float",value:.6},curvature_bottom:{name:"Curvature Bottom",type:"Float",value:.6},curvature_middle:{name:"Curvature Middle",type:"Float",value:.6},leaf_width:{name:"Leaf Width",type:"Float",value:.55},middle_position:{name:"Middle Position",type:"Float",value:.5}}},circular_pattern:{label:"Circular Pattern",family:"Generators/Patterns",inputs:[{id:"stamp",name:"Stamp",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{count:{name:"Count",type:"Int",value:8},radius:{name:"Radius",type:"Float",value:.35},offset_x:{name:"Offset X",type:"Float",value:0},offset_y:{name:"Offset Y",type:"Float",value:0},stamp_size:{name:"Stamp Size",type:"Float",value:.08},start_angle:{name:"Start Angle",type:"Float",value:0},align_to_tangent:{name:"Align to Tangent",type:"Bool",value:!0},rotation_jitter:{name:"Rotation Jitter",type:"Float",value:0},scale_jitter:{name:"Scale Jitter",type:"Float",value:0},position_jitter_radial:{name:"Position Jitter (Radial)",type:"Float",value:0},position_jitter_tangential:{name:"Position Jitter (Tangential)",type:"Float",value:0},seed:{name:"Seed",type:"Seed",value:0},wrap:{name:"Wrap",type:"Bool",value:!0}}},panel_layout:{label:"Panel Layout",family:"Generators/Patterns",inputs:[],outputs:[{id:"sdf",name:"Sdf",type:"Sdf"},{id:"panel_id",name:"Panel ID",type:"Gray"},{id:"panel_index",name:"Panel Index",type:"Gray"},{id:"uv_u",name:"Panel UV U",type:"Gray"},{id:"uv_v",name:"Panel UV V",type:"Gray"},{id:"seam",name:"Seam",type:"Gray"},{id:"path",name:"Path",type:"Path"}],fields:{seed:{name:"Seed",type:"Seed",value:3},grid_div:{name:"Grid Divisions",type:"Int",value:16},min_size:{name:"Min Size",type:"Float",value:.125},max_depth:{name:"Max Depth",type:"Int",value:6},min_depth:{name:"Min Depth",type:"Int",value:3},split_chance:{name:"Split Chance",type:"Float",value:.6},long_axis_bias:{name:"Long Axis Bias",type:"Float",value:.8},gap:{name:"Gap",type:"Float",value:.006},corner_radius:{name:"Corner Radius",type:"Float",value:.004},fastener_margin:{name:"Fastener Margin",type:"Float",value:.014},offset:{name:"Offset",type:"Bool",value:!0}}},type_text:{label:"Type",family:"Generators/Patterns",inputs:[],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{text:{name:"Text",type:"Text",value:"Type"},font_family:{name:"Font",type:"Text",value:""},size:{name:"Size",type:"Float",value:.2},tracking:{name:"Tracking",type:"Float",value:0},align:{name:"Align",type:"Enum",value:"Center",options:["Left","Center","Right"]}}},stitch:{label:"Stitch",family:"Generators/Patterns",inputs:[],outputs:[{id:"height",name:"Height",type:"Gray"},{id:"mask",name:"Mask",type:"Gray"},{id:"thread_id",name:"Thread ID",type:"Gray"},{id:"order",name:"Order",type:"Gray"},{id:"ply_id",name:"Ply ID",type:"Gray"},{id:"direction",name:"Direction",type:"Color"}],fields:{stitch:{name:"Stitch",type:"Enum",value:"running",options:["running","bean","stem","zigzag","satin","french_knot"]},look:{name:"Look",type:"Enum",value:"hand",options:["hand","machine"]},stitch_length_mm:{name:"Stitch Length (mm)",type:"Float",value:3},width_mm:{name:"Width (mm)",type:"Float",value:2.5},stem_width_mm:{name:"Stem Width (mm)",type:"Float",value:.45},density_mm:{name:"Density (mm)",type:"Float",value:.3825},bean_repeats:{name:"Bean Repeats",type:"Int",value:1},stem_side:{name:"Stem Side",type:"Enum",value:"stem",options:["stem","outline"]},zigzag_angle:{name:"Zigzag Angle",type:"Float",value:0},pull_comp_mm:{name:"Pull Compensation (mm)",type:"Float",value:0},thread_mm:{name:"Thread Diameter (mm)",type:"Float",value:.45},plies:{name:"Plies",type:"Int",value:2},twist_angle:{name:"Twist Angle",type:"Float",value:10},ply_direction:{name:"Ply Direction",type:"Enum",value:"S",options:["S","Z"]},regularity:{name:"Regularity",type:"Float",value:.7},knot_wraps:{name:"Knot Wraps",type:"Int",value:2},knot_strands:{name:"Knot Strands",type:"Int",value:2},knot_strand_mm:{name:"Knot Strand Diameter (mm)",type:"Float",value:.2},knot_looseness:{name:"Knot Looseness",type:"Float",value:.15},knot_look:{name:"Knot Look",type:"Enum",value:"hand",options:["hand","neat","loose"]},knot_twist_angle:{name:"Knot Twist Angle",type:"Float",value:10},height_range:{name:"Height Range",type:"Float",value:1},knot_height_range:{name:"Knot Height Range",type:"Float",value:4},seed:{name:"Seed",type:"Seed",value:1}}},gradient_linear:{label:"Gradient Linear",family:"Generators/Patterns",inputs:[],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{rotation:{name:"Rotation",type:"Enum",value:"0°",options:["0°","90°","180°","270°"]}}},gradient_radial:{label:"Gradient Radial",family:"Generators/Patterns",inputs:[],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{radius:{name:"Radius",type:"Float",value:.5}}},uniform_color:{label:"Uniform Color",family:"Generators/Patterns",inputs:[],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{color:{name:"Color",type:"Color",value:[.5,.5,.5,1]}}},image_import:{label:"Image Import",family:"Generators/Patterns",inputs:[],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{image:{name:"Image",type:"Image",value:{path:null,embedded_base64:null}},embed_in_graph:{name:"Embed in Graph File",type:"Bool",value:!1},grayscale:{name:"Convert to Grayscale",type:"Bool",value:!1}}},invert:{label:"Invert",family:"Filters/Adjustments",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{}},histogram_scan:{label:"Value Range",family:"Filters/Blending & Masking",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{position:{name:"Position",type:"Float",value:.5},contrast:{name:"Contrast",type:"Float",value:0}}},blur:{label:"Blur",family:"Filters/Spatial",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{radius:{name:"Radius",type:"Float",value:.01},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},distance_spread:{label:"Distance",family:"Filters/Spatial",inputs:[{id:"mask",name:"Mask",type:"Gray"},{id:"source",name:"Source",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"},{id:"cell_id",name:"Cell ID",type:"Gray"}],fields:{distance:{name:"Distance",type:"Float",value:.05},scale:{name:"Scale",type:"Float",value:1},threshold:{name:"Threshold",type:"Float",value:.5},combine_mode:{name:"Combine Mode",type:"Enum",value:"Combine",options:["Combine","Only Source"]},luminance_jitter:{name:"Luminance Jitter",type:"Float",value:0},luminance_seed:{name:"Luminance Seed",type:"Seed",value:0},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},bevel:{label:"Bevel",family:"Filters/Spatial",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{distance:{name:"Distance",type:"Float",value:.05},convexity:{name:"Convexity",type:"Float",value:.3},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},warp:{label:"Warp",family:"Filters/Spatial",inputs:[{id:"input",name:"Input",type:"Color"},{id:"intensity",name:"Intensity",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{amount:{name:"Amount",type:"Float",value:.05},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},transform2d:{label:"Transform 2D",family:"Filters/Spatial",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{offset_x:{name:"Offset X",type:"Float",value:0},offset_y:{name:"Offset Y",type:"Float",value:0},rotation:{name:"Rotation",type:"Float",value:0},scale_x:{name:"Scale X",type:"Float",value:1},scale_y:{name:"Scale Y",type:"Float",value:1},flip_x:{name:"Flip Horizontal",type:"Bool",value:!1},flip_y:{name:"Flip Vertical",type:"Bool",value:!1},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},height_to_normal:{label:"Height to Normal",family:"Converters",inputs:[{id:"input",name:"Input",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{intensity:{name:"Intensity",type:"Float",value:1},format:{name:"Format",type:"Enum",value:"OpenGL"},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},clamp:{label:"Clamp",family:"Filters/Adjustments",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{low:{name:"Low",type:"Float",value:0},high:{name:"High",type:"Float",value:1}}},threshold:{label:"Threshold",family:"Filters/Blending & Masking",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{threshold:{name:"Threshold",type:"Float",value:.5}}},grayscale_conversion:{label:"Grayscale Conversion",family:"Filters/Adjustments",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{}},checker:{label:"Checker",family:"Generators/Patterns",inputs:[],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{scale:{name:"Scale",type:"Int",value:8}}},dither_pattern:{label:"Dither Pattern",family:"Generators/Patterns",inputs:[],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{pattern:{name:"Pattern",type:"Enum",value:"Bayer 4x4",options:["Bayer 2x2","Bayer 4x4","Bayer 8x8","Blue Noise","Dot"]},cells_x:{name:"Cells X",type:"Int",value:64},cells_y:{name:"Cells Y",type:"Int",value:64},rotation:{name:"Rotation",type:"Enum",value:"0°",options:["0°","18.4°","26.6°","45°"]},dot_size:{name:"Dot Size",type:"Float",value:.6},seed:{name:"Seed",type:"Seed",value:0}}},hsl_adjust:{label:"HSL Adjust",family:"Filters/Adjustments",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{hue_shift:{name:"Hue Shift",type:"Float",value:0},saturation:{name:"Saturation",type:"Float",value:1},lightness:{name:"Lightness",type:"Float",value:0}}},color_match:{label:"Color Match",family:"Filters/Adjustments",inputs:[{id:"input",name:"Input",type:"Color"},{id:"reference",name:"Reference",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{amount:{name:"Amount",type:"Float",value:1},saturation:{name:"Saturation",type:"Float",value:1},crop_min:{name:"Crop Min",type:"Vec2",value:[0,0]},crop_max:{name:"Crop Max",type:"Vec2",value:[1,1]}}},material_preset:{label:"Material Presets",family:"Filters/Adjustments",inputs:[{id:"base_color",name:"Base Color",type:"Color"},{id:"roughness",name:"Roughness",type:"Gray"},{id:"metallic",name:"Metallic",type:"Gray"}],outputs:[{id:"base_color",name:"Base Color",type:"Color"},{id:"roughness",name:"Roughness",type:"Gray"},{id:"metallic",name:"Metallic",type:"Gray"}],fields:{preset:{name:"Preset",type:"Enum",value:"Aluminum",options:["Aluminum","Aluminum (Anodized Red)","Amber","Asphalt (Fresh)","Banana","Beer (Pale Lager)","Beryllium","Blackboard","Blood (Deoxygenated)","Blood (Oxygenated)","Bone","Brass","Brick","Car Paint","Cardboard","Carrot","Cast Iron","Cesium","Charcoal","Chocolate","Chromium","Clay","Cobalt","Coffee","Cola","Concrete","Cooking Oil","Copper","Cream","Diamond","Egg Shell (Brown)","Egg Shell (White)","Ethanol","Eye (Cornea)","Eye (Lens)","Eye (Sclera)","Gasoline","Germanium","Glass (Borosilicate)","Glass (Soda-lime)","Gold","Grass","Gray Card","Honey (Crystallized)","Honey (Liquid)","Ice","Iridium","Iron","Juice (Apple)","Juice (Cranberry)","Juice (Grape)","Juice (Ruby Grapefruit)","Juice (White Grapefruit)","Ketchup","Lead","Lemon","Lithium","Magnesium","Manganese","Marble","Mercury","Milk","MIT Black","Molybdenum","Musou Black","Nickel","Office Paper","Orange","Palladium","Pearl","Petroleum","Plastic (Acrylic)","Plastic (PC)","Plastic (PET)","Plastic (PLA)","Plastic (PP)","Plastic (PUR)","Plastic (PVC)","Platinum","Polystyrene (Foam)","Porcelain","Potassium","Quartz","Rubidium","Rust","Salt","Sand","Sapphire","Silicon","Silver","Skin I","Skin II","Skin III","Skin IV","Skin V","Skin VI","Snow","Soap Bubble","Sodium","Spectralon","Stainless Steel","Terracotta","Tire","Titanium","Titanium (Anodized)","Toilet Paper","Toner (Black)","Toothpaste","Tungsten","Vanadium","Vodka (40%)","Water","Whiteboard","Wine (Red)","Wine (White)","Zinc"]},amount:{name:"Amount",type:"Float",value:.5}}},curve:{label:"Curve",family:"Filters/Adjustments",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{v0:{name:"At 0.00",type:"Float",value:0},v1:{name:"At 0.25",type:"Float",value:.25},v2:{name:"At 0.50",type:"Float",value:.5},v3:{name:"At 0.75",type:"Float",value:.75},v4:{name:"At 1.00",type:"Float",value:1}}},gradient_map:{label:"Gradient Map",family:"Filters/Adjustments",inputs:[{id:"input",name:"Input",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{gradient:{name:"Gradient",type:"Gradient",value:[{position:0,color:[0,0,0,1]},{position:1,color:[1,1,1,1]}]}}},simplex_noise:{label:"Simplex Noise",family:"Generators/Noise",inputs:[],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{scale:{name:"Scale",type:"Int",value:4},octaves:{name:"Octaves",type:"Int",value:4},persistence:{name:"Persistence",type:"Float",value:.5},seed:{name:"Seed",type:"Seed",value:0},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},white_noise:{label:"White Noise",family:"Generators/Noise",inputs:[],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{scale_x:{name:"Scale X",type:"Int",value:16},scale_y:{name:"Scale Y",type:"Int",value:16},seed:{name:"Seed",type:"Seed",value:0}}},clouds:{label:"Clouds",family:"Generators/Noise",inputs:[],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{scale:{name:"Scale",type:"Int",value:4},softness:{name:"Softness",type:"Float",value:.5},seed:{name:"Seed",type:"Seed",value:0},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},directional_blur:{label:"Directional Blur",family:"Filters/Spatial",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{radius:{name:"Radius",type:"Float",value:.02},angle:{name:"Angle",type:"Float",value:0},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},directional_warp:{label:"Push Warp",family:"Filters/Spatial",inputs:[{id:"input",name:"Input",type:"Color"},{id:"intensity",name:"Intensity",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{angle:{name:"Angle",type:"Float",value:0},amount:{name:"Amount",type:"Float",value:.1},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},outline:{label:"Outline",family:"Filters/Spatial",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{mode:{name:"Mode",type:"Enum",value:"Contrast",options:["Contrast","Label"]},threshold:{name:"Threshold",type:"Float",value:.05},preblur:{name:"Preblur",type:"Float",value:0},width:{name:"Width",type:"Float",value:.01},rounding:{name:"Rounding",type:"Float",value:0},softness:{name:"Softness",type:"Float",value:0},invert:{name:"Invert",type:"Bool",value:!1},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},slope_blur:{label:"Flow Blur",family:"Filters/Spatial",inputs:[{id:"input",name:"Input",type:"Color"},{id:"control",name:"Control",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{radius:{name:"Radius",type:"Float",value:.03},strength:{name:"Strength",type:"Float",value:150},mode:{name:"Mode",type:"Enum",value:"Blur",options:["Blur","Min","Max","Chaos"]},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},height_to_ao:{label:"Height to AO",family:"Converters",inputs:[{id:"input",name:"Input",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{radius:{name:"Radius",type:"Float",value:.02},intensity:{name:"Intensity",type:"Float",value:.6},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},curvature_from_normal:{label:"Curvature from Normal",family:"Converters",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Gray"}],fields:{intensity:{name:"Intensity",type:"Float",value:4},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},distance_field:{label:"Distance Field",family:"Converters",inputs:[{id:"mask",name:"Mask",type:"Gray"}],outputs:[{id:"output",name:"Sdf",type:"Sdf"}],fields:{wrap:{name:"Wrap",type:"Bool",value:!0},threshold:{name:"Threshold",type:"Float",value:.5},max_distance:{name:"Max Distance",type:"Float",value:0}}},shape_boolean:{label:"Shape Boolean",family:"Converters",inputs:[{id:"a",name:"A",type:"Sdf"},{id:"b",name:"B",type:"Sdf"}],outputs:[{id:"sdf",name:"Sdf",type:"Sdf"},{id:"a_only",name:"A Only",type:"Gray"},{id:"b_only",name:"B Only",type:"Gray"},{id:"overlap",name:"Overlap",type:"Gray"},{id:"blend",name:"Blend",type:"Gray"}],fields:{op:{name:"Operation",type:"Enum",value:"Union",options:["Union","Subtract","Intersect"]},mode:{name:"Mode",type:"Enum",value:"Hard",options:["Hard","Smooth","Round","Chamfer","Groove"]},radius:{name:"Radius",type:"Float",value:.02},groove_depth:{name:"Groove Depth",type:"Float",value:.02},exact:{name:"Exact",type:"Bool",value:!0}}},redistance:{label:"Redistance",family:"Converters",inputs:[{id:"sdf",name:"Sdf",type:"Sdf"}],outputs:[{id:"output",name:"Sdf",type:"Sdf"}],fields:{wrap:{name:"Wrap",type:"Bool",value:!0}}},bevel_profile:{label:"Bevel Profile",family:"Converters",inputs:[{id:"sdf",name:"Sdf",type:"Sdf"}],outputs:[{id:"height",name:"Height",type:"Gray"},{id:"edge",name:"Edge",type:"Gray"},{id:"top",name:"Top",type:"Gray"},{id:"u",name:"U",type:"Gray"}],fields:{preset:{name:"Preset",type:"Enum",value:"Round",options:["Chamfer","Round","Cove","Ogee","Step","Lip","Flat","Custom"]},width:{name:"Width",type:"Float",value:.05},wall:{name:"Wall",type:"Float",value:0},depth:{name:"Depth",type:"Float",value:1},base:{name:"Base",type:"Float",value:0},inward:{name:"Inward",type:"Bool",value:!0},custom_y0:{name:"Custom Y 0.0",type:"Float",value:0},custom_y1:{name:"Custom Y 0.2",type:"Float",value:.6},custom_y2:{name:"Custom Y 0.6",type:"Float",value:.7},custom_y3:{name:"Custom Y 1.0",type:"Float",value:1}}},edge_wear:{label:"Edge Wear",family:"Converters",inputs:[{id:"sdf",name:"Sdf",type:"Sdf"},{id:"height",name:"Height",type:"Gray"}],outputs:[{id:"wear",name:"Wear",type:"Gray"},{id:"cavity",name:"Cavity",type:"Gray"},{id:"height",name:"Height",type:"Gray"}],fields:{band:{name:"Band",type:"Float",value:.012},amount:{name:"Amount",type:"Float",value:.5},falloff:{name:"Falloff",type:"Float",value:1.5},chip_cells:{name:"Chip Cells",type:"Int",value:24},softness:{name:"Softness",type:"Float",value:.08},seed:{name:"Seed",type:"Seed",value:7},cavity_width:{name:"Cavity Width",type:"Float",value:.006},curvature_sigma:{name:"Curvature Sigma",type:"Float",value:1.5},chip_depth:{name:"Chip Depth",type:"Float",value:.04}}},channel_pack:{label:"Channel Packer",family:"Converters",inputs:[{id:"r",name:"R (AO)",type:"Gray"},{id:"g",name:"G (Roughness)",type:"Gray"},{id:"b",name:"B (Metallic)",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{}},channel_split:{label:"Channel Split",family:"Filters/Glitch",inputs:[{id:"image",name:"Image",type:"Color"},{id:"mask",name:"Mask",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{offset_r:{name:"Offset R",type:"Vec2",value:[.01,0]},offset_g:{name:"Offset G",type:"Vec2",value:[0,0]},offset_b:{name:"Offset B",type:"Vec2",value:[-.01,0]},strength:{name:"Strength",type:"Float",value:1},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},block_shift:{label:"Block Shift",family:"Filters/Glitch",inputs:[{id:"image",name:"Image",type:"Color"},{id:"mask",name:"Mask",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{columns:{name:"Columns",type:"Int",value:8},rows:{name:"Rows",type:"Int",value:8},amount:{name:"Amount",type:"Float",value:.3},max_offset:{name:"Max Offset",type:"Float",value:.1},direction:{name:"Direction",type:"Enum",value:"Both",options:["Horizontal","Vertical","Both"]},seed:{name:"Seed",type:"Seed",value:0},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},scanline_jitter:{label:"Scanline Jitter",family:"Filters/Glitch",inputs:[{id:"image",name:"Image",type:"Color"},{id:"mask",name:"Mask",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{lines:{name:"Lines",type:"Int",value:32},amount:{name:"Amount",type:"Float",value:.3},max_offset:{name:"Max Offset",type:"Float",value:.05},orientation:{name:"Orientation",type:"Enum",value:"Horizontal",options:["Horizontal","Vertical"]},seed:{name:"Seed",type:"Seed",value:0},tiling_mode:{name:"Tiling",type:"Enum",value:"Both (Seamless)",options:["Both (Seamless)","Horizontal Only","Vertical Only","Off"]}}},ordered_dither:{label:"Ordered Dither",family:"Filters/Stylize",inputs:[{id:"image",name:"Image",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{pattern:{name:"Pattern",type:"Enum",value:"Bayer 4x4",options:["Bayer 2x2","Bayer 4x4","Bayer 8x8","Blue Noise"]},cells:{name:"Cells",type:"Int",value:64},levels:{name:"Levels",type:"Int",value:4},spread:{name:"Spread",type:"Float",value:1},bias:{name:"Bias",type:"Float",value:0},mode:{name:"Mode",type:"Enum",value:"Luminance",options:["Per Channel","Luminance"]},seed:{name:"Seed",type:"Seed",value:0}}},palette_dither:{label:"Palette Dither",family:"Filters/Stylize",inputs:[{id:"image",name:"Image",type:"Color"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{palette:{name:"Palette",type:"Gradient",value:[{position:0,color:[0,0,0,1]},{position:.5,color:[.5,.5,.5,1]},{position:1,color:[1,1,1,1]}]},pattern:{name:"Pattern",type:"Enum",value:"Bayer 4x4",options:["Bayer 2x2","Bayer 4x4","Bayer 8x8","Blue Noise"]},cells:{name:"Cells",type:"Int",value:64},spread:{name:"Spread",type:"Float",value:1},distance:{name:"Distance",type:"Enum",value:"Perceptual",options:["RGB","Perceptual"]},seed:{name:"Seed",type:"Seed",value:0}}},data_corrupt:{label:"Data Corrupt",family:"Filters/Glitch",inputs:[{id:"image",name:"Image",type:"Color"},{id:"mask",name:"Mask",type:"Gray"}],outputs:[{id:"output",name:"Output",type:"Color"}],fields:{columns:{name:"Columns",type:"Int",value:8},rows:{name:"Rows",type:"Int",value:8},amount:{name:"Amount",type:"Float",value:.2},effect:{name:"Effect",type:"Enum",value:"Mix",options:["Posterize","Channel Swap","Invert","Mix"]},seed:{name:"Seed",type:"Seed",value:0}}},output_base_color:{label:"Output: Base Color",family:"Output",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[],fields:{}},output_normal:{label:"Output: Normal",family:"Output",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[],fields:{}},output_roughness:{label:"Output: Roughness",family:"Output",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[],fields:{}},output_metallic:{label:"Output: Metallic",family:"Output",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[],fields:{}},output_height:{label:"Output: Height",family:"Output",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[],fields:{}},output_ambient_occlusion:{label:"Output: Ambient Occlusion",family:"Output",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[],fields:{}},output_orm:{label:"Output: ORM",family:"Output",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[],fields:{}},output_emissive:{label:"Output: Emissive",family:"Output",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[],fields:{}},output_alpha:{label:"Output: Alpha",family:"Output",inputs:[{id:"input",name:"Input",type:"Color"}],outputs:[],fields:{}}};const be=(t,e)=>Object.fromEntries(t.split("|").map((n,a)=>[n,e.split("|")[a]]));be("scale|octaves|persistence|seed|tiling_mode|scale_x|scale_y|sharpness|cells|frequency|angle|spread|impulses|in_low|in_high|gamma|out_low|out_high|mode|opacity|jitter|base|lacunarity|gain|layout|plank_length|plank_width|rows|columns|offset|gap|overlap_blend_mode|overlap_opacity|bevel|shape_size|size_jitter|rotation_jitter|luminance_jitter|luminance_seed|position_jitter|position_seed|mirror_jitter|mirror_seed|distribution_amount|distribution_seed|weave_type|thread_width|thread_group_size|twill_count|rib_width|threads|thickness|plies|ply_direction|twist_angle|fiber_mode|fibers_per_ply|fiber_depth|cable_groups|cable_angle|per_cell|length|length_random|width|width_random|angle_spread|bend|taper|profile|brightness_random|blend|path|show_curve|stamp_spacing|stamp_size|stamp_rotation|stamp_align_to_curve|threshold|invert|turn_policy|despeckle|alpha_max|optimize|opt_tolerance|tolerance|outline_width|kind|spacing|head_radius|head_height|missing|rotate|preset|chart|side|wales|auto_courses|courses|tension|loop_height|roundness|depth|rib_depth|rib_compaction|sides|size|softness|rotation|offset_x|offset_y|point_depth|curvature_top|curvature_bottom|curvature_middle|leaf_width|middle_position|count|radius|start_angle|align_to_tangent|scale_jitter|position_jitter_radial|position_jitter_tangential|wrap|grid_div|min_size|max_depth|min_depth|split_chance|long_axis_bias|corner_radius|fastener_margin|text|font_family|tracking|align|stitch|look|stitch_length_mm|width_mm|stem_width_mm|density_mm|bean_repeats|stem_side|zigzag_angle|pull_comp_mm|thread_mm|regularity|knot_wraps|knot_strands|knot_strand_mm|knot_looseness|knot_look|knot_twist_angle|height_range|knot_height_range|color|image|embed_in_graph|grayscale|position|contrast|distance|combine_mode|convexity|amount|flip_x|flip_y|intensity|format|low|high|pattern|cells_x|cells_y|dot_size|hue_shift|saturation|lightness|crop_min|crop_max|v0|v1|v2|v3|v4|gradient|preblur|rounding|strength|max_distance|op|groove_depth|exact|wall|inward|custom_y0|custom_y1|custom_y2|custom_y3|band|falloff|chip_cells|cavity_width|curvature_sigma|chip_depth|offset_r|offset_g|offset_b|max_offset|direction|lines|orientation|levels|bias|palette|effect","缩放|噪声层数|持续度|随机种子|平铺方式|横向缩放|纵向缩放|锐度|网格数|频率|角度|扩散|脉冲数|输入下限|输入上限|伽马|输出下限|输出上限|模式|不透明度|位置随机|基础噪声|频率倍率|衰减|排列方式|板条长度|板条宽度|行数|列数|偏移|间隙|重叠混合|重叠不透明度|边缘压暗|形状尺寸|尺寸随机|旋转随机|亮度随机|亮度种子|位置随机|位置种子|镜像随机|镜像种子|分布强度|分布种子|编织方式|线宽|每组纱线数|斜纹周期|罗纹宽度|纱线行数|纱线粗细|纱线股数|股线捻向|捻角|纤维捻向|每股纤维数|纤维深度|缆线组数|缆线捻角|每格数量|长度|长度随机|宽度|宽度随机|角度扩散|弯曲|收尖|轮廓|亮度随机|混合|路径|显示曲线|印章间距|印章尺寸|印章旋转|沿曲线对齐|阈值|反相|转向策略|去除杂点|圆角阈值|合并曲线|合并容差|简化容差|轮廓宽度|形状|间距|头部半径|头部高度|缺失比例|旋转|预设|针法图案|正反面|针织纵列|自动计算横列|针织横列|张力|线圈高度|圆润度|深度|罗纹深度|罗纹压缩|边数|尺寸|柔和度|旋转|横向偏移|纵向偏移|尖角深度|顶部曲率|底部曲率|中部曲率|叶片宽度|中点位置|数量|半径|起始角度|对齐切线|缩放随机|径向位置随机|切向位置随机|跨边平铺|网格分区|最小尺寸|最高层数|最低层数|拆分概率|长轴偏向|圆角半径|紧固件边距|内容|字体|字间距|对齐|针法|风格|针迹长度（毫米）|宽度（毫米）|茎缝宽度（毫米）|密度（毫米）|豆针重复数|茎缝侧向|锯齿角度|拉伸补偿（毫米）|线径（毫米）|规则度|打结绕圈数|结股数|结股直径（毫米）|绳结松紧|绳结样式|绳结捻角|高度范围|绳结高度范围|颜色|图像|嵌入工程文件|转为灰度|位置|对比度|距离|合成模式|曲率|强度|水平翻转|垂直翻转|强度|格式|下限|上限|图案|横向网格数|纵向网格数|网点尺寸|色相偏移|饱和度|明度|裁切下限|裁切上限|零点|四分之一|中点|四分之三|终点|颜色渐变|预先模糊|圆角|强度|最大距离|运算|凹槽深度|精确求解|侧壁高度|朝内|自定义高度一|自定义高度二|自定义高度三|自定义高度四|影响带宽|衰减|破损网格数|凹槽宽度|曲率平滑半径|破损深度|红色偏移|绿色偏移|蓝色偏移|最大偏移|方向|扫描线数量|方向|色阶数|偏差|调色板|效果"),be("Both (Seamless)|Horizontal Only|Vertical Only|Off|Copy|Add|Subtract|Multiply|Screen|Overlay|Max|Min|Difference|F1|F2|F2-F1|Edges|Perlin|Voronoi|Grid|Herringbone|Add Sub|Plain Weave|Twill|Rib Knit|Stockinette|S|Z|Balanced|Crepe|None|round|soft|flat|max|add|Minority|Majority|Black|White|Left|Right|Fill|Outline|Stroke|Rivet Dome|Rivet Flush|Hex Bolt|Screw Slot|Screw Cross|Socket Cap|Jersey|Reverse Jersey|Purl|1x1 Rib|2x2 Rib|2x1 Rib|6x3 Rib|Interlock|Custom|Front|Back|Loose|Normal|Tight|Disc|Square|Polygon|Star|Leaf|Center|running|bean|stem|zigzag|satin|french_knot|hand|machine|outline|neat|loose|Combine|Only Source|Bayer 2x2|Bayer 4x4|Bayer 8x8|Blue Noise|Dot|Contrast|Label|Blur|Chaos|Union|Intersect|Hard|Smooth|Round|Chamfer|Groove|Cove|Ogee|Step|Lip|Flat|Horizontal|Vertical|Both|Per Channel|Luminance|RGB|Perceptual|Posterize|Channel Swap|Invert|Mix|OpenGL|OpenGl|DirectX","双向无缝|仅水平|仅垂直|关闭|替换|相加|相减|正片叠底|滤色|叠加|取较大值|取较小值|差值|最近距离|次近距离|远近距离差|边界距离|柏林噪声|沃罗诺伊|网格|人字纹|加减混合|平纹|斜纹|罗纹针织|平针针织|左捻|右捻|平衡捻|强捻|无|圆形|柔和|平坦|取较大值|相加|优先少数|优先多数|沿黑色|沿白色|向左|向右|填充|描边|线条|圆头铆钉|沉头铆钉|六角螺栓|一字螺钉|十字螺钉|内六角螺钉|平针|反平针|反针|一乘一罗纹|二乘二罗纹|二乘一罗纹|六乘三罗纹|双面针织|自定义|正面|背面|宽松|标准|紧实|圆形|方形|多边形|星形|叶片|居中|平针缝|豆针缝|茎缝|锯齿缝|缎面绣|法式结粒|手工|机缝|轮廓|整齐|松散|混合|仅源图|拜耳二阶|拜耳四阶|拜耳八阶|蓝噪声|圆点|对比度|标签|模糊|混乱|并集|交集|硬边|平滑|圆角|斜角|凹槽|内圆弧|双曲线|台阶|凸边|平面|水平|垂直|双向|逐通道|亮度|三原色|感知颜色|色调分离|交换通道|反相|混合|纵向正向法线|纵向正向法线|纵向反向法线"),be("Aluminum|Aluminum (Anodized Red)|Amber|Asphalt (Fresh)|Banana|Beer (Pale Lager)|Beryllium|Blackboard|Blood (Deoxygenated)|Blood (Oxygenated)|Bone|Brass|Brick|Car Paint|Cardboard|Carrot|Cast Iron|Cesium|Charcoal|Chocolate|Chromium|Clay|Cobalt|Coffee|Cola|Concrete|Cooking Oil|Copper|Cream|Diamond|Egg Shell (Brown)|Egg Shell (White)|Ethanol|Eye (Cornea)|Eye (Lens)|Eye (Sclera)|Gasoline|Germanium|Glass (Borosilicate)|Glass (Soda-lime)|Gold|Grass|Gray Card|Honey (Crystallized)|Honey (Liquid)|Ice|Iridium|Iron|Juice (Apple)|Juice (Cranberry)|Juice (Grape)|Juice (Ruby Grapefruit)|Juice (White Grapefruit)|Ketchup|Lead|Lemon|Lithium|Magnesium|Manganese|Marble|Mercury|Milk|MIT Black|Molybdenum|Musou Black|Nickel|Office Paper|Orange|Palladium|Pearl|Petroleum|Plastic (Acrylic)|Plastic (PC)|Plastic (PET)|Plastic (PLA)|Plastic (PP)|Plastic (PUR)|Plastic (PVC)|Platinum|Polystyrene (Foam)|Porcelain|Potassium|Quartz|Rubidium|Rust|Salt|Sand|Sapphire|Silicon|Silver|Skin I|Skin II|Skin III|Skin IV|Skin V|Skin VI|Snow|Soap Bubble|Sodium|Spectralon|Stainless Steel|Terracotta|Tire|Titanium|Titanium (Anodized)|Toilet Paper|Toner (Black)|Toothpaste|Tungsten|Vanadium|Vodka (40%)|Water|Whiteboard|Wine (Red)|Wine (White)|Zinc","铝|红色阳极氧化铝|琥珀|新铺沥青|香蕉|淡色拉格啤酒|铍|黑板|去氧血液|含氧血液|骨骼|黄铜|砖|汽车漆|纸板|胡萝卜|铸铁|铯|木炭|巧克力|铬|黏土|钴|咖啡|可乐|混凝土|食用油|铜|奶油|钻石|棕色蛋壳|白色蛋壳|乙醇|角膜|晶状体|巩膜|汽油|锗|硼硅玻璃|钠钙玻璃|金|草|灰卡|结晶蜂蜜|液态蜂蜜|冰|铱|铁|苹果汁|蔓越莓汁|葡萄汁|红西柚汁|白西柚汁|番茄酱|铅|柠檬|锂|镁|锰|大理石|汞|牛奶|超黑涂层一|钼|无双黑|镍|办公用纸|橙子|钯|珍珠|石油|亚克力|聚碳酸酯|聚酯|聚乳酸|聚丙烯|聚氨酯|聚氯乙烯|铂|聚苯乙烯泡沫|瓷器|钾|石英|铷|铁锈|盐|沙|蓝宝石|硅|银|肤色一|肤色二|肤色三|肤色四|肤色五|肤色六|雪|肥皂泡|钠|标准漫反射白板|不锈钢|赤陶|轮胎|钛|阳极氧化钛|卫生纸|黑色碳粉|牙膏|钨|钒|伏特加（40%）|水|白板|红葡萄酒|白葡萄酒|锌");const an=be("value|phasor|phase|raw|shape|distribution_map|fiber|angle_map|streak_id|along|direction|reference|stamp|preview_mask|fastener_id|stitch_id|stitch_type|panel_index|uv_u|uv_v|seam|thread_id|order|source|cell_id|control|a|b|a_only|b_only|overlap|edge|top|u|r|g","数值|相量|相位|原始值|形状|分布图|纤维|角度图|线纹编号|沿线位置|方向|参考图|印章|蒙版预览|紧固件编号|针迹编号|针迹类型|面板序号|横向坐标|纵向坐标|接缝|纱线编号|顺序|源图|区域编号|控制图|甲|乙|仅甲|仅乙|重叠区域|边缘|顶部|横向位置|红色|绿色"),on=[{id:"bricks",name:"砖墙",data:Xt},{id:"metal",name:"拉丝金属",data:Qt},{id:"fabric",name:"织物",data:Zt},{id:"rock",name:"岩石",data:en},{id:"wood",name:"木板",data:tn},{id:"panels",name:"硬表面",data:$t},{id:"glitch",name:"故障抖色",data:Yt}].map(({id:t,name:e,data:n})=>({id:t,name:e,graph:n})),rn={tile_generator:"砖块与拼板",uniform_color:"纯色",blend:"混合",clouds:"云状噪声",height_to_normal:"高度转法线",bevel:"倒角",height_to_ao:"高度转环境遮蔽",invert:"反相",material_preset:"材质预设",fractal_sum:"分形噪声",directional_blur:"方向模糊",levels:"色阶",thread_shape:"纱线截面",fabric_generator:"织物生成",gradient_map:"渐变映射",perlin_noise:"柏林噪声",block_shift:"块偏移",channel_split:"通道分离",ordered_dither:"有序抖色",panel_layout:"面板布局",bevel_profile:"倒角轮廓",fasteners:"紧固件",edge_wear:"边缘磨损",voronoi:"沃罗诺伊",threshold:"阈值",warp:"扭曲",anisotropic_noise:"各向异性噪声",gabor_noise:"加博噪声",simplex_noise:"单纯形噪声",white_noise:"白噪声",scattered_streaks:"散布线纹",shape:"形状",circular_pattern:"环形阵列",checker:"棋盘格",gradient_linear:"线性渐变",gradient_radial:"径向渐变",type_text:"文字",image_import:"图像导入",knit:"针织",stitch:"刺绣线迹",path:"路径",image_trace:"图像描摹",path_simplify:"简化路径",path_to_mask:"路径转蒙版",path_to_sdf:"路径转距离场",redistance:"重建距离场",blur:"模糊",histogram_scan:"直方图扫描",clamp:"限制范围",grayscale_conversion:"灰度转换",curve:"曲线",hsl_adjust:"色相饱和度",color_match:"颜色匹配",transform2d:"二维变换",directional_warp:"方向扭曲",outline:"轮廓",slope_blur:"坡度模糊",distance_spread:"距离扩散",distance_field:"距离场",shape_boolean:"形状布尔",curvature_from_normal:"法线转曲率",channel_pack:"通道打包",dither_pattern:"抖色图案",palette_dither:"调色板抖色",scanline_jitter:"扫描线抖动",data_corrupt:"数据损坏",...Object.fromEntries(Object.entries({base_color:"基础色",height:"高度",normal:"法线",roughness:"粗糙度",metallic:"金属度",ambient_occlusion:"环境遮蔽",alpha:"透明度",emissive:"自发光",orm:"遮蔽、粗糙、金属合成"}).map(([t,e])=>["output_"+t,e+"输出"]))},pe=Object.fromEntries(Object.entries(nn).map(([t,e])=>[t,{name:e.label,label:rn[t]??e.label,family:e.family,fields:e.fields,params:Object.fromEntries(Object.entries(e.fields).map(([n,{type:a,value:o}])=>[n,{type:a,value:o}])),inputs:e.inputs.map(n=>n.id),outputs:e.outputs.map(n=>n.id)}]));for(const{graph:t}of on)for(const[e,n]of Object.entries(t.nodes)){const a=pe[n.kind];for(const[o,r]of Object.entries(n.params))a.params[o]??=r;for(const o of t.connections)o.from_node===Number(e)&&!a.outputs.includes(o.from_port)&&a.outputs.push(o.from_port),o.to_node===Number(e)&&!a.inputs.includes(o.to_port)&&a.inputs.push(o.to_port)}({...an});function st(t){const e=[],n=new Map,a=new Map;for(const r of t.connections){const i=a.get(r.to_node)??[];i.push(r),a.set(r.to_node,i)}function o(r){if(n.get(r)===!1)throw new Error("节点连线不能形成循环。");if(!n.has(r)){n.set(r,!1);for(const i of a.get(r)??[])o(i.from_node);n.set(r,!0),e.push(r)}}for(const r of Object.keys(t.nodes))o(Number(r));return e}var sn="QffLsTaVYId6Pm3OG9mYZ/pOeuQDU+mgLfJsKH1dySPnu/7Pkw1XhvbFseA7XISpMbeMAzqlG8wMU8QEn7dcxaqMGH9t/yPST8GyjagLRYK2G5Mvv6pCDbtMAMWhQpKsaIY6YbboonMiSQLuorwG89ofRcH0V5KC+KzhaOsV2nXsMVeb5EUPpusYMFZ37sNaBt2laRT/eJLTgVjsFTT1EUmeGAd+K0C+2l+AF88ucZFVZuV3KGreQjGYH34ukTkKv2jVAyrFtmiTAd/8PCKhLfQ90IVZxyU49R2umHK+1H+z7tjD9m0a8Kozm2xR+RzDPK+ZE9CxD7ty011IsstSohxIs/KgU3g31oCcZLSI1mqQdR7nR5uxal7gL0XlY1MELXJXjUicy0+LDei1iUOf1AqC/k00oOtQBfHAEv5v44P4k3M7hc8a+FtDH8oNTuUQyVK3NPAS3QeLo8oMhiCk4MY/Iaoz4GUTdNM9xiTieV3sJshhjXshZoulOoWdBGApxw3bYhDjkCe9rO1xNb1+Q62cBGWNcs0/v0928bk5j/hmmuV5ALImlrr+WQRlrRG6NnCnANf3P8vjKlXcIs9ArVAzuiWrSW6hCdxRjKTxGV/9JtfCqitVffoVKJVs0EwVggy3/F7S8YFELKV/8i+YUo7fRxyzVr2WGLB6aLiN73jhh1n9fcHzPGF7LAXUaJQy34d4Svgd5Z41sdZYBagqwFrVShyHO1MJ4W4bkddGzfsWwpvzhS4Ic0n5DulNLxeaaqXNApgxGM7olrf7QiLLuRRWOQqWYLoDiepmP/7dd+iuNZTKonPDrZrL60+9cgaDaStbdjviol/ViDfCo17UCvAcQOhoVLKJShHGWYOrTXGg7MfhgEHRbEsim8SEHZ1DcCTwaRMu3CBdNQqyOiHiqT+2684Sa8bsJ53NAX/8sUi/eiqPxwzadyNsNp8X8NsAj2SxJKbzD63gexO3MVIP9I0D2VG5+o5JavZ8iWOc8FbKCocjqo9FthtXbUKTHnM1lq7dTKTxOZz4reLWY3g8K/dDEG4zkFnIOPZe0JJps81evoBBqgd65RbBotoPxC57HZ9J2VT/DTWC9K7mK9zKVvUWXYMhcl++AlSMKAmSs8KC0lC/2xl3KYujC0bv23w5oizkmGE40Zy0QipV/UePZ+D4cbIsfOBoltgXUblliQZv0jTltBHVLYPsP7zOUehdHKN5/ZhG7btQ13QrqQYiTf0McR3vxyZTgwPocBun1gG8NWCUBMShS70HdzqfEepDuZ4LwUH3kEjMGnpp/540DN+NKAZcz6wBH2b8jr9b6sWHtlfTihB0+GLUksm2O4NSmRHP8T9b7iDNYJD6xn6pJ/5ii3lWqmugXLeoD0Yhda5qPum3N4RrnubGOxeAQG+XFd41pkqxvz4erDR5XO4m9qtFIoC4F3UxqEPeIlgz1k4dOc7pKBXdB/o25JjGhdf1S8ypZRb0LEJ8WLTindSvL2ZEf/ZqLuKeiPJNCZsTacZ24Y5p5ZnXivYRgrDlA3SUga0GS5nHO3UiilAr8lcUupUJgFHcwozVEJQxCFEg+QDnzZsbBJNYDG3bKbrk0IoxFb5Vpw44UGW7Km9KnGfww1rhb/Syf+6+0mTaAnClOGIjMPmcciKxTvqmbvFjx3uPWKwnwtl9/8wYwmCAPaRN6mE71Crzya8A5pbSwBk9tBBFI5AyYxxYRpetfUG1jMjod9a/EkTsB2HIJ9u4ijdIuxBzT+xjQrVPOaaU+x9yB7CV/QmFR3IffkBYDPeO3C3Q+Z692A+JpC8KFsHrH94ORqOOPFuoknk5hRNBdw3modXxOomxM6AhhvB2AUfYWr3dIHmiuF7infzMpjVielKkhnYAUj/K/bnkbfZbkjBngFTyAWzjyS3Yu+6aWs+uLBlfJJnfBnfSEN5crzLFi/Mtg0ZqzBaQwy9qFonZI63nHF/sr+B9ZydM14Q5yU2f/dEcr7wlhP4aVWukHvdMk2v8hMptFvlYwZVrKOfTF2maEqbtM1L2PQZWs03wcLlECsE3bCsXp5QIdpobqCZ5sgY+ml/fNkyZsARG3jOAvgLaUalBuEumLelHugueTHy1PlTBAtevJNuC7ZUowAOD+ZnNj9VJxvNV5rNBYNHwE9tvwyuHddAMZXzpjckPZec8dcMwDH3OZYsZf/U2jWL3I+PQYHaJmWRypc8P3zyhWi9oTxL/nIc5H8ww+AG7iEVaj+lP+BWk87g7wiJyrJcotBec6+CS9CPcPq5Wc86/Bak0jvsdQOkJvjFFemaOyOsd4X60XQR4YbtviaJOaOIupR63CstCkVPZLJ9d/EHQVfOMYx5ZOQGgcccH1qMUQt2BcAugtCzGTP9cG6/1UxN0qLw9JKUy360M2hXpfZcOx/s5Zn2rMG4fhhDuTgiE4hN8SM2rc79QtF37lyXsLl6UT+3JR1rdfhKdiOe7JdI2R9gJk+dFwfBMkzxawSU3sXKD1p3gXO/E5WLOd7HXMWCmxQX/LIfv2BeDMmdNe7L+GrsnZxTyk2mr0TpvC6J8lvyGY85wjREhz3/8qUjU9VwaUgNHJxKWtQGnRY8Ym7wjkjdt3EETmCdG6b0P44jEbaHXO6qEvTYhUuMokUrDXQCyKlMZ9n1Za50tZB15BZ7L65G89NB0Tj2BLvnAOWn2dOuyUp65Ysp6rZE9ps0cNwBVeYzn0gN2+cgIYvbXMurca8eeOK8p1OuxB8jjuWqGQSynbDavjP8X3FpxJOdTAkbIDx9+5glU+msK1XNanEjf8g4gSy1XnrBEhb6odBSEIUDxDeK8ApQ9UojvNZVS3BFj4h9+CMFkoMy5EJTRf6zbiF3yjzTWpC/FIE73KeuQZq3Nt5hj7tgRbJccVj21mk6rj3RfS6fdwBRzRKUNKP2wxEya7Vcs5h6ITO+kXy8WnT0rzrVHdhmMXuCzhAe4yH4wQPlwwxp/OOoq2+8Fz/pbvRvThv1neTD4tl/ZgcA6dYoWyjyp2ERtNHoFQMPjt2b6cacGZ/TAQO2WNqJhQxQio1qGBqhFjrbJTnyijmgnewzpMUIgkA5aoCTNGG3oXJ8A9W9eghC3mfew3o0fSoUK1ByTUd4mrnwCbxXRed39btYR5TXcJf5dAatkMkfA3zjKbaK2xu7R40CM85lKrCHUMbPbJvqQzQlU0yxq/nbpVr9D7MWFD5xW2Ur1wixUq4+8TZZ1y1GfeB7U9w7oGoaolEr1CFM1Gqp+A1QyyQnxhFVFlRm/TXUjo2AUlrU4pyibejBfOv7LLrmnI4maCjjrYyj2smYNveQ8h7qacbFTBuQpXZqCtElixG/muHs+kmq853ulNmffP/KBxk8IyxmK3QC1pBhyZJDqPWpb4rVIgwHSPBaK8C9rlEsmWdE+/2N41hTOciXfk/4rE6Zh3hTPKQph0w7srIy9NOag2Vxu70ln99aN5UgIHILPDfpwxh6iecJbnETXCcjtE+F/LsYguoitP/igvgs6h9mXIfhPrp3+QcSCKlcaAW1FHnv2PKzFgxRAI7yq2JvxT6waMpbe8lCr4iKBpFive2WoAo6h70Yy6mgAXHhPrsdZRna/iDdzHo1R9Zu4eNL8sY8uuZUQJlmfzVJ9LFl1NsGSfNRXZyyNETP8cLsb+CpDw/NQbA6XVx3EjC7T6Blq9Q0x6AVeyd61BGvZSOmVJ1Vl4wRR0+U1s3DtEsX6swNiJ+0/qAa5RNFkyAJO3jeLm9kfOrDN2n6l4UQS85uAJdG3mtSpSe4teqM3IhFhO6XAFsyGpGp5j/QEmWKLQiDgzEm7ihf5buSCmK4/kHfMCG+3XHnmF2IG/G+2kWM0SKiLPGWAHG6VFFnmwZGvy4EL2nTtNkT/HL5KKNk45KNxhZ9rC9t4yZwkDFfnK/OgWepKGPuVKYjATjgmzKsGwt9xAuNQKfu6O6zSRIT3UG7vL0udWyTHsAveXqmBuAtO8BM3/q5bMkyyOvR6GMBmIxK9q4QzyadA87SdglIcdfxYshfyocgL3IfyB2cqGtwDt4r5rg5/lWQviT7QGGnJLbDUVSSU5hqEYNm7R9OHqNp9QNJiDuFUaSF3C+/Y6IY7IpDOX3hDkVNjIpzKdac+m10eQGvVuvFR56B3+1XpkXxgmMN0Qs+h7gKOpC5uCE40+pIn8KB0BNLljMReQiu4otdNMr4g6rQwfb1N/41Y7NJ6x5bhGDgBzm8axAWYJUTcAB3zigi6KWvFHlj/l7TmXsUFbEy5OpGsSBYzpWuTyAhk9X+aCW2mFtnoDje1E74zDecqU3iORqkmtk02sXLA+Tu3S+FkflP4N3bhEj7KH3adsN2LHcP9K1u4988OfUftcxWuPN39WMdCcK2A4CRuToawZr6j/F/bf/WL1+1bEKaEbJ0yENipl0mwz4Fl8IlEFVQw7F57EdiEmXJR4Btcly3hwopLJ4GdBJArX0jvkqX7PgXtIMowmQk+Yw2hgDBQ1STosMg/GeQHiSRRqQAtuffTgQrLRKZo5wE+JbP/ONGoVgNl07Y262b11sOeAMpgG9WaSoUQbLxX48ZuIMvklL4HXHP9kWHBbbj2M9rAlORopD2Xr/UyTx+974uhB8CCIUP5eg+UGc5PIKkUeD/bLX7CcVreskPqG62VM/5HFGb0QYsaUCWDL+4OXZ9wSntZIQ9z4yVuj9CeeVfWaORwsOqOosbmW6x1vIUyV/mLrlTxCzSqJvaPdc4pe1SnirZ4KqrFnOzRo0bVkjzmGQvSOLPOS79YBbbgOQvHLUmVUhJhMRtvOin3RQrcl2vIDCNqteKTz3wCNqFMDe293gI60FbgfjQBtXUVVax8yYj9p+qDk/oviOwUgF77q4UZyzfavPFLtN2ejGHvPbTkS+qbO4ZIE2W6VdVh+og+GWBx8ZgeDvleQ2jiw/ogZyu7QWQqA1UXoGTFSagncUK466R0AH6X0RJUewPCoxJ9KRi6dtD9H6PuQeYWwrNs15/KJa+FSblv2acSijiZBN9OoR2Wx3e43j7Udx30kdoRZCOK/EWrKGeH/CHWMHDMXZGnYTAFwVx0LoybJYExBZJKfzRa59OhLJPJ6ClbgbPN9HRZ2/JHae4ksJk1zE2/nfJW1xfAWuQMyqpGtutQHv7VQfPdjU2r2sUHaaviWfEh5bT4FWkEPFSCIEy67m5EMosYrgiHNakNhlgB5WmDCDN8PbNsMJD0QHMzkWWBmjmvAlSAn20QOfR/UPvLRnalv2YPQ6bEjvK+Cvt4ngnYpg5i6j28JtGXxHH/Q7oYW63jyAzqn9N6HqNWxNsWCeG8iHPEEyTtuJgoG7U7D5YZN1CJ0ZndfCZx4WSvP9BTHf/CmMx7UftfFUwv2pCj8NMpbpdPJ2IIS9+7Be8qofdKXynpNKrMP2DVh3DQYIrfstj7B3QxVhpLqjXVFZUuZ453JUnjEWyf2H3ptWMmdjqJR/sdhQ==";const Q=t=>Math.max(0,Math.min(1,t)),E=t=>[t,t,t,1],_e=t=>.2126*t[0]+.7152*t[1]+.0722*t[2],ce=(t,e,n)=>t+(e-t)*n,Z=t=>t-Math.floor(t),ne=2*Math.PI,$=(t,e,n)=>{let a=Math.imul(t,374761393)^Math.imul(e,668265263)^Math.imul(n,1013904223);return a=Math.imul(a^a>>>13,1274126177),((a^a>>>16)>>>0)/4294967296};function ln(t,e,n){let a=0;for(let o=1;o<n;o<<=1){const r=t&o?1:0,i=e&o?1:0;a=a*4+(r^i)*2+i}return(a+.5)/(n*n)}const un=Uint8Array.from(atob(sn),t=>t.charCodeAt(0));function lt(t){return t==="Blue Noise"?64:t==="Bayer 8x8"?8:t==="Bayer 4x4"?4:2}function ut(t,e,n,a){return t==="Blue Noise"?un[(n+a*31&63)*64+(e+a*17&63)]/255:ln(e,n,lt(t))}function pn(t){const[e,n,a]=t,o=Math.max(e,n,a),r=Math.min(e,n,a),i=o-r,g=(o+r)/2;if(i<1e-7)return[0,0,g];const l=o===e?(n-a)/i:o===n?2+(a-e)/i:4+(e-n)/i;return[Z(l/6),i/(1-Math.abs(2*g-1)),g]}function cn(t,e,n,a){const o=e*Math.min(n,1-n),r=i=>{const g=(i+Z(t)*12)%12;return n-o*Math.max(-1,Math.min(g-3,9-g,1))};return[r(0),r(8),r(4),a]}function dn({kind:t,port:e,seed:n,resolution:a,number:o,integer:r,string:i,value:g,sample:l,has:v}){const p=(s,_)=>l("input",s,_),f=(s,_,b)=>_e(l(s,_,b)),k=(s,_)=>f("input",s,_),w=1/a;switch(t){case"white_noise":{const s=r("scale_x",64),_=r("scale_y",64);return(b,y)=>E($(Math.floor(b*s),Math.floor(y*_),n))}case"gabor_noise":{const s=r("cells",12,96),_=o("frequency",5,.1,200),b=o("angle",0)*Math.PI/180,y=o("spread",.3,0,180)*Math.PI/180,x=r("impulses",3,8);return(C,P)=>{const h=Math.floor(C*s),u=Math.floor(P*s);let c=0,d=0;for(let m=-1;m<=1;m++)for(let S=-1;S<=1;S++)for(let M=0;M<x;M++){const F=(h+S+s)%s,O=(u+m+s)%s,I=C*s-h-S-$(F,O,n+M*17),B=P*s-u-m-$(F,O,n+M*17+1),G=b+($(F,O,n+M*17+2)-.5)*y,A=ne*(_*(Math.cos(G)*I+Math.sin(G)*B)+$(F,O,n+M*17+3)),R=Math.exp(-10*(I*I+B*B));c+=Math.cos(A)*R,d+=Math.sin(A)*R}return e==="phase"?E(.5+Math.atan2(d,c)/ne):e==="intensity"?E(1-Math.exp(-Math.hypot(c,d))):e==="phasor"?[.5+c*.35,.5+d*.35,.5,1]:E(.5+c*.35)}}case"checker":{const s=r("scale",8);return(_,b)=>E((Math.floor(_*s*2)+Math.floor(b*s*2))%2)}case"gradient_linear":{const s=Number.parseInt(i("rotation","0°"),10);return(_,b)=>E(s===90?b:s===180?1-_:s===270?1-b:_)}case"gradient_radial":{const s=o("radius",.5,.001,2);return(_,b)=>E(1-Math.hypot(_-.5,b-.5)/s)}case"shape":{const s=i("kind","Disc"),_=o("size",.7,.001,4)*.5,b=r("sides",5,48),y=o("rotation",0)*Math.PI/180,x=o("scale_x",1,.001,10),C=o("scale_y",1,.001,10),P=o("offset_x",0),h=o("offset_y",0),u=Math.max(w,o("softness",0,0,1)),c=o("point_depth",.45,.05,1);return(d,m)=>{const S=(d-.5-P)/x,M=(m-.5-h)/C,F=Math.atan2(M,S)-y,O=Math.hypot(S,M);let I=_-O;if(s==="Square"&&(I=_-Math.max(Math.abs(Math.cos(F)*O),Math.abs(Math.sin(F)*O))),s==="Polygon"&&(I=_*Math.cos(Math.PI/b)-O*Math.cos((Z(F*b/ne+.5)-.5)*ne/b)),s==="Star"&&(I=_*ce(c,1,1-Math.abs(Z(F*b/ne+.5)*2-1))-O),s==="Leaf"){const B=Math.cos(F)*O/_,G=Math.sin(F)*O/_;I=_*((1-B*B)*o("leaf_width",.65,.05,2)-Math.abs(G))}return E(Q(.5+I/u))}}case"circular_pattern":{const s=r("count",8,64),_=o("radius",.3,0,1),b=o("stamp_size",.16,.001,1),y=o("start_angle",0)*Math.PI/180,x=.5+o("offset_x",0),C=.5+o("offset_y",0),P=Array.from({length:s},(h,u)=>{const c=y+u*ne/s;return[x+Math.cos(c)*_,C+Math.sin(c)*_,c]});return(h,u)=>{let c=0;for(const[d,m,S]of P){const M=g("wrap")?Z(h-d+.5)-.5:h-d,F=g("wrap")?Z(u-m+.5)-.5:u-m,O=g("align_to_tangent")?S+Math.PI/2:0,I=(Math.cos(O)*M+Math.sin(O)*F)/b+.5,B=(-Math.sin(O)*M+Math.cos(O)*F)/b+.5;I>0&&I<1&&B>0&&B<1&&(c=Math.max(c,v("stamp")?f("stamp",I,B):Q((.5-Math.hypot(I-.5,B-.5))/w)))}return E(c)}}case"scattered_streaks":{const s=r("cells",14,96),_=r("per_cell",2,5),b=o("length",.6,.01,4),y=o("width",.08,.003,2),x=o("angle",0)*Math.PI/180,C=o("angle_spread",0)*Math.PI/180;return(P,h)=>{const u=Math.floor(P*s),c=Math.floor(h*s);let d=0,m=0,S=0,M=x;for(let F=-1;F<=1;F++)for(let O=-1;O<=1;O++)for(let I=0;I<_;I++){const B=(u+O+s)%s,G=(c+F+s)%s,A=V=>$(B,G,n+I*21+V),R=P*s-u-O-A(0),T=h*s-c-F-A(1),U=x+(A(2)-.5)*C+(v("angle_map")?f("angle_map",P,h)*ne:0),j=(R*Math.cos(U)+T*Math.sin(U))/(b*ce(1,.3+A(3),o("length_random",0,0,1))),te=(-R*Math.sin(U)+T*Math.cos(U)+j*j*o("bend",0))/y,X=Q(1-Math.hypot(j*2,te*2))*ce(1,A(4),o("brightness_random",0,0,1));X>d&&(d=X,m=A(5),S=j+.5,M=U)}return E(e==="streak_id"?m:e==="along"?S:e==="direction"?Z(M/ne):e==="mask"?+(d>0):d)}}case"knit":case"stitch":{const s=r("wales",t==="knit"?16:12,128),_=r("courses",21,128),b=o("thickness",.17,.01,.7),y=r("plies",3,12),x=i(t==="knit"?"preset":"stitch","");return(C,P)=>{const h=Math.floor(P*_),u=Math.floor(C*s),c=Z(C*s)-.5,d=Z(P*_),m=Math.sign(c),S=x==="zigzag"?.5-Math.abs(d-.5):.24*Math.sin(Math.PI*d),F=t==="stitch"&&(x==="running"||x==="bean")?Math.hypot(Math.max(0,Math.abs(c)-.28),(d-.5)*1.7):Math.abs(Math.abs(c)-.08-S),O=Q(1-F/b),I=Math.cos(ne*(d*y+c*(m<0?y:-y)))*.1+.9,B=$(u,h,n);return e==="mask"?E(+(O>0)):e==="ply_id"?E(Math.floor(Z(d+c)*y)/y):e==="direction"?E(m<0?.25:.75):e==="order"?E(d):e.endsWith("_id")||e==="stitch_type"?E(B):E(Math.sqrt(O)*I)}}case"histogram_scan":{const s=o("position",.5,0,1),_=o("contrast",.5,0,1);return(b,y)=>E(Q(.5+(k(b,y)-s)/Math.max(.001,1-_)))}case"clamp":{const s=o("low",0),_=o("high",1);return(b,y)=>p(b,y).map((x,C)=>C===3?x:Math.max(s,Math.min(_,x)))}case"grayscale_conversion":return(s,_)=>E(k(s,_));case"curve":{const s=[0,.25,.5,.75,1].map((_,b)=>o("v"+b,_));return(_,b)=>p(_,b).map((y,x)=>{if(x===3)return y;const C=Q(y)*4,P=Math.min(3,Math.floor(C));return ce(s[P],s[P+1],C-P)})}case"hsl_adjust":{const s=o("hue_shift",0)/360,_=o("saturation",1),b=o("lightness",0);return(y,x)=>{const C=p(y,x),[P,h,u]=pn(C);return cn(P+s,Q(h*_),Q(u+b),C[3])}}case"color_match":{const s=o("amount",1,0,1),_=o("saturation",1,0,3),b=C=>{const P=[0,0,0];for(let h=0;h<8;h++)for(let u=0;u<8;u++){const c=l(C,(u+.5)/8,(h+.5)/8);for(let d=0;d<3;d++)P[d]+=c[d]/64}return P},y=b("input"),x=b("reference");return(C,P)=>p(C,P).map((h,u,c)=>u===3?h:ce(_e(c),h,_)+(x[u]-y[u])*(v("reference")?s:0))}case"transform2d":{const s=o("rotation",0)*Math.PI/180,_=o("scale_x",1,.001,128)*(g("flip_x")?-1:1),b=o("scale_y",1,.001,128)*(g("flip_y")?-1:1),y=.5+o("offset_x",0),x=.5+o("offset_y",0);return(C,P)=>{const h=C-y,u=P-x;return p((h*Math.cos(s)+u*Math.sin(s))/_+.5,(-h*Math.sin(s)+u*Math.cos(s))/b+.5)}}case"directional_warp":{const s=o("angle",0)*Math.PI/180,_=o("amount",.1,-2,2);return(b,y)=>{const x=(f("intensity",b,y)-.5)*_;return p(b+Math.cos(s)*x,y+Math.sin(s)*x)}}case"blur":case"slope_blur":{const s=t==="slope_blur",_=Math.max(w,o("radius",.01,0,.35)),b=o("strength",1,0,8),y=i("mode","Blur");return(x,C)=>{const P=s?(f("control",x+w,C)-f("control",x-w,C))*b*_:_,h=s?(f("control",x,C+w)-f("control",x,C-w))*b*_:_,u=p(x,C),c=[0,0,0,0];for(let d=0;d<8;d++){const m=d*ne/8,S=p(x+Math.cos(m)*P,C+Math.sin(m)*h);for(let M=0;M<4;M++)c[M]+=(y==="Min"?Math.min(u[M],S[M]):y==="Max"?Math.max(u[M],S[M]):S[M])/8}return u.map((d,m)=>ce(d,c[m],.8))}}case"outline":{const s=Math.max(w,o("width",.005,0,.4)),_=o("threshold",.1,0,1),b=!!g("invert"),y=Math.max(.01,o("softness",.05,0,1));return(x,C)=>{const P=k(x,C),h=Math.max(...[k(x-s,C),k(x+s,C),k(x,C+s),k(x,C-s)].map(c=>Math.abs(c-P))),u=Q((h-_)/y);return E(b?1-u:u)}}case"curvature_from_normal":{const s=o("intensity",1,0,20);return(_,b)=>E(.5+s*(p(_+w,b)[0]-p(_-w,b)[0]-p(_,b+w)[1]+p(_,b-w)[1])/2)}case"channel_pack":return(s,_)=>[f("r",s,_),f("g",s,_),f("b",s,_),v("a")?f("a",s,_):1];case"scanline_jitter":{const s=r("lines",64,1024),_=o("amount",.2,0,1),b=o("max_offset",.03,0,1),y=i("orientation","Horizontal")==="Vertical";return(x,C)=>{const P=Math.floor((y?x:C)*s),h=v("mask")?f("mask",x,C):1,u=$(P,0,n)<_?($(P,1,n)*2-1)*b*h:0;return l("image",x+(y?0:u),C+(y?u:0))}}case"data_corrupt":{const s=r("columns",12),_=r("rows",12),b=o("amount",.2,0,1),y=i("effect","Mix");return(x,C)=>{const P=Math.floor(x*s),h=Math.floor(C*_),u=l("image",x,C);if($(P,h,n)>=b*(v("mask")?f("mask",x,C):1))return u;const c=y==="Mix"?["Invert","Posterize","Channel Swap"][Math.floor($(P,h,n+1)*3)]:y;return c==="Channel Swap"?[u[1],u[2],u[0],u[3]]:u.map((d,m)=>m===3?d:c==="Invert"?1-d:Math.round(d*2)/2)}}case"dither_pattern":case"palette_dither":{const s=i("pattern","Bayer 4x4"),_=r("cells",96,1024),b=r("cells_x",_,1024),y=r("cells_y",_,1024),x=g("palette"),C=Array.isArray(x)?x.map(u=>u.color).filter(Array.isArray):[],P=o("dot_size",.6,.01,2),h=o("spread",1,0,2);return(u,c)=>{const d=Math.floor(u*b),m=Math.floor(c*y),S=s==="Dot"?+(Math.hypot(Z(u*b)-.5,Z(c*y)-.5)*2<P):ut(s,d,m,n);if(t==="dither_pattern")return E(S);const M=l("image",(d+.5)/b,(m+.5)/y);let F=M,O=1/0;for(const I of C){const B=(S-.5)*h*.25,G=(M[0]+B-I[0])**2+(M[1]+B-I[1])**2+(M[2]+B-I[2])**2;G<O&&(F=I,O=G)}return[F[0],F[1],F[2],M[3]]}}}}function pt(t,e,n,a,o=!1){const r=a?e*3:e,i=new Int32Array(r),g=new Float64Array(r+1),l=new Float32Array(e*e),v=new Float32Array(e*e),p=o?new Uint16Array(e*e):void 0,f=o?new Uint32Array(e*e):void 0,k=(w,s)=>{let _=0;i[0]=0,g[0]=-1/0,g[1]=1/0;for(let y=1;y<r;y++){let x=i[_],C=(w(y)-w(x)+y*y-x*x)/(2*(y-x));for(;C<=g[_];)x=i[--_],C=(w(y)-w(x)+y*y-x*x)/(2*(y-x));i[++_]=y,g[_]=C,g[_+1]=1/0}_=0;const b=a?e:0;for(let y=b;y<b+e;y++){for(;g[_+1]<y;)_++;const x=i[_];s(y-b,(y-x)**2+w(x),x%e)}};for(let w=0;w<e;w++)k(s=>t[w*e+s%e]===n?0:1e12,(s,_,b)=>{const y=w*e+s;l[y]=_,p&&(p[y]=b)});for(let w=0;w<e;w++)k(s=>l[s%e*e+w],(s,_,b)=>{const y=s*e+w;v[y]=Math.sqrt(_)/e,f&&p&&(f[y]=b*e+p[b*e+w])});return{distance:v,nearest:f}}function mn(t,e,n){const a=new Uint32Array(t.length),o=new Uint32Array(t.length),r=[[-1,0],[1,0],[0,-1],[0,1]];let i=0;for(let g=0;g<t.length;g++)if(!(!t[g]||a[g])){a[g]=++i,o[0]=g;for(let l=0,v=1;l<v;l++){const p=o[l],f=p%e,k=Math.floor(p/e);for(const[w,s]of r){const _=f+w,b=k+s;if(!n&&(_<0||b<0||_>=e||b>=e))continue;const y=(b+e)%e*e+(_+e)%e;!t[y]||a[y]||(a[y]=i,o[v++]=y)}}}return{labels:a,count:i}}function fn({kind:t,port:e,resolution:n,number:a,string:o,value:r,sample:i,has:g}){if(t==="shape_boolean"){const m=o("op","Union"),S=o("mode","Hard"),M=a("radius",.05,1e-4,1),F=a("groove_depth",.03,0,1);return(O,I)=>{const B=_e(i("a",O,I))-.5,G=_e(i("b",O,I))-.5,A=Math.min(B,G),R=Math.max(B,G);if(e==="a_only")return E(+(B>0&&G<=0));if(e==="b_only")return E(+(G>0&&B<=0));if(e==="overlap")return E(+(A>0));if(e==="blend")return E(Q(.5+(B-G)/(2*M)));let T=m==="Subtract"?Math.min(B,-G):m==="Intersect"?A:R;const U=Math.max(0,M-Math.abs(B-G))/M;return S==="Smooth"||S==="Round"?T+=U*U*M*.25*(m==="Union"?1:-1):S==="Chamfer"?T+=U*M*.22:S==="Groove"&&(T-=U*F),E(.5+T)}}if(!["distance_field","redistance","distance_spread","path_to_sdf","path_to_mask","path_simplify","image_trace"].includes(t))return;const l=t==="distance_field"||t==="distance_spread"?"mask":t==="redistance"?"sdf":t==="image_trace"?"image":"input",v=a("threshold",.5,0,1),p=t==="image_trace"&&!!r("invert"),f=(m,S)=>_e(i(l,m,S))>=v!==p;if(t==="image_trace")return(m,S)=>E(Number(f(m,S)));if(t==="path_simplify"){const m=Math.max(1/n,a("tolerance",.003,0,.08));return(S,M)=>E(+([f(S,M),f(S+m,M),f(S-m,M),f(S,M+m),f(S,M-m)].filter(Boolean).length>=3))}if(t==="path_to_mask"&&o("mode","Fill")==="Fill")return(m,S)=>E(Number(f(m,S)));const k=new Uint8Array(n*n);for(let m=0;m<k.length;m++)k[m]=Number(f((m%n+.5)/n,(Math.floor(m/n)+.5)/n));const w=r("wrap")!==!1&&o("tiling_mode","Both (Seamless)")!=="Off",s=t==="distance_spread",_=s?void 0:pt(k,n,0,w).distance,b=pt(k,n,1,w,s),y=a("max_distance",.5,1e-4,4),x=a("distance",.08,1e-4,2),C=a("outline_width",.015,1e-4,1),P=a("width",.015,1e-4,1),h=s?mn(k,n,w):void 0,u=a("luminance_jitter",0,0,1),c=a("luminance_seed",0,0,4294967295),d=o("combine_mode","Combine")==="Only Source";return(m,S)=>{const M=Math.min(n-1,Math.floor(S*n))*n+Math.min(n-1,Math.floor(m*n));if(s&&b.nearest&&h){const O=Q(1-b.distance[M]/x);if(O<=0)return E(0);const I=b.nearest[M],B=h.labels[I];if(e==="cell_id")return E(B/Math.max(1,h.count));const G=1-u*((Math.imul(B+c,2654435761)>>>0)/4294967295);return g("source")?i("source",(I%n+.5)/n,(Math.floor(I/n)+.5)/n).map((R,T)=>T===3?R:R*(d?G:O*G)):E(O*G)}const F=(_?.[M]??0)-b.distance[M];return E(t==="path_to_mask"?Q(1-Math.abs(F)/C):t==="path_to_sdf"?.5+(o("mode","Fill")==="Stroke"?P/2-Math.abs(F):F):.5+F/(t==="redistance"?1:2*y))}}var hn={Aluminum:[[.962127915014933,.9653593968226258,.965819868630574,1],0,1],"Aluminum (Anodized Red)":[[.7977377330312598,0,0,1],.3,1],Amber:[[.921191446778721,.5730573892135402,.2090656035816365,1],0,0],"Asphalt (Fresh)":[[.22908152982376162,.22489980877963395,.22120356613033376,1],.5,0],Banana:[[.8175486489954434,.7560525107961121,.36715347392839703,1],.5,0],"Beer (Pale Lager)":[[.9495267972801252,.8936984019155697,.7723387691215156,1],0,0],Beryllium:[[.7604821234725253,.7566873857141936,.757321566183123,1],0,1],Blackboard:[[.21802099551831694,.21802099551831694,.21802099551831694,1],.9,0],"Blood (Deoxygenated)":[[.676317276547522,0,0,1],0,0],"Blood (Oxygenated)":[[.8232569010800848,.03876,.06100854008843736,1],0,0],Bone:[[.9028179117684554,.9028179117684554,.8345202228732341,1],.9,0],Brass:[[.9593465889662697,.8952268365504931,.6821586160863968,1],0,1],Brick:[[.5487789915240764,.3406434332322427,.27395757455826736,1],1,0],"Car Paint":[[.3491902126282938,.3491902126282938,.3491902126282938,1],0,0],Cardboard:[[.6270199703446658,.49341860854499114,.36556462992983896,1],.5,0],Carrot:[[.8613043825534051,.44920387244804644,.17558162099195662,1],.5,0],"Cast Iron":[[.17923620762180825,.17558162099195662,.17558162099195662,1],.3,1],Cesium:[[.863976300289969,.7698624395387323,.524069828271991,1],0,1],Charcoal:[[.15170371931624205,.15170371931624205,.15170371931624205,1],1,0],Chocolate:[[.4391783507878986,.3336151312540863,.2716997588910656,1],.5,0],Chromium:[[.8289136787893979,.8461357050249962,.854846859663698,1],0,1],Clay:[[.5429787878711354,.37804859046117256,.3336151312540863,1],.5,0],Cobalt:[[.853764352381309,.856467247915444,.8384155552608107,1],0,1],Coffee:[[.6993054766630643,.40018783127733193,.2028509139322185,1],0,0],Cola:[[.6326546552507464,.46845921923058914,.32272611513876776,1],0,0],Concrete:[[.7419052714949139,.7419052714949139,.7419052714949139,1],.5,0],"Cooking Oil":[[.8745101142299113,.8472310450430164,.3336151312540863,1],0,0],Copper:[[.9694932227237055,.8112085757532148,.7496651069259223,1],0,1],Cream:[[.989375199813402,.9546871718858662,.8676988139676084,1],0,0],Diamond:[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],"Egg Shell (Brown)":[[.7307276010810371,.5351204432906306,.3856017888563188,1],.9,0],"Egg Shell (White)":[[.8036309868866875,.8117876309903627,.8158259441593706,1],.9,0],Ethanol:[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],"Eye (Cornea)":[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],"Eye (Lens)":[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],"Eye (Sclera)":[[.8277863809326962,.7353569830524495,.6606640778648455,1],0,0],Gasoline:[[.9999999999999999,.9866952461793562,.8077228045212372,1],0,0],Germanium:[[.7353569830524495,.7464446225350386,.7118160422557933,1],0,1],"Glass (Borosilicate)":[[.9947064196567666,.9964750929520633,.9933771717300072,1],0,0],"Glass (Soda-lime)":[[.992933564381722,.9977988695523646,.9977988695523646,1],0,0],Gold:[[1.0255025006990433,.8926775272379572,.5900005962166698,1],0,1],Grass:[[.3574911807584138,.40018783127733193,.2237698062683856,1],.5,0],"Gray Card":[[.46135612950044164,.46135612950044164,.46135612950044164,1],.9,0],"Honey (Crystallized)":[[.7007098827567182,.6003881392657417,.10612616795761265,1],.3,0],"Honey (Liquid)":[[.9216813306269022,.7803160729380028,.2120975132625304,1],0,0],Ice:[[.9880364280136437,.9977988695523646,.9999999999999999,1],0,0],Iridium:[[.8782204346706918,.8724542263228919,.856467247915444,1],0,1],Iron:[[.7547806693306308,.7438551299770171,.7313912786073086,1],0,1],"Juice (Apple)":[[.9338183750641138,.8885785455117674,.7790957416295504,1],0,0],"Juice (Cranberry)":[[.8328434623118602,.6507288411112593,.5657284334090101,1],0,0],"Juice (Grape)":[[.6245850420162917,.3336151312540863,.2552421051365211,1],0,0],"Juice (Ruby Grapefruit)":[[.3318300215095819,.2028509139322185,.13335151555736616,1],0,0],"Juice (White Grapefruit)":[[.9880364280136437,.9849032343609082,.9685766140199662,1],0,0],Ketchup:[[.44171132612147096,.0701647820016987,.025840000000000002,1],.1,0],Lead:[[.8129441196396553,.820979848329444,.8505059479531791,1],0,1],Lemon:[[.8077228045212372,.6390161528608033,.23479507938808275,1],.5,0],Lithium:[[.962127915014933,.9499974559901158,.9098277050869356,1],0,1],Magnesium:[[.9804041819592527,.979049117326516,.9776915620885503,1],0,1],Manganese:[[.8012804981303048,.7929817470620618,.7815339134055951,1],0,1],Marble:[[.921191446778721,.901810636206174,.8823829136306287,1],0,0],Mercury:[[.8967518370425349,.8962438838245138,.8952268365504931,1],0,1],Milk:[[.9138014867336532,.9128101822321791,.8444891914137017,1],0,0],"MIT Black":[[646e-6,646e-6,646e-6,1],1,0],Molybdenum:[[.7911885915265398,.8048028602603458,.7941742409613636,1],0,1],"Musou Black":[[.0701647820016987,.0701647820016987,.0701647820016987,1],1,0],Nickel:[[.8526800368272145,.8215498880219183,.7754196632585052,1],0,1],"Office Paper":[[.9033209938717986,.9231489222192669,.9471688586966364,1],.8,0],Orange:[[.8065564892172149,.490108852625824,.09985282273412832,1],.5,0],Palladium:[[.8724542263228919,.85625142917934,.8334028748265617,1],0,1],Pearl:[[.9063317533440594,.8808250210902997,.85430583154494,1],.35,0],Petroleum:[[.18974828038019456,.17923620762180825,.16801828768325677,1],0,0],"Plastic (Acrylic)":[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],"Plastic (PC)":[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],"Plastic (PET)":[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],"Plastic (PLA)":[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],"Plastic (PP)":[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],"Plastic (PUR)":[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],"Plastic (PVC)":[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],Platinum:[[.8885785455117674,.8703449333245982,.8411834434555241,1],0,1],"Polystyrene (Foam)":[[.9257341602291196,.9252958301911491,.9265613694926237,1],.5,0],Porcelain:[[.8782204346706918,.8782204346706918,.8666373860387203,1],0,0],Potassium:[[.9924896939768023,.9804041819592527,.9574864240234006,1],0,1],Quartz:[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],Rubidium:[[.9635145934940076,.9352608538520805,.8792634892105962,1],0,1],Rust:[[.46254946719908213,.264791549140443,.13816992456188154,1],1,0],Salt:[[.9999999999999999,.9999999999999999,.9999999999999999,1],.2,0],Sand:[[.6943609793993195,.6545731440044742,.5176470086456205,1],1,0],Sapphire:[[.32457139937052054,.6037998788073156,.9333368936071903,1],0,0],Silicon:[[.6221378380410515,.6413807843539896,.6843324915074224,1],0,1],Silver:[[.9960333152256678,.9933771717300072,.9884829524812248,1],0,1],"Skin I":[[.9294731606250568,.8198382082422528,.7686203627701881,1],.5,0],"Skin II":[[.9058308770574506,.7253896796496632,.623770679608451,1],.5,0],"Skin III":[[.8112085757532148,.6893703795986317,.6204994654003907,1],.5,0],"Skin IV":[[.6915149282211491,.5137611191823944,.3973231679349948,1],.5,0],"Skin V":[[.5684909314032276,.4209136643681212,.3113788661917849,1],.5,0],"Skin VI":[[.3318300215095819,.24780052799263164,.15170371931624205,1],.5,0],Snow:[[.9309245449811874,.9309245449811874,.9309245449811874,1],.5,0],"Soap Bubble":[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],Sodium:[[.9898209235448922,.9831068887635753,.9713230039665975,1],0,1],Spectralon:[[.9955912773785948,.9955912773785948,.9955912773785948,1],.99,0],"Stainless Steel":[[.8373050318261851,.8204092888324144,.7965522215794997,1],0,1],Terracotta:[[.7704824971380386,.4977885875585741,.36556462992983896,1],1,0],Tire:[[.16409832528706772,.16409832528706772,.16409832528706772,1],.7,0],Titanium:[[.6950701317088461,.6651850846308363,.6350498414533903,1],0,1],"Titanium (Anodized)":[[.6950701317088461,.6651850846308363,.6350498414533903,1],0,1],"Toilet Paper":[[.921191446778721,.9236374349391251,.8982734242546876,1],.9,0],"Toner (Black)":[[.24780052799263164,.24780052799263164,.24780052799263164,1],.5,0],Toothpaste:[[.969722195578235,.971734075809135,.9679343035594902,1],0,0],Tungsten:[[.7592199614249086,.7585878519953947,.7477349871236181,1],0,1],Vanadium:[[.757321566183123,.7522285613418256,.764878304059799,1],0,1],"Vodka (40%)":[[.9999999999999999,.9999999999999999,.9999999999999999,1],0,0],Water:[[.9862476479657677,.9982396109358479,.9986800942631843,1],0,0],Whiteboard:[[.940048004637391,.9390931554211283,.8916551106180227,1],0,0],"Wine (Red)":[[.5926193733390556,.31521546011237783,.2552421051365211,1],0,0],"Wine (White)":[[.9528149513217578,.9476410675959125,.897766606491294,1],0,0],Zinc:[[.9103256807292641,.9280187744328082,.9381370204587529,1],0,1]};const we={subpaths:[],wrap:!0},ct=[0,0];function _n(t){const e=t;function n(a){return Array.isArray(a)&&a.length===2&&a.every(o=>Number.isFinite(o)&&Math.abs(o)<=128)}return!!(e&&n(e.pos)&&(!e.h_in||n(e.h_in))&&(!e.h_out||n(e.h_out)))}function yn(t){const e=t;return!!(e&&Array.isArray(e.subpaths)&&e.subpaths.length<=4096&&e.subpaths.every(n=>n&&Array.isArray(n.points)&&n.points.length<=4096&&n.points.every(_n)))}function dt(t,e,n,a=!1){const r=new OffscreenCanvas(e,e).getContext("2d",{willReadFrequently:!0});if(!r)throw new Error("无法生成路径预览。");r.strokeStyle=r.fillStyle="#fff",r.lineWidth=Math.max(1,(n??.004)*e),r.lineJoin=r.lineCap="round";const i=t.wrap?[-1,0,1]:[0],g=new Path2D,l=new Path2D;for(const p of i)for(const f of i)for(const k of t.subpaths){const{points:w}=k;if(!w.length)continue;const s=k.closed?g:l;s.moveTo((w[0].pos[0]+f)*e,(w[0].pos[1]+p)*e);const _=w.length-+!k.closed;for(let b=0;b<_;b++){const y=w[b],x=w[(b+1)%w.length],C=x.h_in??ct,P=y.h_out??ct;s.bezierCurveTo((y.pos[0]+f+P[0])*e,(y.pos[1]+p+P[1])*e,(x.pos[0]+f+C[0])*e,(x.pos[1]+p+C[1])*e,(x.pos[0]+f)*e,(x.pos[1]+p)*e)}k.closed&&s.closePath()}n!==void 0||a?r.stroke(g):r.fill(g,"evenodd"),r.stroke(l);const v=r.getImageData(0,0,e,e).data;for(let p=0;p<v.length;p+=4)v[p]=v[p+1]=v[p+2]=v[p+3],v[p+3]=255;return v}function Ae(t,e){const n=t.subpaths.map(a=>{const{points:o,closed:r}=a;if(o.length<3||e<=0)return a;let i=o,g=0;if(r){const k=Math.max(0,o.findIndex(s=>(s.kind??"corner")==="corner"));i=[...o.slice(k),...o.slice(0,k),o[k]];const w=i[0].pos;g=1;for(let s=2;s<i.length-1;s++){const _=b=>(b.pos[0]-w[0])**2+(b.pos[1]-w[1])**2;_(i[s])>_(i[g])&&(g=s)}}const l=i.length-1,v=new Set([0,l]),p=r?[[0,g],[g,l]]:[[0,l]];for(r&&v.add(g);p.length;){const[k,w]=p.pop();if(w-k<2)continue;const s=i[k].pos,_=i[w].pos,b=_[0]-s[0],y=_[1]-s[1],x=Math.hypot(b,y);let C=-1,P=e,h=-1;for(let c=k+1;c<w;c++){const d=i[c],m=d.pos[0]-s[0],S=d.pos[1]-s[1];(d.kind??"corner")==="corner"&&h<0&&(h=c);const M=x?Math.abs(b*S-y*m)/x:Math.hypot(m,S);M>P&&(P=M,C=c)}const u=C<0?h:C;u>0&&(v.add(u),p.push([k,u],[u,w]))}r&&v.delete(l);const f=i.filter((k,w)=>v.has(w));return{...a,points:f.length>=(r?3:2)?f:o}});return{...t,subpaths:n}}let mt;function vn(){return mt??=(async()=>{const t=await fetch("/xszw/material-trace.wasm");if(!t.ok)return;const{instance:e}=await WebAssembly.instantiate(await t.arrayBuffer()),n=e.exports,a=["corner","smooth","symmetric"],o=g=>{if(g<5)return we;const l=new DataView(n.memory.buffer,n.output(),g),v=[];let p=5;const f=l.getUint32(1,!0);for(let k=0;k<f;k++){const w=[],s=!!l.getUint8(p),_=l.getUint32(p+1,!0);p+=5;for(let b=0;b<_;b++){const y=x=>[l.getFloat64(x,!0),l.getFloat64(x+8,!0)];w.push({pos:y(p),h_in:y(p+16),h_out:y(p+32),kind:a[l.getUint8(p+48)]??"corner",width:l.getFloat32(p+49,!0)}),p+=53}w.length&&v.push({points:w,closed:s})}return{subpaths:v,wrap:!!l.getUint8(0)}};return{trace:(g,l,v,p)=>{const f=n.input(g.byteLength);return new Uint8Array(n.memory.buffer,f,g.byteLength).set(g),o(n.trace_image(l,v,p.threshold,Number(p.invert),p.policy,p.despeckle,p.alphaMax,Number(p.optimize),p.tolerance))},simplify:(g,l)=>{const v=5+g.subpaths.reduce((w,s)=>w+5+s.points.length*53,0);if(v>16*1024*1024)return Ae(g,l);const p=n.input(v),f=new DataView(n.memory.buffer,p,v);f.setUint8(0,Number(g.wrap)),f.setUint32(1,g.subpaths.length,!0);let k=5;for(const w of g.subpaths){f.setUint8(k,Number(w.closed)),f.setUint32(k+1,w.points.length,!0),k+=5;for(const s of w.points)[...s.pos,...s.h_in??[0,0],...s.h_out??[0,0]].forEach((b,y)=>f.setFloat64(k+y*8,b,!0)),f.setUint8(k+48,Math.max(0,a.indexOf(s.kind??"corner"))),f.setFloat32(k+49,s.width??1,!0),k+=53}return o(n.simplify_path(l))}}})().catch(()=>{}),mt}const gn=(t,e,n,a)=>{const o=new Uint8Array(e*n);for(let v=0;v<o.length;v++){const p=v*4,f=t[p+3]/255,k=(t[p]*.2126+t[p+1]*.7152+t[p+2]*.0722)*f/255+1-f;o[v]=+(k<a.threshold!==a.invert)}const r=o.slice(),i=[],g=(v,p,f)=>p>=0&&f>=0&&p<e&&f<n&&v[f*e+p]!==0;function l(v,p,f){if(a.policy===2)return f;if(a.policy===3)return!f;if(a.policy===4)return!1;if(a.policy===5)return!0;let k=0;for(let s=-2;s<2;s++)for(let _=-2;_<2;_++)k+=Number(g(o,v+_,p+s));const w=k<=8===f;return a.policy===1?!w:w}for(let v=0;v<r.length;v++){if(!r[v])continue;const p=v%e,f=Math.floor(v/e),k=!!o[v];let w=p,s=f,_=0,b=1,y=0;const x=[],C=new Map;do{if(x.push([w,s]),b){const F=Math.min(s,s+b);y+=w*b;const O=C.get(F)??[];O.push(w),C.set(F,O)}if(w+=_,s+=b,w===p&&s===f)break;const c=b,d=-_,m=g(r,Math.floor(w+(_+c)/2),Math.floor(s+(b+d)/2)),S=g(r,Math.floor(w+(_-c)/2),Math.floor(s+(b-d)/2));if(m&&!S)continue;const M=m&&S||!m&&S&&l(w,s,k);_=M?-c:c,b=M?-d:d}while(x.length<=r.length*4);for(const[c,d]of C)if(!(c<0||c>=n)){d.sort((m,S)=>m-S);for(let m=0;m+1<d.length;m+=2)for(let S=Math.max(0,d[m]);S<Math.min(e,d[m+1]);S++)r[c*e+S]^=1}if(Math.abs(y)<a.despeckle||x.length<3)continue;const P=x.filter((c,d)=>{const m=x[(d+x.length-1)%x.length],S=x[(d+1)%x.length];return(c[0]-m[0])*(S[1]-c[1])!==(c[1]-m[1])*(S[0]-c[0])});k||P.reverse();const h=1/Math.max(e,n),u=P.map(([c,d])=>({pos:[c*h,d*h],kind:a.alphaMax>0?"smooth":"corner"}));if(i.push({points:u,closed:!0}),i.length>=4096)break}return a.optimize?Ae({subpaths:i,wrap:!0},a.tolerance/Math.max(e,n)):{subpaths:i,wrap:!0}},ft=[0,0,0,1],bn=[1,1,1,1],K=t=>Math.min(1,Math.max(0,t)),q=t=>t-Math.floor(t),N=(t,e,n)=>t+(e-t)*n,le=t=>t*t*(3-2*t),W=t=>[t,t,t,1],ht=t=>t[0]*.2126+t[1]*.7152+t[2]*.0722,ee=(t,e)=>(t%e+e)%e,Y=(t,e,n)=>{let a=Math.imul(t,374761393)^Math.imul(e,668265263)^Math.imul(n,1013904223);return a=Math.imul(a^a>>>13,1274126177),((a^a>>>16)>>>0)/4294967296},ue=(t,e,n)=>Math.min(n,Math.max(e,t));function _t(t,e,n,a,o){const r=Math.floor(t*=n),i=Math.floor(e*=a),g=t-r,l=e-i,v=(p,f)=>{const k=Y(ee(r+p,n),ee(i+f,a),o)*Math.PI*2;return Math.cos(k)*(g-p)+Math.sin(k)*(l-f)};return .5+N(N(v(0,0),v(1,0),le(g)),N(v(0,1),v(1,1),le(g)),le(l))*.72}function xe(t,e,n){const a=(t+e)*.3660254038,o=Math.floor(t+a),r=Math.floor(e+a),i=(o+r)*.2113248654,g=t-o+i,l=e-r+i;function v(p,f){const k=(p+f)*.2113248654,w=g-p+k,s=l-f+k,_=Math.max(0,.5-w*w-s*s),b=Y(o+p,r+f,n)*Math.PI*2;return _**4*(Math.cos(b)*w+Math.sin(b)*s)}return .5+35*(v(0,0)+v(+(g>l),+(g<=l))+v(1,1))}function wn(t,e,n,a,o,r,i){let g=0,l=1,v=0;for(let p=0;p<r;p++)g+=_t(t,e,n<<p,a<<p,o+p*31)*l,v+=l,l*=i;return g/v}function xn(t,e,n,a,o,r){const i=Math.floor(t*=n),g=Math.floor(e*=n);let l=9,v=9;for(let k=-1;k<=1;k++)for(let w=-1;w<=1;w++){const s=i+w,_=g+k,b=ee(s,n),y=ee(_,n),x=(s+N(.5,Y(b,y,o),a)-t)**2+(_+N(.5,Y(b,y,o+9),a)-e)**2;x<l?(v=l,l=x):x<v&&(v=x)}const p=Math.sqrt(l),f=Math.sqrt(v);return r==="Edges"?(f-p)*1.5:r==="F2"?f:r==="F2-F1"?f-p:p}function yt(t,e,n,a,o=ft){if(!t)return o;const r=(Math.floor(q(a)*e)*e+Math.floor(q(n)*e))*4;return t instanceof Float32Array?[t[r],t[r+1],t[r+2],t[r+3]]:[t[r]/255,t[r+1]/255,t[r+2]/255,t[r+3]/255]}function kn(t,e){const n=t.findIndex(r=>r.position>e);if(n<0)return t.at(-1)?.color??ft;if(n===0)return t[0].color;const a=t[n-1],o=t[n];return a.color.map((r,i)=>N(r,o.color[i],(e-a.position)/(o.position-a.position)))}function Mn(t,e,n){const a=Math.hypot(t,e,n)||1;return[t/a,e/a,n/a]}const vt=hn;function Sn(t,e,n,a,o,r,i){const g=h=>t.params[h]?.value??pe[t.kind].params[h]?.value,l=(h,u,c=-1e4,d=1e4)=>{const m=g(h);return ue(typeof m=="number"&&Number.isFinite(m)?m:u,c,d)},v=(h,u)=>{const c=g(h);return typeof c=="string"?c:u},p=(h,u)=>{const c=g(h);return Array.isArray(c)&&c.length===u.length&&c.every(d=>typeof d=="number"&&Number.isFinite(d))?c:u},f=(h,u,c=192)=>Math.round(l(h,u,1,c)),k=l("seed",0,0,4294967295)+a>>>0,w=v("tiling_mode","Both (Seamless)"),s=w.startsWith("Both")||w.startsWith("Horizontal"),_=w.startsWith("Both")||w.startsWith("Vertical"),b=(h,u,c,d)=>yt(o[h],n,s?u:ue(u,0,1-.5/n),_?c:ue(c,0,1-.5/n),d),y=(h,u,c)=>ht(b(h,u,c)),x=(h,u)=>b("input",h,u),C=1/n,P={kind:t.kind,port:e,seed:k,resolution:n,number:l,integer:f,string:v,value:g,sample:b,has:h=>!!o[h]};switch(t.kind){case"type_text":case"image_import":case"path":return(h,u)=>yt(i,n,h,u);case"simplex_noise":{const h=f("scale",6),u=f("octaves",3,8),c=l("persistence",.5,.01,1);return(d,m)=>{let S=0,M=0,F=1,O=h;for(let I=0;I<u;I++,F*=c,O*=2){const B=d*O,G=m*O,A=k+I*19;S+=F*N(N(xe(B,G,A),xe(B-O,G,A),le(d)),N(xe(B,G-O,A),xe(B-O,G-O,A),le(d)),le(m)),M+=F}return W(S/M)}}case"uniform_color":{const h=p("color",bn);return()=>h}case"perlin_noise":case"clouds":case"fractal_sum":case"anisotropic_noise":{const h=f("scale",8),u=f("scale_x",h),c=f("scale_y",h),d=f("octaves",t.kind==="clouds"?5:3,8),m=l("gain",l("persistence",l("softness",.5)),0,1);return(S,M)=>W(wn(S,M,u,c,k,d,m))}case"voronoi":{const h=f("scale",8),u=l("jitter",.85,0,1),c=v("mode","F1");return(d,m)=>W(xn(d,m,h,u,k,c))}case"tile_generator":{const h=f("columns",6),u=f("rows",6),c=l("offset",.5),d=l("gap",.02,0,.4),m=l("bevel",.08,.001,.5),S=l("luminance_jitter",0,0,1),M=l("size_jitter",0,0,.35),F=v("layout","Brick")==="Herringbone";return(O,I)=>{let B=O*h,G=I*u;if(F){const X=O*h+I*h,V=I*h-O*h,H=ee(Math.floor(X)+Math.floor(V),2)===1;B=H?V/2:X/2,G=H?X*2:V*2}else B+=ee(Math.floor(G),2)*c;const A=ee(Math.floor(G),F?h*2:u),R=ee(Math.floor(B),h),T=q(B),U=q(G),j=Math.min(T,U,1-T,1-U),te=d+Y(R,A,k+1)*M;return W(le(K((j-te)/m))*(1-S*Y(R,A,k)))}}case"blend":{const h=v("mode","Copy"),u=l("opacity",1,0,1);return(c,d)=>{const m=b("base",c,d),S=b("blend",c,d),M=u*(o.mask?y("mask",c,d):1);return m.map((F,O)=>{const I=S[O];if(O===3)return N(F,I,M);switch(h){case"Multiply":return N(F,F*I,M);case"Overlay":return N(F,F<.5?2*F*I:1-2*(1-F)*(1-I),M);case"Add":return F+I*M;case"Subtract":return F-I*M;case"Max":return N(F,Math.max(F,I),M);case"Min":return N(F,Math.min(F,I),M);case"Screen":return N(F,1-(1-F)*(1-I),M);default:return N(F,I,M)}})}}case"levels":{const h=l("in_low",0),u=l("in_high",1),c=l("gamma",1,.01,10),d=l("out_low",0),m=l("out_high",1);return(S,M)=>x(S,M).map((F,O)=>O===3?F:N(d,m,K((F-h)/Math.max(.001,u-h))**(1/c)))}case"invert":return(h,u)=>x(h,u).map((c,d)=>d===3?c:1-c);case"threshold":{const h=l("threshold",.5);return(u,c)=>W(y("input",u,c)>=h?1:0)}case"gradient_map":{const h=g("gradient"),u=(Array.isArray(h)?h:[]).filter(c=>Number.isFinite(c?.position)&&Array.isArray(c?.color)&&c.color.length===4&&c.color.every(Number.isFinite)).slice(0,64).sort((c,d)=>c.position-d.position);return(c,d)=>u.length?kn(u,y("input",c,d)):x(c,d)}case"material_preset":{const[h,u,c]=vt[v("preset","Brick")]??vt.Brick,d=l("amount",1,0,1);return e==="metallic"?(m,S)=>W(o.metallic?N(y("metallic",m,S),c,d):c):e==="roughness"?(m,S)=>W(o.roughness?N(y("roughness",m,S),u,d):u):(m,S)=>b("base_color",m,S,h).map((M,F)=>N(M,h[F],d))}case"directional_blur":{const h=l("angle",0)*Math.PI/180,u=l("radius",.04,0,.5),c=Math.cos(h)*u/6,d=Math.sin(h)*u/6;return(m,S)=>{const M=[0,0,0,0];for(let F=-6;F<=6;F++){const O=x(m+c*F,S+d*F);for(let I=0;I<4;I++)M[I]+=O[I]*(7-Math.abs(F))/49}return M}}case"height_to_normal":{const h=l("intensity",1,0,20)*5,u=r||v("format","")==="DirectX"?-1:1;return(c,d)=>{const m=y("input",c-C,d)-y("input",c+C,d),S=y("input",c,d+C)-y("input",c,d-C);return[...Mn(m*h,S*h*u,1).map(M=>.5+.5*M),1]}}case"height_to_ao":case"bevel":{const h=t.kind==="bevel",u=h?l("distance",.02,.001,.15):l("radius",.007,.001,.1),c=l(h?"convexity":"intensity",1,.01,8);return(d,m)=>{const S=y("input",d,m),M=[y("input",d+u,m),y("input",d-u,m),y("input",d,m+u),y("input",d,m-u)],F=(M[0]+M[1]+M[2]+M[3])/4;return W(h?N(S,F,K(c*.65)):1-Math.max(0,F-S)*c)}}case"warp":{const h=l("amount",.04,-1,1);return(u,c)=>x(u+(y("intensity",u+C,c)-y("intensity",u-C,c))*h,c+(y("intensity",u,c+C)-y("intensity",u,c-C))*h)}case"thread_shape":{const h=f("plies",3,16);return(u,c)=>{const d=q(u+c)*h;return W(e==="ply_id"?Math.floor(d)/h:Math.sqrt(Math.max(0,1-(2*q(d)-1)**2)))}}case"fabric_generator":{const h=f("columns",24),u=f("rows",24),c=v("weave_type","Plain Weave");return(d,m)=>{const S=q(d*h),M=q(m*u),F=Math.floor(d*h),O=Math.floor(m*u),I=c==="Plain Weave"?(F+O)%2===0:ee(F-O,4)<2,B=I?S:M,G=Math.sqrt(Math.max(0,1-((B-.5)*2.15)**2)),A=y(e==="ply_id"?"fiber_ply_id":"fiber",B,I?m:d);return W(e==="ply_id"?(I?.5:0)+A*.5:G*(.55+A*.25)+(I?.12:.035))}}case"block_shift":{const h=f("columns",12),u=f("rows",12),c=l("amount",.25,0,1),d=l("max_offset",.08,0,1),m=v("direction","Both");return(S,M)=>{const F=Math.floor(S*h),O=Math.floor(M*u);return Y(F,O,k)>=c?b("image",S,M):b("image",S+(m==="Vertical"?0:(Y(F,O,k+1)*2-1)*d),M+(m==="Horizontal"?0:(Y(F,O,k+2)*2-1)*d))}}case"channel_split":{const h=[p("offset_r",[.015,0]),p("offset_g",[0,0]),p("offset_b",[-.015,0])],u=l("strength",1,0,1);return(c,d)=>[...h.map(([m,S],M)=>b("image",c+m*u,d+S*u)[M]),b("image",c,d)[3]]}case"ordered_dither":{const h=v("pattern","Bayer 4x4"),u=lt(h),c=Math.ceil(f("cells",96,1024)/u)*u,d=f("levels",5,64)-1||1,m=l("spread",.8,0,2),S=v("mode","Luminance")==="Per Channel",M=l("bias",0,-.5,.5);return(F,O)=>{const I=Math.floor(F*c),B=Math.floor(O*c),G=ut(h,I,B,k),A=b("image",F,O),R=j=>K(Math.round(j*d+(G-.5+M)*m)/d),T=ht(A),U=T>1e-4?R(T)/T:0;return A.map((j,te)=>te===3?j:S?R(j):T>1e-4?j*U:R(T))}}case"panel_layout":{const h=f("grid_div",4,30),u=Math.max(2,Math.round(h*.75)),c=Math.max(2,Math.round(h*.5)),d=l("gap",.01,0,.12);return(m,S)=>{const M=S*c,F=Math.floor(M),O=m*u+F%2*.5,I=Math.min(q(O)/u,(1-q(O))/u,q(M)/c,(1-q(M))/c);return W(e==="panel_id"||e==="panel_index"?Y(ee(Math.floor(O),u),F,k):e==="uv_u"?q(O):e==="uv_v"?q(M):K(e==="seam"?1-I/Math.max(d,C):(I-d/2)*12))}}case"bevel_profile":{const h=l("width",.006,1e-4,.5)*12,u=l("depth",.5,0,1),c=v("preset","Round"),d=l("wall",.35,0,1);return(m,S)=>{const M=K(y("sdf",m,S)/h),F=c==="Round"?Math.sqrt(1-(1-M)**2):M;return W(e==="u"?M:e==="edge"?1-M:e==="top"?+(M>=1):u*N(F,M>0?1:0,d))}}case"fasteners":{const h=l("spacing",.045,.005,.5),u=l("head_radius",.0055,.001,.06),c=l("head_height",.22,0,1),d=l("missing",.04,0,1),m=v("kind","Rivet Dome"),S=Math.max(2,Math.round(1/h));return(M,F)=>{const O=Math.round(F*3),I=Math.floor(M*S),B=(q(M*S)-.5)/S,G=F-O/3-.012,A=!o.path||y("path",M,F)<.24,R=m==="Hex Bolt"?Math.max(Math.abs(G),Math.abs(B)*.866+Math.abs(G)*.5):Math.hypot(B,G),T=!A||Y(I,ee(O,3),k)<d?0:Math.max(0,1-R/u),U=m==="Rivet Dome"?Math.sqrt(T):Math.min(1,T*3);return W(e==="fastener_id"?T>0?Y(I,O,k):0:e==="mask"?+(T>0):y("base",M,F)+U*c)}}case"edge_wear":{const h=l("amount",.45,0,1);return(u,c)=>{const d=y("sdf",u,c),m=K(1-Math.abs(d-.085)*17)*h*_t(u,c,96,96,k);return W(e==="wear"?m:e==="cavity"?K(1-d*24):y("height",u,c)-m)}}default:return dn(P)??fn(P)??x}}function Ee(t,e,n,a=!1,o={},r,i){const g={},l={},v=new Map,p=new Map,f=new Map,k=w=>a?Float32Array.from(w,s=>s/255):w;for(const w of t.connections){const s=w.from_node+":"+w.from_port;v.set(s,(v.get(s)??0)+1);const _=p.get(w.to_node)??[];_.push(w),p.set(w.to_node,_)}for(const w of st(t)){const s=t.nodes[w],_=p.get(w)??[],b=Object.fromEntries(_.map(u=>[u.to_port,l[u.from_node+":"+u.from_port]])),y=_.find(u=>u.to_port==="input"&&u.from_port==="path"),x=y?f.get(y.from_node):void 0,C=u=>s.params[u]?.value??pe[s.kind].params[u]?.value,P=(u,c)=>{const d=C(u);return typeof d=="number"&&Number.isFinite(d)?d:c};let h;if(s.kind==="path"){const u=C("path");h=yn(u)?u:we}else if(s.kind==="image_trace"){const u=b.image;if(u){const c=u instanceof Float32Array?Uint8ClampedArray.from(u,m=>m*255):u;h=(i?.trace??gn)(c,e,e,{threshold:K(P("threshold",.5)),invert:C("invert")===!0,policy:Math.max(0,["Minority","Majority","Black","White","Left","Right"].indexOf(String(C("turn_policy")))),despeckle:Math.max(0,Math.min(1e5,Math.round(P("despeckle",2)))),alphaMax:ue(P("alpha_max",1),0,3),optimize:C("optimize")!==!1,tolerance:ue(P("opt_tolerance",.2),0,10)})}else h=we}else s.kind==="path_simplify"&&(h=x?(i?.simplify??Ae)(x,ue(P("tolerance",.002),0,1)):we);if(h&&(f.set(w,h),i&&n?.id===w&&(i.path=h)),s.kind.startsWith("output_"))b.input&&(g[s.kind.slice(7)]=b.input),n?.id===w&&b.input&&(g.node=b.input);else for(const u of pe[s.kind].outputs){const c=w+":"+u,d=n?.id===w&&n.port===u;if(!v.has(c)&&!d)continue;if(h&&(u==="path"||u==="preview_mask")){const F=k(dt(h,e,void 0,u==="preview_mask"&&s.kind==="path"));v.has(c)&&(l[c]=F),d&&(g.node=F);continue}if(x&&s.kind==="path_to_mask"){const F=C("mode")==="Outline"?ue(P("outline_width",.015),1e-4,1):void 0,O=k(dt(x,e,F));v.has(c)&&(l[c]=O),d&&(g.node=O);continue}if(r?.processed.has(w)){const F=r.maps[c];if(F){const O=a?F:Uint8ClampedArray.from(F,I=>I*255);v.has(c)&&(l[c]=O),d&&(g.node=O)}continue}const m=a?new Float32Array(e*e*4):new Uint8ClampedArray(e*e*4),S=a?1:255,M=Sn(s,u,e,t.settings.seed,b,t.settings.normal_format==="DirectX",o[w]);for(let F=0,O=0;F<e;F++)for(let I=0;I<e;I++,O+=4){const B=M((I+.5)/e,(F+.5)/e);m[O]=K(B[0])*S,m[O+1]=K(B[1])*S,m[O+2]=K(B[2])*S,m[O+3]=K(B[3])*S}v.has(c)&&(l[c]=m),d&&(g.node=m)}for(const u of _){const c=u.from_node+":"+u.from_port,d=(v.get(c)??1)-1;d===0&&delete l[c],v.set(c,d)}}return g}async function Fn(t,e){const n={},a=Object.entries(t.nodes).filter(([,i])=>["image_import","type_text"].includes(i.kind));if(!a.length)return n;const r=new OffscreenCanvas(e,e).getContext("2d",{willReadFrequently:!0});if(!r)return n;for(const[i,g]of a){const l=p=>g.params[p]?.value;if(r.clearRect(0,0,e,e),g.kind==="image_import"){const p=l("image");if(!p?.embedded_base64){if(p?.path)throw new Error("此工程引用外部图像，请在图像导入节点重新选择文件。");continue}const f=Uint8Array.from(atob(p.embedded_base64),w=>w.charCodeAt(0)),k=await createImageBitmap(new Blob([f]));try{r.drawImage(k,0,0,e,e)}finally{k.close()}}else{const p=String(l("text")??"材质").slice(0,512),f=String(l("font_family")||"sans-serif").replace(/[^\p{L}\p{N} _-]/gu,"");r.font=`${Math.max(1,Math.min(e*4,Number(l("size")??.2)*e))}px ${f||"sans-serif"}`,r.textAlign=l("align")==="Left"?"left":l("align")==="Right"?"right":"center",r.textBaseline="middle",r.fillStyle="#fff",r.fillText(p,r.textAlign==="left"?e*.05:r.textAlign==="right"?e*.95:e/2,e/2,e*.9)}const v=r.getImageData(0,0,e,e).data;if(g.kind!=="image_import"||l("grayscale"))for(let p=0;p<v.length;p+=4){const f=(v[p]*.2126+v[p+1]*.7152+v[p+2]*.0722)*v[p+3]/255;v[p]=v[p+1]=v[p+2]=f,v[p+3]=255}n[i]=v}return n}var Cn=`// SPDX-License-Identifier: MIT OR Apache-2.0\r
// common.wgsl — shared helpers for node shaders (hashing, gradients, tiling).\r
//\r
// Every generator must be *periodic*: sampling just past the right edge of\r
// the UV domain must match sampling just past the left edge, so textures\r
// tile seamlessly. The helpers below hash on integer lattice *cell*\r
// coordinates wrapped into a fixed-size period, rather than on raw\r
// floating-point UVs, which is what makes that possible.\r
\r
// Hashes a 2D integer cell coordinate to a pseudo-random float in [0, 1).\r
// Same idea as Blender's "White Noise" texture node, but we hash integers\r
// (lattice points) instead of the continuous UV so wrapping is exact.\r
fn hash2(cell: vec2<i32>, seed: u32) -> f32 {\r
    var x = u32(cell.x) * 1664525u + u32(cell.y) * 1013904223u + seed * 374761393u;\r
    x = (x ^ (x >> 16u)) * 2246822519u;\r
    x = (x ^ (x >> 13u)) * 3266489917u;\r
    x = x ^ (x >> 16u);\r
    return f32(x) / 4294967295.0;\r
}\r
\r
// Hashes 3 integers to a pseudo-random float in [0, 1) — the same hash as\r
// Stitch/Knit/French Knot's own \`crate::stitch::hash01\` on the Rust side and\r
// \`noise_reference.py\`'s \`hash01\` in the Gabor/Streaks reference package;\r
// port bit-exactly, since Gabor Noise and Scattered Streaks must match that\r
// package's golden fixtures exactly.\r
fn hash01(a: u32, b: u32, c: u32) -> f32 {\r
    var h: u32 = (a * 73856093u) ^ (b * 19349663u) ^ (c * 83492791u);\r
    h = h ^ (h >> 13u);\r
    h = h * 0x5BD1E995u;\r
    h = h ^ (h >> 15u);\r
    return f32(h & 0xFFFFFFu) / f32(0x1000000u);\r
}\r
\r
// A pseudo-random unit gradient vector for a lattice point, wrapped to\r
// \`period\` on each axis where that axis's \`wrap_*\` is true — this is what\r
// makes Perlin noise below tile on that axis. When an axis's wrap is false,\r
// its coordinate is hashed raw instead of modulo \`period\`: the lattice just\r
// keeps extending past the texture's edge (like cropping a window out of an\r
// infinite noise field) rather than forcing the far edge's gradient to match\r
// the near edge's, which is what breaks the forced seam on that axis.\r
fn gradient(cell: vec2<i32>, period: i32, seed: u32, wrap_x: bool, wrap_y: bool) -> vec2<f32> {\r
    var cx = cell.x;\r
    var cy = cell.y;\r
    if wrap_x {\r
        cx = ((cx % period) + period) % period;\r
    }\r
    if wrap_y {\r
        cy = ((cy % period) + period) % period;\r
    }\r
    let angle = hash2(vec2<i32>(cx, cy), seed) * 6.28318530718;\r
    return vec2<f32>(cos(angle), sin(angle));\r
}\r
\r
// Smootherstep (Perlin's improved fade curve): 6t^5 - 15t^4 + 10t^3.\r
fn fade(t: f32) -> f32 {\r
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);\r
}\r
\r
// Tileable 2D Perlin (gradient) noise. \`uv\` is in [0, 1); \`period\` is how\r
// many noise cells fit across the texture (so the gradient lattice wraps\r
// exactly at the texture edges, on whichever axes \`wrap_x\`/\`wrap_y\` enable —\r
// see \`gradient\` above). Returns a value in roughly [-1, 1].\r
fn perlin_2d(uv: vec2<f32>, period: i32, seed: u32, wrap_x: bool, wrap_y: bool) -> f32 {\r
    let p = uv * f32(period);\r
    let cell = vec2<i32>(floor(p));\r
    let local = fract(p);\r
\r
    let g00 = gradient(cell + vec2<i32>(0, 0), period, seed, wrap_x, wrap_y);\r
    let g10 = gradient(cell + vec2<i32>(1, 0), period, seed, wrap_x, wrap_y);\r
    let g01 = gradient(cell + vec2<i32>(0, 1), period, seed, wrap_x, wrap_y);\r
    let g11 = gradient(cell + vec2<i32>(1, 1), period, seed, wrap_x, wrap_y);\r
\r
    let d00 = local - vec2<f32>(0.0, 0.0);\r
    let d10 = local - vec2<f32>(1.0, 0.0);\r
    let d01 = local - vec2<f32>(0.0, 1.0);\r
    let d11 = local - vec2<f32>(1.0, 1.0);\r
\r
    let n00 = dot(g00, d00);\r
    let n10 = dot(g10, d10);\r
    let n01 = dot(g01, d01);\r
    let n11 = dot(g11, d11);\r
\r
    let u = fade(local.x);\r
    let v = fade(local.y);\r
\r
    let nx0 = mix(n00, n10, u);\r
    let nx1 = mix(n01, n11, u);\r
    return mix(nx0, nx1, v);\r
}\r
\r
// Like \`gradient\`, but wraps each axis to its own period — the lattice is\r
// then an axis-aligned rectangle of cells rather than a square, which is\r
// what lets \`perlin_2d_aniso\` below sample a different frequency per axis\r
// while each axis still wraps exactly at the texture edge.\r
fn gradient_aniso(cell: vec2<i32>, period: vec2<i32>, seed: u32, wrap_x: bool, wrap_y: bool) -> vec2<f32> {\r
    var cx = cell.x;\r
    var cy = cell.y;\r
    if wrap_x {\r
        cx = ((cx % period.x) + period.x) % period.x;\r
    }\r
    if wrap_y {\r
        cy = ((cy % period.y) + period.y) % period.y;\r
    }\r
    let angle = hash2(vec2<i32>(cx, cy), seed) * 6.28318530718;\r
    return vec2<f32>(cos(angle), sin(angle));\r
}\r
\r
// Tileable 2D Perlin noise with an independent period per axis (see\r
// \`gradient_aniso\` above) — same lattice-interpolation shape as\r
// \`perlin_2d\`, just sampling \`period.x\` cells across X and \`period.y\`\r
// cells across Y instead of one shared period. Stretching one axis\r
// relative to the other is what makes the result anisotropic (streaky\r
// along whichever axis has the larger period). Returns a value in\r
// roughly [-1, 1].\r
fn perlin_2d_aniso(uv: vec2<f32>, period: vec2<i32>, seed: u32, wrap_x: bool, wrap_y: bool) -> f32 {\r
    let p = uv * vec2<f32>(period);\r
    let cell = vec2<i32>(floor(p));\r
    let local = fract(p);\r
\r
    let g00 = gradient_aniso(cell + vec2<i32>(0, 0), period, seed, wrap_x, wrap_y);\r
    let g10 = gradient_aniso(cell + vec2<i32>(1, 0), period, seed, wrap_x, wrap_y);\r
    let g01 = gradient_aniso(cell + vec2<i32>(0, 1), period, seed, wrap_x, wrap_y);\r
    let g11 = gradient_aniso(cell + vec2<i32>(1, 1), period, seed, wrap_x, wrap_y);\r
\r
    let d00 = local - vec2<f32>(0.0, 0.0);\r
    let d10 = local - vec2<f32>(1.0, 0.0);\r
    let d01 = local - vec2<f32>(0.0, 1.0);\r
    let d11 = local - vec2<f32>(1.0, 1.0);\r
\r
    let n00 = dot(g00, d00);\r
    let n10 = dot(g10, d10);\r
    let n01 = dot(g01, d01);\r
    let n11 = dot(g11, d11);\r
\r
    let u = fade(local.x);\r
    let v = fade(local.y);\r
\r
    let nx0 = mix(n00, n10, u);\r
    let nx1 = mix(n01, n11, u);\r
    return mix(nx0, nx1, v);\r
}\r
\r
// 2D simplex noise (Gustavson-style skewed-triangle lattice). \`uv\` is in\r
// [0, 1); \`period\` is how many noise cells fit across the texture. Returns a\r
// value in roughly [-1, 1].\r
//\r
// NOT tileable on its own, unlike \`perlin_2d\` — this is the raw primitive;\r
// use \`tileable_simplex_2d\` below for an actually-seamless result. Every\r
// lattice point's gradient comes from \`gradient()\`, which wraps to \`period\`\r
// before hashing, so the *gradients* repeat every \`period\` cells — but\r
// simplex's skewed lattice doesn't line up with that period the way\r
// Perlin's axis-aligned square grid does (skewing by a non-integer amount\r
// shifts which simplex cell/corner a given point falls into, so the\r
// triangle boundaries themselves drift relative to the gradient period).\r
// Confirmed by testing, not assumed: \`simplex_2d\` alone fails the tiling\r
// test by a real, visible margin, not a rounding-level one.\r
fn simplex_2d(uv: vec2<f32>, period: i32, seed: u32, wrap_x: bool, wrap_y: bool) -> f32 {\r
    let skew = 0.36602540378; // (sqrt(3) - 1) / 2\r
    let unskew = 0.21132486541; // (3 - sqrt(3)) / 6\r
\r
    let p = uv * f32(period);\r
    let s = (p.x + p.y) * skew;\r
    let cell_f = floor(p + vec2<f32>(s, s));\r
    let t = (cell_f.x + cell_f.y) * unskew;\r
    let origin = cell_f - vec2<f32>(t, t);\r
    let d0 = p - origin;\r
\r
    var i1 = 0;\r
    var j1 = 1;\r
    if d0.x > d0.y {\r
        i1 = 1;\r
        j1 = 0;\r
    }\r
\r
    let d1 = d0 - vec2<f32>(f32(i1), f32(j1)) + vec2<f32>(unskew, unskew);\r
    let d2 = d0 - vec2<f32>(1.0, 1.0) + vec2<f32>(2.0 * unskew, 2.0 * unskew);\r
\r
    let cell = vec2<i32>(cell_f);\r
    let g0 = gradient(cell, period, seed, wrap_x, wrap_y);\r
    let g1 = gradient(cell + vec2<i32>(i1, j1), period, seed, wrap_x, wrap_y);\r
    let g2 = gradient(cell + vec2<i32>(1, 1), period, seed, wrap_x, wrap_y);\r
\r
    var n0 = 0.0;\r
    var t0 = 0.5 - dot(d0, d0);\r
    if t0 > 0.0 {\r
        t0 = t0 * t0;\r
        n0 = t0 * t0 * dot(g0, d0);\r
    }\r
\r
    var n1 = 0.0;\r
    var t1 = 0.5 - dot(d1, d1);\r
    if t1 > 0.0 {\r
        t1 = t1 * t1;\r
        n1 = t1 * t1 * dot(g1, d1);\r
    }\r
\r
    var n2 = 0.0;\r
    var t2 = 0.5 - dot(d2, d2);\r
    if t2 > 0.0 {\r
        t2 = t2 * t2;\r
        n2 = t2 * t2 * dot(g2, d2);\r
    }\r
\r
    return 70.0 * (n0 + n1 + n2);\r
}\r
\r
// A genuinely seamless-tiling version of \`simplex_2d\`, built by blending it\r
// with 3 copies of itself shifted by exactly one period in x, y, and both —\r
// the standard technique for tiling a noise function that isn't periodic on\r
// its own (Perlin's original 2002 tileable-noise note describes the same\r
// idea). \`uv\` is in [0, 1), not pre-multiplied by \`period\`, since the blend\r
// weights need the unscaled position.\r
//\r
// Why this is exact, not approximate: at uv.x = 0 the weight \`wx\` is exactly\r
// 1, so the blend reduces to just \`simplex_2d(uv, ...)\`; at uv.x = 1, \`wx\`\r
// is exactly 0, so it reduces to just the shifted copy evaluated at\r
// \`uv.x - 1 = 0\` — the *same* function call as the uv.x = 0 case. The two\r
// edges are mathematically forced to agree, not just close. In practice a\r
// texel never lands exactly on uv.x/y = 0 or 1 (samples are at pixel\r
// centers), so the match is extremely close rather than bit-exact, same as\r
// every other tileable noise here.\r
//\r
// \`wrap_x\`/\`wrap_y\` control which axes get this blended treatment at all —\r
// an axis with wrap off skips its blend term entirely (and tells the\r
// underlying \`simplex_2d\`/\`gradient\` calls not to wrap that axis's lattice\r
// either), so it shows the raw, non-repeating noise field on that axis\r
// instead of a forced seamless blend.\r
fn tileable_simplex_2d(uv: vec2<f32>, period: i32, seed: u32, wrap_x: bool, wrap_y: bool) -> f32 {\r
    if !wrap_x && !wrap_y {\r
        return simplex_2d(uv, period, seed, false, false);\r
    }\r
    if wrap_x && !wrap_y {\r
        let wx = 1.0 - uv.x;\r
        let n0 = simplex_2d(uv, period, seed, true, false);\r
        let n1 = simplex_2d(vec2<f32>(uv.x - 1.0, uv.y), period, seed, true, false);\r
        return n0 * wx + n1 * (1.0 - wx);\r
    }\r
    if wrap_y && !wrap_x {\r
        let wy = 1.0 - uv.y;\r
        let n0 = simplex_2d(uv, period, seed, false, true);\r
        let n1 = simplex_2d(vec2<f32>(uv.x, uv.y - 1.0), period, seed, false, true);\r
        return n0 * wy + n1 * (1.0 - wy);\r
    }\r
    let wx = 1.0 - uv.x;\r
    let wy = 1.0 - uv.y;\r
    let n00 = simplex_2d(uv, period, seed, true, true);\r
    let n10 = simplex_2d(vec2<f32>(uv.x - 1.0, uv.y), period, seed, true, true);\r
    let n01 = simplex_2d(vec2<f32>(uv.x, uv.y - 1.0), period, seed, true, true);\r
    let n11 = simplex_2d(vec2<f32>(uv.x - 1.0, uv.y - 1.0), period, seed, true, true);\r
    return n00 * wx * wy + n10 * (1.0 - wx) * wy + n01 * wx * (1.0 - wy)\r
        + n11 * (1.0 - wx) * (1.0 - wy);\r
}\r
\r
// Wraps an integer pixel coordinate into [0, size) — repeat addressing for\r
// \`textureLoad\`, which (unlike \`textureSample\`) has no built-in wrap mode.\r
fn wrap_coord(coord: i32, size: i32) -> i32 {\r
    return ((coord % size) + size) % size;\r
}\r
\r
// Shared by any node with a "Tiling Mode" param (\`mc_nodes::tiling::\r
// TilingMode\` on the Rust side — Transform 2D, Warp, Blur, ...): \`flags\`\r
// packs wrap-X in bit 0, wrap-Y in bit 1, matching \`TilingMode::as_u32\`.\r
// \`Both\` (every node's default, matching the always-on behavior before this\r
// param existed) sets both bits.\r
fn wraps_x(flags: u32) -> bool {\r
    return (flags & 1u) != 0u;\r
}\r
\r
fn wraps_y(flags: u32) -> bool {\r
    return (flags & 2u) != 0u;\r
}\r
\r
// Wraps or clamps a single axis of an integer texel coordinate that's gone\r
// out of [0, size) from reading a neighboring pixel (a blur/warp/sharpen\r
// tap) — \`wrap_coord\` when that axis should tile, clamp-to-edge (repeat the\r
// border texel, the standard "don't tile" addressing mode) when it\r
// shouldn't.\r
fn tile_coord(coord: i32, size: i32, wrap: bool) -> i32 {\r
    if wrap {\r
        return wrap_coord(coord, size);\r
    }\r
    return clamp(coord, 0, size - 1);\r
}\r
\r
// Same idea as \`tile_coord\`, for a single axis of a continuous UV backward-\r
// mapped outside [0, 1) (e.g. Transform 2D's offset/rotated sample\r
// position): \`fract\` when that axis should tile, clamp to the last valid\r
// value otherwise so an offset that pushes content off one edge reveals a\r
// stretched copy of the border pixel instead of the opposite edge's content.\r
fn tile_uv(p: f32, wrap: bool) -> f32 {\r
    if wrap {\r
        return fract(p);\r
    }\r
    return clamp(p, 0.0, 0.999999);\r
}\r
\r
// Tileable 2D Voronoi/Worley "cells": returns (F1, F2), the distances to the\r
// nearest and second-nearest jittered points. Each cell gets one point,\r
// placed randomly inside it and wrapped to \`period\` on each axis where that\r
// axis's \`wrap_*\` is true, the same way \`gradient\` above wraps its lattice —\r
// an axis with wrap off hashes its neighbor coordinate raw instead, so the\r
// point placement just keeps extending past that edge rather than forcing a\r
// seam there.\r
fn voronoi_f1f2(\r
    uv: vec2<f32>,\r
    period: i32,\r
    jitter: f32,\r
    seed: u32,\r
    wrap_x: bool,\r
    wrap_y: bool,\r
) -> vec2<f32> {\r
    let p = uv * f32(period);\r
    let cell = vec2<i32>(floor(p));\r
    let local = fract(p);\r
\r
    var f1 = 1e9;\r
    var f2 = 1e9;\r
    for (var dy = -1; dy <= 1; dy = dy + 1) {\r
        for (var dx = -1; dx <= 1; dx = dx + 1) {\r
            let neighbor = cell + vec2<i32>(dx, dy);\r
            var nx = neighbor.x;\r
            var ny = neighbor.y;\r
            if wrap_x {\r
                nx = wrap_coord(neighbor.x, period);\r
            }\r
            if wrap_y {\r
                ny = wrap_coord(neighbor.y, period);\r
            }\r
            let wrapped = vec2<i32>(nx, ny);\r
            let rand = vec2<f32>(hash2(wrapped, seed), hash2(wrapped, seed + 7919u));\r
            let point_pos = vec2<f32>(f32(dx), f32(dy)) + 0.5 + (rand - 0.5) * jitter;\r
            let dist = length(point_pos - local);\r
            if dist < f1 {\r
                f2 = f1;\r
                f1 = dist;\r
            } else if dist < f2 {\r
                f2 = dist;\r
            }\r
        }\r
    }\r
    return vec2<f32>(f1, f2);\r
}\r
\r
// A recursively-defined ordered-dither (Bayer) threshold matrix, for any\r
// power-of-two \`size\` — public-domain technique (see e.g. Wikipedia's\r
// "Ordered dithering" article for the general recursive definition):\r
// doubling the matrix size tiles 4 copies of the smaller matrix into the 4\r
// quadrants, each copy scaled by 4 and offset by a fixed per-quadrant\r
// constant {0, 2, 3, 1} (top-left, top-right, bottom-left, bottom-right).\r
// That recursion is built here bit-by-bit, least-significant first: each\r
// loop iteration consumes one more bit of \`cell.x\`/\`cell.y\`, multiplies the\r
// running total by 4 (undoing one level of the previous, finer recursion)\r
// and adds this level's own quadrant constant — which is exactly the\r
// recursive definition read outward from its base case. Verified against\r
// the standard 2x2 ({0,2;3,1}) and 4x4 matrices by this file's own tests.\r
fn bayer_threshold(cell: vec2<u32>, size: u32) -> f32 {\r
    var quadrant_constant: array<u32, 4> = array<u32, 4>(0u, 2u, 3u, 1u);\r
    let x0 = cell.x % size;\r
    let y0 = cell.y % size;\r
    var value: u32 = 0u;\r
    var level: u32 = 0u;\r
    loop {\r
        if (1u << level) >= size {\r
            break;\r
        }\r
        let bx = (x0 >> level) & 1u;\r
        let by = (y0 >> level) & 1u;\r
        value = value * 4u + quadrant_constant[by * 2u + bx];\r
        level = level + 1u;\r
    }\r
    return (f32(value) + 0.5) / f32(size * size);\r
}\r
`,Pn=`// SPDX-License-Identifier: MIT OR Apache-2.0\r
// thread_shape.wgsl — Generators / Patterns / Thread\r
//\r
// Rebuilt from real yarn geometry (THREAD_NODE_SPEC.md, the owner's textile\r
// reference book, and thread_reference.py — see thread_shape.rs's module\r
// doc comment for the rebuild history and ground-truth verification). Every\r
// ply is a round TUBE of constant radius \`r\` — NOT a 1D brightness profile\r
// — whose centerline follows a helix around its parent thread's axis. The\r
// visible surface at each pixel is a genuine top-surface-height occlusion\r
// test across every strand stacked at that pixel's thread row: the\r
// physically highest tube wins outright (a z-buffer, in effect), so a ply's\r
// own width never changes and one ply crossing in front of another looks\r
// like one solid tube physically occluding another, not two profiles\r
// blending or pinching.\r
//\r
// Coordinates: the tile is [0,1)^2. The thread runs along +X (horizontal).\r
// Image Y points DOWN. Z is height, pointing toward the viewer. All lengths\r
// are in tile units (resolution-independent).\r
//\r
// Inputs:  none.\r
// Outputs: height    — primary output; z_max / r0, clamped to [0,1]. Chain\r
//                       into Fabric Generator's Thread input, same as every\r
//                       earlier version of this node.\r
//          ply_id     — (winning strand's flat index + 1) / strand count.\r
//                       Lets an artist color each ply differently via\r
//                       Gradient Map. 0 in the background.\r
//          fiber      — the winning strand's own groove \`ridge\` value\r
//                       (THREAD_NODE_SPEC.md §4). Use as roughness/AO\r
//                       detail. 0 in the background or with Fiber Twist\r
//                       "None".\r
//          mask       — 1 wherever any strand is hit, else 0.\r
//\r
// \`threads\` rows stack in Y (an integer, so this tiles vertically the same\r
// way \`plies\`' turn count being an integer makes it tile horizontally).\r
// Each pixel's own row is \`floor(uv.y * threads)\` — evaluating only that\r
// row's own strands (rather than sweeping every row against every pixel,\r
// the way thread_reference.py's row loop does for simplicity) is exactly\r
// equivalent, since a pixel's local Y relative to a *different* row's\r
// center can never fall inside that row's own +-row_height/2 band — the\r
// rows tile the full image height with no overlap.\r
\r
struct ThreadShapeParams {\r
    resolution: u32,\r
    threads: u32,\r
    plies: u32,\r
    s_ply: i32,\r
    k_p: u32,\r
    fibers_per_ply: u32,\r
    has_cable: u32,\r
    cable_groups: u32,\r
    s_cable: i32,\r
    k_c: u32,\r
    seed: u32,\r
    fiber_sign: i32,\r
    r0: f32,\r
    a: f32,\r
    r: f32,\r
    fiber_turns: f32,\r
    fiber_depth: f32,\r
    big_a: f32,\r
    _pad0: u32,\r
    _pad1: u32,\r
}\r
\r
@group(0) @binding(0) var<uniform> params: ThreadShapeParams;\r
@group(0) @binding(1) var height_out: texture_storage_2d<rgba16float, write>;\r
@group(0) @binding(2) var ply_id_out: texture_storage_2d<rgba16float, write>;\r
@group(0) @binding(3) var fiber_out: texture_storage_2d<rgba16float, write>;\r
@group(0) @binding(4) var mask_out: texture_storage_2d<rgba16float, write>;\r
\r
const PI: f32 = 3.14159265358979;\r
const TWO_PI: f32 = 6.28318530717958;\r
\r
// Top-surface height of a tilted round tube of radius \`r\`, cut by the plane\r
// x=const (THREAD_NODE_SPEC.md §3.5). \`qy\` is this pixel's Y offset from\r
// the tube's own centerline at this x; \`(ty, tz)\` is the tube's own\r
// (unnormalized) direction — dcenter_y/dx, dcenter_z/dx. A tube around a\r
// line with direction d=(1,ty,tz) (normalized) is every point whose\r
// distance to that line is r; in the x=const plane that's a quadratic in\r
// qz (an ellipse, wider than 2r when the tube tilts — a tilted cylinder's\r
// cross-section is an ellipse, not a circle). Returns (qz, hit) — hit is\r
// 0.0 where this pixel misses the tube entirely (negative discriminant).\r
fn tube_top(qy: f32, ty: f32, tz: f32, r: f32) -> vec2<f32> {\r
    let n = sqrt(1.0 + ty * ty + tz * tz);\r
    let dy = ty / n;\r
    let dz = tz / n;\r
    let a_coef = 1.0 - dz * dz; // always > 0: dy^2+dz^2 < 1 for a unit vector (1,dy,dz)\r
    let b_coef = -2.0 * dy * dz * qy;\r
    let c_coef = (1.0 - dy * dy) * qy * qy - r * r;\r
    let disc = b_coef * b_coef - 4.0 * a_coef * c_coef;\r
    if disc < 0.0 {\r
        return vec2<f32>(0.0, 0.0);\r
    }\r
    let qz = (-b_coef + sqrt(disc)) / (2.0 * a_coef);\r
    return vec2<f32>(qz, 1.0);\r
}\r
\r
struct StrandCentre {\r
    cy: f32,\r
    cz: f32,\r
    ty: f32,\r
    tz: f32,\r
}\r
\r
// Strand \`k\`'s (0..total_strands) centerline position and direction at\r
// along-thread position \`x\`. Flat-indexes (group, ply) when cabled:\r
// g = k / plies, j = k % plies (THREAD_NODE_SPEC.md §3.4) — group and ply\r
// motion add together (a helix of helices), each with its own analytic\r
// derivative computed directly rather than the reference script's finite\r
// difference (exact, and avoids an extra eval per strand).\r
fn strand_centre(k: u32, x: f32, phase0: f32) -> StrandCentre {\r
    let n = f32(params.plies);\r
    let theta_rate = f32(params.s_ply) * TWO_PI * f32(params.k_p);\r
\r
    if params.has_cable != 0u {\r
        let g = k / params.plies;\r
        let j = k % params.plies;\r
        let g_count = f32(params.cable_groups);\r
\r
        let theta_g_rate = f32(params.s_cable) * TWO_PI * f32(params.k_c);\r
        let theta_g = theta_g_rate * x + TWO_PI * f32(g) / g_count + phase0;\r
        let gy = params.big_a * cos(theta_g);\r
        let gz = params.big_a * sin(theta_g);\r
        let dgy = -params.big_a * sin(theta_g) * theta_g_rate;\r
        let dgz = params.big_a * cos(theta_g) * theta_g_rate;\r
\r
        let theta = theta_rate * x + TWO_PI * f32(j) / n + phase0 * 0.37;\r
        let py = params.a * cos(theta);\r
        let pz = params.a * sin(theta);\r
        let dpy = -params.a * sin(theta) * theta_rate;\r
        let dpz = params.a * cos(theta) * theta_rate;\r
\r
        return StrandCentre(gy + py, gz + pz, dgy + dpy, dgz + dpz);\r
    }\r
\r
    let theta = theta_rate * x + TWO_PI * f32(k) / n + phase0;\r
    let cy = params.a * cos(theta);\r
    let cz = params.a * sin(theta);\r
    let dcy = -params.a * sin(theta) * theta_rate;\r
    let dcz = params.a * cos(theta) * theta_rate;\r
    return StrandCentre(cy, cz, dcy, dcz);\r
}\r
\r
@compute @workgroup_size(8, 8)\r
fn main(@builtin(global_invocation_id) id: vec3<u32>) {\r
    if (id.x >= params.resolution || id.y >= params.resolution) {\r
        return;\r
    }\r
    let uv = (vec2<f32>(id.xy) + 0.5) / f32(params.resolution);\r
    let x = uv.x;\r
\r
    let threads_f = f32(params.threads);\r
    let row = u32(floor(uv.y * threads_f));\r
    let row_h = 1.0 / threads_f;\r
    let row_centre = (f32(row) + 0.5) * row_h;\r
    let y_local = uv.y - row_centre;\r
\r
    // Per-row random twist-phase offset, purely so stacked rows don't all\r
    // start their twist at the same point (thread_shape.rs's module doc\r
    // comment explains why this uses the project's existing \`hash2\` rather\r
    // than trying to match thread_reference.py's numpy RNG bit-for-bit).\r
    let phase0 = hash2(vec2<i32>(i32(row), 0), params.seed) * TWO_PI;\r
\r
    let total_strands = select(params.plies, params.cable_groups * params.plies, params.has_cable != 0u);\r
\r
    var best_z = -1.0e9;\r
    var best_k = 0u;\r
    var best_ridge = 0.0;\r
    var hit = false;\r
\r
    for (var k = 0u; k < total_strands; k = k + 1u) {\r
        let sc = strand_centre(k, x, phase0);\r
        let qy = y_local - sc.cy;\r
        let tt = tube_top(qy, sc.ty, sc.tz, params.r);\r
        if tt.y < 0.5 {\r
            continue;\r
        }\r
        let qz = tt.x;\r
        var z = sc.cz + qz;\r
\r
        // Fiber grooves: the angle around the strand's own center in a\r
        // WORLD-aligned frame (THREAD_NODE_SPEC.md §4 — deliberately not a\r
        // frame that rotates with the strand's own twist, since that twist\r
        // is already folded in by measuring phi in world space).\r
        var ridge = 1.0;\r
        if params.fiber_sign != 0 {\r
            let phi = atan2(qz, qy);\r
            let psi = f32(params.fibers_per_ply) * (phi - f32(params.fiber_sign) * TWO_PI * params.fiber_turns * x);\r
            let f = fract(psi / TWO_PI);\r
            ridge = sqrt(clamp(1.0 - (2.0 * f - 1.0) * (2.0 * f - 1.0), 0.0, 1.0));\r
            z = z - (1.0 - ridge) * params.fiber_depth * params.r;\r
        }\r
\r
        if z > best_z {\r
            best_z = z;\r
            best_k = k;\r
            best_ridge = ridge;\r
            hit = true;\r
        }\r
    }\r
\r
    var height = 0.0;\r
    var ply_id_val = 0.0;\r
    var fiber_val = 0.0;\r
    var mask_val = 0.0;\r
    if hit {\r
        height = clamp(best_z / params.r0, 0.0, 1.0);\r
        ply_id_val = (f32(best_k) + 1.0) / f32(total_strands);\r
        fiber_val = best_ridge;\r
        mask_val = 1.0;\r
    }\r
\r
    textureStore(height_out, vec2<i32>(id.xy), vec4<f32>(height, height, height, 1.0));\r
    textureStore(ply_id_out, vec2<i32>(id.xy), vec4<f32>(ply_id_val, ply_id_val, ply_id_val, 1.0));\r
    textureStore(fiber_out, vec2<i32>(id.xy), vec4<f32>(fiber_val, fiber_val, fiber_val, 1.0));\r
    textureStore(mask_out, vec2<i32>(id.xy), vec4<f32>(mask_val, mask_val, mask_val, 1.0));\r
}\r
`,On=`// SPDX-License-Identifier: MIT OR Apache-2.0\r
// fabric_generator.wgsl — Generators / Patterns / Fabric Generator\r
//\r
// Inputs:  \`fiber_tex\` — a single fiber's own pattern (see\r
//          \`thread_shape.wgsl\`/the Thread node): Y is cross-section, X is\r
//          position along the fiber's length (constant along X for an\r
//          untwisted single-ply fiber; it only actually varies along X once\r
//          Thread has 2+ twisted plies) — sampled as the thread shape for\r
//          Plain Weave, Twill, and Rib Knit's straight thread segments, with\r
//          each grid cell's own local coordinate standing in for "how far\r
//          along this cell's stretch of the thread" (see \`fiber_height\`'s\r
//          own doc comment for why that's seamless cell-to-cell with no\r
//          extra bookkeeping). If nothing's wired into Thread in the graph,\r
//          \`mc_nodes::fabric_generator::dispatch\` renders one internally\r
//          from \`thread_width\`/\`thread_roundness\` below, so this is never\r
//          actually unbound. Stockinette's loops aren't straight thread\r
//          segments with a cross-section — it keeps its own built-in "V"\r
//          stitch shape regardless of what's wired into Fiber.\r
//          \`ply_id_tex\` — Thread's own Ply ID output (see\r
//          \`thread_shape.wgsl\`), sampled at the exact same coordinates as\r
//          whichever \`fiber_tex\` sample actually won at each pixel, so a\r
//          downstream Gradient Map can color each ply consistently with the\r
//          woven structure. If nothing's wired into the new "Thread Ply ID"\r
//          input, \`dispatch\` binds a flat "single ply" fallback.\r
// Output:  \`output\` — a height-like value tracing a woven or knit fabric's\r
//          thread structure, 0 in the valleys between threads up to 1 on a\r
//          thread's own ridge. Chain into Height to Normal the same way\r
//          Pattern Generator's output is meant to be used.\r
//          \`ply_id_out\` — the winning sample's own Ply ID, carried straight\r
//          through unmodified. Always 0 for Stockinette, which never\r
//          samples a fiber cross-section at all (its own built-in "V"\r
//          stitch shape has no ply data to report).\r
// Params:\r
//   weave_type         — 0 Plain Weave, 1 Twill, 2 Herringbone, 3 Rib Knit,\r
//                         4 Stockinette (Jersey Knit)\r
//   rows, columns       — thread/stitch density\r
//   thread_width        — Stockinette's own loop width, 0..1; also what\r
//                         \`dispatch\` renders the fallback Fiber at when\r
//                         nothing's connected to it\r
//   thread_roundness    — only affects the fallback Fiber \`dispatch\` renders\r
//                         when nothing's connected (has no effect on\r
//                         Stockinette, which doesn't use a thread\r
//                         cross-section at all)\r
//   thread_group_size   — Plain Weave only: threads per group acting as one\r
//                         woven unit (1 = plain weave, 2+ = basket weave)\r
//   twill_count         — Twill and Herringbone: the diagonal stripe's\r
//                         repeat period; Herringbone also reuses it as the\r
//                         width (in columns) of each band before the\r
//                         diagonal's direction reverses\r
//   rib_width           — Rib Knit only: columns per rib stripe\r
//   size_jitter,\r
//   luminance_jitter,\r
//   seed                — per-thread/stitch randomness, same convention as\r
//                         Pattern Generator\r
//\r
// Seamless tiling needs rows/columns to divide evenly by whatever period\r
// each weave type's own over/under or stagger pattern repeats on — same\r
// constraint, and same reason, as Pattern Generator's "rows must be even"\r
// note (see \`mc_nodes::tile_generator\`): Plain Weave/Basket Weave need rows\r
// AND columns even; Twill needs both a multiple of \`twill_count\`;\r
// Herringbone needs rows a multiple of \`twill_count\` (same as Twill) AND\r
// columns a multiple of \`twill_count * 2\` (an even number of reversed\r
// bands, so the band parity lines up again across the wrap); Rib Knit needs\r
// columns a multiple of \`rib_width * 2\`; Stockinette needs rows even (it\r
// reuses Pattern Generator's own running-bond stagger). The defaults below\r
// satisfy every one of these at once (24 is a multiple of both 4 and 8).\r
\r
struct FabricGeneratorParams {\r
    resolution: u32,\r
    rows: u32,\r
    columns: u32,\r
    seed: u32,\r
    weave_type: u32,\r
    thread_width: f32,\r
    thread_roundness: f32,\r
    thread_group_size: u32,\r
    twill_count: u32,\r
    rib_width: u32,\r
    size_jitter: f32,\r
    luminance_jitter: f32,\r
}\r
\r
@group(0) @binding(0) var<uniform> params: FabricGeneratorParams;\r
@group(0) @binding(1) var fiber_tex: texture_2d<f32>;\r
@group(0) @binding(2) var output: texture_storage_2d<rgba16float, write>;\r
@group(0) @binding(3) var ply_id_tex: texture_2d<f32>;\r
@group(0) @binding(4) var ply_id_out: texture_storage_2d<rgba16float, write>;\r
\r
const WEAVE_PLAIN: u32 = 0u;\r
const WEAVE_TWILL: u32 = 1u;\r
const WEAVE_HERRINGBONE: u32 = 2u;\r
const WEAVE_RIB_KNIT: u32 = 3u;\r
const WEAVE_STOCKINETTE: u32 = 4u;\r
\r
fn wrap_i(v: i32, n: i32) -> i32 {\r
    return ((v % n) + n) % n;\r
}\r
\r
// Reads \`fiber_tex\` at cross-section distance \`t\` (-0.5..0.5, \`width_scale\`\r
// stretching/shrinking which part of the fiber's own profile that maps to —\r
// the per-crossing jitter's stand-in for narrowing/widening an actual\r
// thread) and \`along_frac\` (0..1, this cell's fractional position along the\r
// thread's own length — see \`fiber_tex\`'s own doc comment on why each\r
// cell's independent \`fract()\` already lines up seamlessly cell-to-cell\r
// without any extra global coordinate).\r
fn fiber_height(t: f32, along_frac: f32, width_scale: f32) -> f32 {\r
    let size = i32(params.resolution);\r
    let sample_t = clamp(t / max(width_scale, 0.0001), -0.5, 0.5);\r
    let y = clamp(i32((sample_t + 0.5) * f32(size)), 0, size - 1);\r
    let x = clamp(i32(fract(along_frac) * f32(size)), 0, size - 1);\r
    return textureLoad(fiber_tex, vec2<i32>(x, y), 0).r;\r
}\r
\r
// Same coordinate mapping as \`fiber_height\`, sampling \`ply_id_tex\` instead\r
// — call it with the exact same \`(t, along_frac, width_scale)\` as whichever\r
// \`fiber_height\` call it should carry the ply data for.\r
fn fiber_ply_id(t: f32, along_frac: f32, width_scale: f32) -> f32 {\r
    let size = i32(params.resolution);\r
    let sample_t = clamp(t / max(width_scale, 0.0001), -0.5, 0.5);\r
    let y = clamp(i32((sample_t + 0.5) * f32(size)), 0, size - 1);\r
    let x = clamp(i32(fract(along_frac) * f32(size)), 0, size - 1);\r
    return textureLoad(ply_id_tex, vec2<i32>(x, y), 0).r;\r
}\r
\r
@compute @workgroup_size(8, 8)\r
fn main(@builtin(global_invocation_id) id: vec3<u32>) {\r
    if (id.x >= params.resolution || id.y >= params.resolution) {\r
        return;\r
    }\r
    let uv = (vec2<f32>(id.xy) + 0.5) / f32(params.resolution);\r
    let columns = max(params.columns, 1u);\r
    let rows = max(params.rows, 1u);\r
\r
    let col = i32(floor(uv.x * f32(columns)));\r
    let row = i32(floor(uv.y * f32(rows)));\r
    let xp = fract(uv.x * f32(columns)) - 0.5;\r
    let yp = fract(uv.y * f32(rows)) - 0.5;\r
\r
    // Per-crossing jitter: a touch of per-thread width/brightness variation\r
    // so the weave doesn't read as a mechanically perfect grid.\r
    let cell = vec2<i32>(col, row);\r
    let h1 = hash2(cell, params.seed);\r
    let h2 = hash2(cell, params.seed + 101u);\r
    let width_scale = 1.0 - params.size_jitter * h1;\r
    let luminance = 1.0 - params.luminance_jitter * h2;\r
\r
    var value = 0.0;\r
    var ply = 0.0;\r
    if params.weave_type == WEAVE_RIB_KNIT {\r
        let rib_width = max(i32(params.rib_width), 1);\r
        let raised = wrap_i(col, rib_width * 2) < rib_width;\r
        var h = fiber_height(xp, yp + 0.5, width_scale);\r
        // A gentle per-row undulation hints at a knit column's stacked\r
        // loops without simulating each individual one.\r
        h = h * (0.9 + 0.1 * cos(yp * 6.28318530718));\r
        value = select(h * 0.45, h, raised);\r
        ply = fiber_ply_id(xp, yp + 0.5, width_scale);\r
    } else if params.weave_type == WEAVE_STOCKINETTE {\r
        // Reuses Pattern Generator's own running-bond stagger (alternate\r
        // rows offset by half a column) so loops interlock the way real\r
        // stockinette stitches do, instead of lining up in a plain grid.\r
        var x = uv.x * f32(columns);\r
        if wrap_i(row, 2) != 0 {\r
            x = x + 0.5;\r
        }\r
        let loop_col = i32(floor(x));\r
        let lx = fract(x) - 0.5;\r
        let ly = yp;\r
        let loop_cell = vec2<i32>(wrap_i(loop_col, i32(columns)), row);\r
        let lh1 = hash2(loop_cell, params.seed);\r
        let lh2 = hash2(loop_cell, params.seed + 101u);\r
        let loop_width_scale = 1.0 - params.size_jitter * lh1;\r
        // A squashed rhombus — the classic simplified "V" stitch silhouette\r
        // stockinette knitting is known for. Not a thread cross-section, so\r
        // \`fiber_tex\` plays no part here.\r
        let d = abs(lx) * 2.2 + abs(ly) * 1.3;\r
        let edge = clamp(params.thread_width, 0.05, 1.0) * loop_width_scale;\r
        value = clamp(1.0 - d / edge, 0.0, 1.0) * (1.0 - params.luminance_jitter * lh2);\r
        // Stockinette never samples a fiber cross-section — no ply data.\r
        textureStore(output, vec2<i32>(id.xy), vec4<f32>(value, value, value, 1.0));\r
        textureStore(ply_id_out, vec2<i32>(id.xy), vec4<f32>(0.0, 0.0, 0.0, 1.0));\r
        return;\r
    } else {\r
        // Plain Weave, Twill, and Herringbone all cross a vertical and a\r
        // horizontal thread at every cell; they only differ in which thread\r
        // is "on top" at a given crossing.\r
        let v_h = fiber_height(xp, yp + 0.5, width_scale);\r
        let h_h = fiber_height(yp, xp + 0.5, width_scale);\r
        let v_ply = fiber_ply_id(xp, yp + 0.5, width_scale);\r
        let h_ply = fiber_ply_id(yp, xp + 0.5, width_scale);\r
\r
        var vertical_on_top: bool;\r
        if params.weave_type == WEAVE_TWILL || params.weave_type == WEAVE_HERRINGBONE {\r
            let n = max(i32(params.twill_count), 2);\r
            var diagonal = col - row;\r
            if params.weave_type == WEAVE_HERRINGBONE {\r
                // Reverse the diagonal's own direction every \`n\` columns —\r
                // the steady Twill stripe zigzags into the classic\r
                // herringbone chevron instead of running one direction\r
                // forever.\r
                if wrap_i(col / n, 2) != 0 {\r
                    diagonal = -diagonal;\r
                }\r
            }\r
            vertical_on_top = wrap_i(diagonal, n) < n / 2;\r
        } else {\r
            let group = max(i32(params.thread_group_size), 1);\r
            vertical_on_top = wrap_i(col / group + row / group, 2) == 0;\r
        }\r
\r
        var top_h = h_h;\r
        var bottom_h = v_h;\r
        var top_ply = h_ply;\r
        var bottom_ply = v_ply;\r
        if vertical_on_top {\r
            top_h = v_h;\r
            bottom_h = h_h;\r
            top_ply = v_ply;\r
            bottom_ply = h_ply;\r
        }\r
        // The "under" thread is visibly recessed relative to the "over"\r
        // thread at each crossing — the ridge pattern that makes this read\r
        // as woven rather than a flat grid.\r
        value = max(top_h, bottom_h * 0.55);\r
        // Ply ID follows whichever sample actually won the max() above, not\r
        // just \`vertical_on_top\` — the "under" thread can still win if its\r
        // own recessed height is brighter than the "over" thread's.\r
        ply = select(bottom_ply, top_ply, top_h >= bottom_h * 0.55);\r
    }\r
\r
    value = clamp(value * luminance, 0.0, 1.0);\r
    textureStore(output, vec2<i32>(id.xy), vec4<f32>(value, value, value, 1.0));\r
    textureStore(ply_id_out, vec2<i32>(id.xy), vec4<f32>(ply, ply, ply, 1.0));\r
}\r
`,In=`// SPDX-License-Identifier: MIT OR Apache-2.0\r
// fractal_sum.wgsl — Generators / Noise / Fractal Sum\r
//\r
// Inputs:  none.\r
// Output:  \`output\` — fractional Brownian motion (fBm): several octaves of\r
//          a chosen base noise, summed with each octave's frequency scaled\r
//          by \`lacunarity\` and amplitude scaled by \`gain\`.\r
// Params:\r
//   base        — 0 Perlin, 1 Voronoi (F1)\r
//   scale       — base noise cells tiling across the texture\r
//   octaves     — how many layers are summed\r
//   lacunarity  — frequency multiplier per octave (rounded to the nearest\r
//                 integer period each step, so every octave stays exactly\r
//                 tileable)\r
//   gain        — amplitude multiplier per octave\r
//   seed        — changes the pattern without changing its character\r
\r
struct FractalSumParams {\r
    resolution: u32,\r
    base: u32,\r
    scale: u32,\r
    octaves: u32,\r
    lacunarity: f32,\r
    gain: f32,\r
    seed: u32,\r
    tiling_mode: u32,\r
}\r
\r
@group(0) @binding(0) var<uniform> params: FractalSumParams;\r
@group(0) @binding(1) var output: texture_storage_2d<rgba16float, write>;\r
\r
@compute @workgroup_size(8, 8)\r
fn main(@builtin(global_invocation_id) id: vec3<u32>) {\r
    if (id.x >= params.resolution || id.y >= params.resolution) {\r
        return;\r
    }\r
    let uv = (vec2<f32>(id.xy) + 0.5) / f32(params.resolution);\r
\r
    let wrap_x = wraps_x(params.tiling_mode);\r
    let wrap_y = wraps_y(params.tiling_mode);\r
\r
    var amplitude = 1.0;\r
    var max_amplitude = 0.0;\r
    var sum = 0.0;\r
    var period = max(1, i32(params.scale));\r
    for (var i = 0u; i < params.octaves; i = i + 1u) {\r
        var layer: f32;\r
        if params.base == 0u {\r
            layer = perlin_2d(uv, period, params.seed + i * 1013u, wrap_x, wrap_y);\r
        } else {\r
            let fs = voronoi_f1f2(uv, period, 1.0, params.seed + i * 1013u, wrap_x, wrap_y);\r
            layer = fs.x * 2.0 - 1.0;\r
        }\r
        sum = sum + layer * amplitude;\r
        max_amplitude = max_amplitude + amplitude;\r
        amplitude = amplitude * params.gain;\r
        period = max(1, i32(round(f32(period) * params.lacunarity)));\r
    }\r
\r
    let value = clamp(sum / max_amplitude * 0.5 + 0.5, 0.0, 1.0);\r
    textureStore(output, vec2<i32>(id.xy), vec4<f32>(value, value, value, 1.0));\r
}\r
`,Bn=`// SPDX-License-Identifier: MIT OR Apache-2.0\r
// height_to_normal.wgsl — Converters / Height to Normal\r
//\r
// Inputs:  \`input_tex\` — a height/gray map.\r
// Output:  \`output\` — a tangent-space normal map encoded as RGB (0.5 = flat).\r
// Params:\r
//   intensity — how strongly height differences tilt the normal\r
//   flip_y    — 0 OpenGL (Y+, for Blender), 1 DirectX (Y-, for Unreal)\r
\r
struct HeightToNormalParams {\r
    resolution: u32,\r
    intensity: f32,\r
    flip_y: u32,\r
    tiling_mode: u32,\r
}\r
\r
@group(0) @binding(0) var<uniform> params: HeightToNormalParams;\r
@group(0) @binding(1) var input_tex: texture_2d<f32>;\r
@group(0) @binding(2) var output: texture_storage_2d<rgba16float, write>;\r
\r
fn height_at(x: i32, y: i32, size: i32) -> f32 {\r
    return textureLoad(\r
        input_tex,\r
        vec2<i32>(\r
            tile_coord(x, size, wraps_x(params.tiling_mode)),\r
            tile_coord(y, size, wraps_y(params.tiling_mode)),\r
        ),\r
        0,\r
    ).r;\r
}\r
\r
@compute @workgroup_size(8, 8)\r
fn main(@builtin(global_invocation_id) id: vec3<u32>) {\r
    if (id.x >= params.resolution || id.y >= params.resolution) {\r
        return;\r
    }\r
    let size = i32(params.resolution);\r
    let x = i32(id.x);\r
    let y = i32(id.y);\r
\r
    // Sobel kernels for the height gradient.\r
    let h00 = height_at(x - 1, y - 1, size);\r
    let h10 = height_at(x, y - 1, size);\r
    let h20 = height_at(x + 1, y - 1, size);\r
    let h01 = height_at(x - 1, y, size);\r
    let h21 = height_at(x + 1, y, size);\r
    let h02 = height_at(x - 1, y + 1, size);\r
    let h12 = height_at(x, y + 1, size);\r
    let h22 = height_at(x + 1, y + 1, size);\r
\r
    let dx = (h20 + 2.0 * h21 + h22) - (h00 + 2.0 * h01 + h02);\r
    let dy = (h02 + 2.0 * h12 + h22) - (h00 + 2.0 * h10 + h20);\r
\r
    var ny = -dy * params.intensity;\r
    if params.flip_y == 1u {\r
        ny = -ny;\r
    }\r
    let normal = normalize(vec3<f32>(-dx * params.intensity, ny, 1.0));\r
    let color = normal * 0.5 + 0.5;\r
    textureStore(output, vec2<i32>(id.xy), vec4<f32>(color, 1.0));\r
}\r
`,Gn=`// SPDX-License-Identifier: MIT OR Apache-2.0\r
// gradient_map.wgsl — Filters / Adjustments / Gradient Map\r
//\r
// Inputs:  \`input_tex\` — a Gray texture (value read from .r).\r
// Output:  \`output\` — the input value looked up through a piecewise-linear\r
//          color gradient.\r
// Params:\r
//   stop_count — how many of the up to 8 stops are actually in use\r
//   positions  — each stop's position, packed 4-per-vec4 (positions[i/4][i%4])\r
//   colors     — each stop's RGBA color\r
// Stops must already be sorted by position ascending (done on the Rust\r
// side) — the lookup below assumes it.\r
\r
struct GradientMapParams {\r
    resolution: u32,\r
    stop_count: u32,\r
    _pad0: u32,\r
    _pad1: u32,\r
    positions: array<vec4<f32>, 2>,\r
    colors: array<vec4<f32>, 8>,\r
}\r
\r
@group(0) @binding(0) var<uniform> params: GradientMapParams;\r
@group(0) @binding(1) var input_tex: texture_2d<f32>;\r
@group(0) @binding(2) var output: texture_storage_2d<rgba16float, write>;\r
\r
fn stop_pos(i: u32) -> f32 {\r
    return params.positions[i / 4u][i % 4u];\r
}\r
\r
fn gradient_color(g: f32) -> vec4<f32> {\r
    let n = params.stop_count;\r
    if g <= stop_pos(0u) {\r
        return params.colors[0];\r
    }\r
    for (var i = 0u; i < n - 1u; i = i + 1u) {\r
        let p1 = stop_pos(i + 1u);\r
        if g <= p1 {\r
            let p0 = stop_pos(i);\r
            let t = clamp((g - p0) / max(p1 - p0, 0.0001), 0.0, 1.0);\r
            return mix(params.colors[i], params.colors[i + 1u], t);\r
        }\r
    }\r
    return params.colors[n - 1u];\r
}\r
\r
@compute @workgroup_size(8, 8)\r
fn main(@builtin(global_invocation_id) id: vec3<u32>) {\r
    if (id.x >= params.resolution || id.y >= params.resolution) {\r
        return;\r
    }\r
    let value = textureLoad(input_tex, vec2<i32>(id.xy), 0).r;\r
    textureStore(output, vec2<i32>(id.xy), gradient_color(value));\r
}\r
`,An=`// SPDX-License-Identifier: MIT OR Apache-2.0\r
// blend.wgsl — Filters / Blending & Masking / Blend\r
//\r
// Inputs:  \`base_tex\`, \`blend_tex\` — the two layers to combine.\r
//          \`mask_tex\` — defaults to solid white (fully visible) when nothing\r
//          is connected; see \`mc_nodes::blend::dispatch\`.\r
// Output:  \`output\` — base combined with blend per \`mode\`, mixed in by\r
//          mask * opacity.\r
// Params (via the \`params\` uniform):\r
//   mode    — 0 Copy, 1 Add, 2 Subtract, 3 Multiply, 4 Screen, 5 Overlay,\r
//             6 Max, 7 Min, 8 Difference\r
//   opacity — overall strength of the blend, in 0..1\r
\r
struct BlendParams {\r
    resolution: u32,\r
    mode: u32,\r
    opacity: f32,\r
    _pad0: f32,\r
}\r
\r
@group(0) @binding(0) var<uniform> params: BlendParams;\r
@group(0) @binding(1) var base_tex: texture_2d<f32>;\r
@group(0) @binding(2) var blend_tex: texture_2d<f32>;\r
@group(0) @binding(3) var mask_tex: texture_2d<f32>;\r
@group(0) @binding(4) var output: texture_storage_2d<rgba16float, write>;\r
\r
fn combine(base: vec3<f32>, blend: vec3<f32>) -> vec3<f32> {\r
    switch params.mode {\r
        case 0u: { return blend; }                                     // Copy\r
        case 1u: { return base + blend; }                               // Add\r
        case 2u: { return base - blend; }                               // Subtract\r
        case 3u: { return base * blend; }                               // Multiply\r
        case 4u: { return 1.0 - (1.0 - base) * (1.0 - blend); }         // Screen\r
        case 5u: {                                                      // Overlay\r
            return select(\r
                1.0 - 2.0 * (1.0 - base) * (1.0 - blend),\r
                2.0 * base * blend,\r
                base < vec3<f32>(0.5),\r
            );\r
        }\r
        case 6u: { return max(base, blend); }                           // Max\r
        case 7u: { return min(base, blend); }                           // Min\r
        default: { return abs(base - blend); }                          // Difference\r
    }\r
}\r
\r
@compute @workgroup_size(8, 8)\r
fn main(@builtin(global_invocation_id) id: vec3<u32>) {\r
    if (id.x >= params.resolution || id.y >= params.resolution) {\r
        return;\r
    }\r
\r
    let coords = vec2<i32>(id.xy);\r
    let base = textureLoad(base_tex, coords, 0);\r
    let blend = textureLoad(blend_tex, coords, 0);\r
    let mask = textureLoad(mask_tex, coords, 0).r;\r
\r
    let combined = clamp(combine(base.rgb, blend.rgb), vec3<f32>(0.0), vec3<f32>(1.0));\r
    let amount = clamp(mask * params.opacity, 0.0, 1.0);\r
    let result = mix(base.rgb, combined, amount);\r
\r
    textureStore(output, coords, vec4<f32>(result, base.a));\r
}\r
`,En=`// SPDX-License-Identifier: MIT OR Apache-2.0\r
// uniform_color.wgsl — Generators / Patterns / Uniform Color\r
//\r
// Inputs:  none.\r
// Output:  \`output\` — every pixel set to \`color\`.\r
// Params:  color (RGBA, 0..1 per channel).\r
\r
struct UniformColorParams {\r
    resolution: u32,\r
    _pad0: u32,\r
    _pad1: u32,\r
    _pad2: u32,\r
    color: vec4<f32>,\r
}\r
\r
@group(0) @binding(0) var<uniform> params: UniformColorParams;\r
@group(0) @binding(1) var output: texture_storage_2d<rgba16float, write>;\r
\r
@compute @workgroup_size(8, 8)\r
fn main(@builtin(global_invocation_id) id: vec3<u32>) {\r
    if (id.x >= params.resolution || id.y >= params.resolution) {\r
        return;\r
    }\r
    textureStore(output, vec2<i32>(id.xy), params.color);\r
}\r
`;const gt={thread_shape:Pn,fabric_generator:On,fractal_sum:In,height_to_normal:Bn,gradient_map:Gn,blend:An,uniform_color:En};let Te;const ke=new Map;async function Tn(){return Te??=(async()=>{const t=await navigator.gpu?.requestAdapter();if(!t)return;const e=await t.requestDevice();return e.lost.then(()=>{ke.clear(),Te=void 0}),e})().catch(()=>{}),Te}const bt=["height","ply_id","fiber","mask"],oe=(t,e)=>t.params[e]?.value;function Re(t,e,n,a=-25e3,o=25e3){const r=oe(t,e);return typeof r=="number"&&Number.isFinite(r)?Math.max(a,Math.min(o,r)):n}const wt=t=>({"Horizontal Only":1,"Vertical Only":2,Off:0})[String(oe(t,"tiling_mode"))]??3,xt=(t,e,n)=>Math.max(0,n.indexOf(String(oe(t,e))));function kt(t){const e=new ArrayBuffer(t),n=new DataView(e);return{bytes:e,uint:(r,i)=>n.setUint32(r,i,!0),float:(r,i)=>n.setFloat32(r,i,!0)}}function Mt(t,e){const{bytes:n,uint:a,float:o}=kt(80),r=(d,m,S,M)=>Re(e,d,m,S,M),i=Math.fround,g=Math.floor(r("threads",4,1,512)),l=Math.floor(r("plies",2,1,32)),v=i(i(.5*i(r("thickness",.8,0,1)))*i(1/g)),p=oe(e,"ply_direction")==="Z"?-1:1,f=Math.floor(r("cable_groups",0,0,16)),k=f>=2,w=(d,m)=>{if(m<=1)return[0,d];const S=i(Math.sin(i(i(Math.PI)/m))),M=i(d/i(1+i(1/S)));return[i(M/S),M]},s=(d,m)=>m<=1e-9?1:Math.max(1,Math.round(i(i(Math.tan(i(i(d)*i(Math.PI/180))))/i(i(2*i(Math.PI))*m)))),[_,b]=k?w(v,f):[0,v],[y,x]=w(b,l),C=s(r("twist_angle",30,0,89),k||l>1?y:v),P=oe(e,"fiber_mode")??"Balanced";let h=0,u=0;return P!=="None"&&x>0&&(h=y<=1e-9||P==="Crepe"?p:-p,u=y<=1e-9?C:Math.max(1,Math.round(i(i(i(P==="Crepe"?i(1.6*y):y)*C)/x)))),[t,g,l,p,C,r("fibers_per_ply",7,1,32),Number(k),f,k?-p:1,k?s(r("cable_angle",25,0,89),_):0,r("seed",1,0,4294967295),h].forEach((d,m)=>a(m*4,d)),[v,y,x,u,r("fiber_depth",.12,0,1),_].forEach((d,m)=>o(48+m*4,d)),n}function St(t,e){if(e.kind==="thread_shape")return Mt(t,e);const n={fabric_generator:48,fractal_sum:32,height_to_normal:16,gradient_map:176,blend:16,uniform_color:32},{bytes:a,uint:o,float:r}=kt(n[e.kind]),i=(g,l,v,p)=>Re(e,g,l,v,p);switch(o(0,t),e.kind){case"fabric_generator":o(4,i("rows",24,1,512)),o(8,i("columns",24,1,512)),o(12,i("seed",0,0,4294967295)),o(16,xt(e,"weave_type",["Plain Weave","Twill","Herringbone","Rib Knit","Stockinette"])),r(20,i("thread_width",.85,0,1)),o(28,i("thread_group_size",1,1,128)),o(32,i("twill_count",4,1,128)),o(36,i("rib_width",1,1,128)),r(40,i("size_jitter",.06,0,1)),r(44,i("luminance_jitter",.1,0,1));break;case"fractal_sum":o(4,+(oe(e,"base")==="Voronoi")),o(8,i("scale",4,1,512)),o(12,i("octaves",4,1,8)),r(16,i("lacunarity",2,1,4)),r(20,i("gain",.5,0,1)),o(24,i("seed",0,0,4294967295)),o(28,wt(e));break;case"height_to_normal":r(4,i("intensity",1,0,20)),o(8,+(oe(e,"format")==="DirectX")),o(12,wt(e));break;case"gradient_map":{const g=oe(e,"gradient")??pe.gradient_map.params.gradient.value,l=(Array.isArray(g)?g:[]).filter(v=>Number.isFinite(v?.position)&&Array.isArray(v.color)&&v.color.length===4).slice(0,8).sort((v,p)=>v.position-p.position);o(4,Math.max(1,l.length)),l.forEach(({position:v,color:p},f)=>{r(16+f*4,v),p.forEach((k,w)=>r(48+f*16+w*4,k))});break}case"blend":o(4,xt(e,"mode",["Copy","Add","Subtract","Multiply","Screen","Overlay","Max","Min","Difference"])),r(8,i("opacity",1,0,1));break;case"uniform_color":{const g=oe(e,"color")??pe.uniform_color.params.color.value;Array.isArray(g)&&g.slice(0,4).forEach((l,v)=>r(16+v*4,l));break}}return a}const Rn=t=>{const e=t&32768?-1:1,n=t>>10&31,a=t&1023;return e*(n===0?a*2**-24:(1+a/1024)*2**(n-15))};async function Dn(t,e,n){if(!Object.values(t.nodes).some(f=>f.kind==="thread_shape"||f.kind==="fabric_generator"))return;const a=await Tn();if(!a)return;const o=new Map,r=[],i=new Set,g=[],l=f=>{const k=a.createTexture({label:f,size:[e,e],format:"rgba16float",usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_SRC});return r.push(k),k};async function v(f,k,w,s){ke.has(f)||ke.set(f,a.createComputePipelineAsync({layout:"auto",compute:{module:a.createShaderModule({label:f,code:Cn+`
`+gt[f]}),entryPoint:"main"}}));const _=await ke.get(f),b=a.createBuffer({size:k.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});r.push(b),a.queue.writeBuffer(b,0,k);const y=a.createBindGroup({layout:_.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:b}},...w.map((C,P)=>({binding:P+1,resource:C.createView()}))]}),x=s.beginComputePass();x.setPipeline(_),x.setBindGroup(0,y),x.dispatchWorkgroups(Math.ceil(e/8),Math.ceil(e/8)),x.end()}a.pushErrorScope("validation");let p=!0;try{const f=a.createCommandEncoder(),k=l("white mask");await v("uniform_color",St(e,{kind:"uniform_color",position:[0,0],params:{color:{type:"Color",value:[1,1,1,1]}}}),[k],f);for(const y of st(t)){const x=t.nodes[y];if(!Object.hasOwn(gt,x.kind))continue;const C=t.connections.filter(m=>m.to_node===y);if(C.some(m=>!o.has(m.from_node+":"+m.from_port)))continue;const P=m=>{const S=C.find(M=>M.to_port===m);return S&&o.get(S.from_node+":"+S.from_port)};if(x.kind==="blend"&&(!P("base")||!P("blend"))||["height_to_normal","gradient_map"].includes(x.kind)&&!P("input"))continue;const h=x.kind==="thread_shape"?bt:x.kind==="fabric_generator"?["output","ply_id"]:["output"],u=h.map(m=>l(y+":"+m));let c=u;if(x.kind==="blend"&&(c=[P("base"),P("blend"),P("mask")??k,...u]),["height_to_normal","gradient_map"].includes(x.kind)&&(c=[P("input"),...u]),x.kind==="fabric_generator"){let m=P("fiber"),S=P("fiber_ply_id");if(!m){const M=bt.map(F=>l("default "+F));await v("thread_shape",Mt(e,{kind:"thread_shape",position:[0,0],params:{threads:{type:"Int",value:1},plies:{type:"Int",value:1},thickness:{type:"Float",value:Re(x,"thread_width",.85,0,1)},fiber_mode:{type:"Enum",value:"None"}}}),M,f),m=M[0],S??=M[1]}c=[m,u[0],S??k,u[1]]}const d=St(e,x);x.kind==="height_to_normal"&&t.settings.normal_format==="DirectX"&&new DataView(d).setUint32(8,1,!0),await v(x.kind,d,c,f),h.forEach((m,S)=>o.set(y+":"+m,u[S])),i.add(y)}const w=new Set(t.connections.filter(y=>!i.has(y.to_node)).map(y=>y.from_node+":"+y.from_port));n&&w.add(n.id+":"+n.port);const s=Math.ceil(e*8/256)*256;for(const y of w){const x=o.get(y);if(!x)continue;const C=a.createBuffer({size:s*e,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});r.push(C),f.copyTextureToBuffer({texture:x},{buffer:C,bytesPerRow:s,rowsPerImage:e},[e,e]),g.push({key:y,buffer:C})}a.queue.submit([f.finish()]),p=!1;const _=await a.popErrorScope();if(_)throw _;await Promise.all(g.map(({buffer:y})=>y.mapAsync(GPUMapMode.READ)));const b={};for(const{key:y,buffer:x}of g){const C=new Uint16Array(x.getMappedRange()),P=new Float32Array(e*e*4);for(let h=0;h<e;h++)for(let u=0;u<e*4;u++)P[h*e*4+u]=Rn(C[h*s/2+u]);b[y]=P,x.unmap()}return{processed:i,maps:b}}catch(f){p&&await a.popErrorScope().catch(()=>{}),console.warn("原版纺织着色器暂不可用。",f)}finally{r.forEach(f=>f.destroy())}}const De={base_color:"BaseColor",normal:"Normal",height:"Height",roughness:"Roughness",metallic:"Metallic",ambient_occlusion:"AO",emissive:"Emissive",alpha:"Alpha",orm:"ORM"};async function jn(t,e){const n=new OffscreenCanvas(e,e),a=n.getContext("2d");if(!a)throw new Error("此浏览器无法编码贴图。");return a.putImageData(new ImageData(t,e,e),0,0),n.convertToBlob({type:"image/png"})}async function je(t,e,n){return t instanceof Float32Array?n==="exr"?new Blob([Jt(t,e)],{type:"image/x-exr"}):new Blob([Kt(t,e)],{type:"image/png"}):jn(t,e)}async function Nn(t,e,n,a){const o={},r=a==="exr"?"exr":"png";for(const[i,g]of Object.entries(t)){if(n==="unreal"&&["ambient_occlusion","roughness","metallic"].includes(i))continue;const l=n==="painter"?`${De[i]}/${De[i]}.${r}`:`${De[i]}.${r}`;o[l]=new Uint8Array(await(await je(g,e,a)).arrayBuffer())}if(n==="unreal"&&!t.orm&&(t.ambient_occlusion||t.roughness||t.metallic)){const i=a==="png8"?new Uint8ClampedArray(e*e*4):new Float32Array(e*e*4),g=a==="png8"?255:1;for(let l=0;l<i.length;l+=4)i[l]=t.ambient_occlusion?.[l]??g,i[l+1]=t.roughness?.[l]??g*.5,i[l+2]=t.metallic?.[l]??0,i[l+3]=g;o[`ORM.${r}`]=new Uint8Array(await(await je(i,e,a)).arrayBuffer())}return new Blob([new Uint8Array(zt(o,{level:0}))],{type:"application/zip"})}self.onmessage=async t=>{const{id:e,graph:n,size:a,selected:o}=t.data;try{const r=await Fn(n,a),i=await Dn(n,a,o),g=Object.values(n.nodes).some(s=>s.kind==="image_trace"||s.kind==="path_simplify")?await vn():void 0,l=g?{...g}:{};if(!t.data.export){const s=Ee(n,a,o,!1,r,i,l),_=[...new Set(Object.values(s).map(y=>y.buffer))],b=i?.processed.size?"gpu":Object.values(n.nodes).some(y=>y.kind==="fabric_generator"||y.kind==="thread_shape")?"approximate":void 0;self.postMessage({id:e,maps:s,size:a,path:l.path,engine:b},{transfer:_});return}const{channel:v,preset:p,format:f}=t.data.export,k=f==="png8"?Ee(n,a,o,!1,r,i,l):Ee(n,a,o,!0,r,i,l);if(!Object.keys(k).length||v&&!k[v])throw new Error("请先将节点连到贴图输出。");const w=v?await je(k[v],a,f):await Nn(k,a,p,f);self.postMessage({id:e,file:w,extension:v?f==="exr"?"exr":"png":"zip"})}catch(r){self.postMessage({id:e,error:r instanceof Error?r.message:"材质渲染失败。"})}}})();
