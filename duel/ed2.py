p='game.js';s=open(p).read()
def R(a,b):
    global s
    assert s.count(a)>=1,a[:80];s=s.replace(a,b,1)
# 武器表
a=s.index("const W=[");b=s.index("const store=")
s=s[:a]+"""const W=[
 {n:'手槍',d:14,cd:230,mag:12,rl:1700,z:1.4,pad:.12,c:'#ffe9a8',w:2.5},
 {n:'步槍',d:10,cd:120,mag:30,rl:2200,z:2,pad:.12,auto:1,c:'#ffe9a8',w:2.5},
 {n:'霰彈',d:36,cd:800,mag:5,rl:2900,z:1.4,pad:.55,near:1,c:'#ffe9a8',w:5},
 {n:'狙擊',d:60,cd:1350,mag:4,rl:2700,z:3,pad:.08,c:'#fff',w:3}];
"""+s[b:]
R("for(const w of W){w.im=new Image();w.im.src='img/'+w.i+'.webp'}\n\n","")
R("$('view').hidden=s!=='hud';","$('view').hidden=$('gun').hidden=s!=='hud';")
# 聲音
a=s.index("let nb;function bang");b=s.index("const buzz=p")
s=s[:a]+"""/* 槍聲＝爆音＋低頻衝擊＋房間殘響，全部即時合成 */
let mix,nb;function rig(){if(mix)return;const c=ac,sh=c.createWaveShaper(),cv=new Float32Array(1024);for(let i=0;i<1024;i++)cv[i]=Math.tanh((i/512-1)*2.6);sh.curve=cv;const co=c.createDynamicsCompressor();co.threshold.value=-10;co.ratio.value=8;co.attack.value=.001;co.release.value=.12;
 const n=c.sampleRate*1.1|0,ir=c.createBuffer(2,n,c.sampleRate);for(let h=0;h<2;h++){const d=ir.getChannelData(h);let lp=0;for(let i=0;i<n;i++){const t=i/n;lp+=((Math.random()*2-1)-lp)*(.75-.6*t);d[i]=lp*Math.pow(1-t,5)*(i<c.sampleRate*.012?0:1)}for(const[ms,g]of[[13,.7],[21,.55],[34,.4],[52,.28]])d[(ms+h*3)*c.sampleRate/1000|0]+=g}
 const cn=c.createConvolver();cn.buffer=ir;const wet=c.createGain();wet.gain.value=.55;mix=c.createGain();mix.connect(sh);sh.connect(co);sh.connect(cn);cn.connect(wet);wet.connect(co);co.connect(c.destination);
 nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
function hiss(t,L,f0,f1,v,type='lowpass',Q=.7){const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=nb;f.type=type;f.Q.value=Q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+L);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.0008);g.gain.exponentialRampToValueAtTime(.0008,t+L);n.connect(f);f.connect(g);g.connect(mix);n.start(t,Math.random());n.stop(t+L+.02)}
function thump(t,L,f0,f1,v){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+L*.7);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+L);o.connect(g);g.connect(mix);o.start(t);o.stop(t+L)}
function bang(i){if(!ac)return;rig();const t=ac.currentTime+.001,j=.94+Math.random()*.12,[L,f,v,b,bl]=[[.17,7500,.85,165,.13],[.12,8800,.7,140,.10],[.36,4200,1.15,105,.26],[.44,6800,1.2,95,.30]][i];
 hiss(t,.012,9000,5000,v*.9,'highpass');hiss(t,L,f*j,320,v);hiss(t,L*.55,1500*j,500,v*.7,'bandpass',.9);thump(t,bl,b*j,38,v*1.1);if(i<2){hiss(t+.045,.02,4200,3000,.10,'bandpass',5)}}
function tick(t,f,v=.3,L=.03){hiss(t,L,f,f*.6,v,'bandpass',6);hiss(t,.006,8000,5000,v*.6,'highpass')}
function mech(k){if(!ac)return;rig();const t=ac.currentTime;if(k==='out'){tick(t,2600,.35);hiss(t+.03,.13,1800,900,.10,'bandpass',2)}else if(k==='in'){hiss(t-0,.07,1200,1900,.10,'bandpass',2);tick(t+.06,1700,.55,.045);thump(t+.06,.05,190,90,.25)}else if(k==='rack'){tick(t,3100,.4);tick(t+.09,2000,.55,.05)}else if(k==='pump'){hiss(t,.06,1500,1000,.16,'bandpass',2);tick(t+.03,1500,.5,.05);tick(t+.17,2100,.6,.05)}else if(k==='shell')tick(t,1900,.4,.04);else if(k==='dry')tick(t,3400,.35,.02)}
"""+s[b:]
R("ac.resume()}catch{}","ac.resume();if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}")
R("bang(wi)","bang(wi);Arms.fire(t,ammo[wi]<=0)")
R("if(ammo[wi]<=0)return reload();\n ammo[wi]--;nextShot=t+w.cd;","if(ammo[wi]<=0)return reload();\n ammo[wi]--;nextShot=t+w.cd;")
R("if(relEnd){if(t<relEnd)return}","if(relEnd){if(t<relEnd){if(t-dryAt>350){dryAt=t;mech('dry')}return}}")
R("relEnd=now()+w.rl;beep(200,400,.15,'triangle');","const d0=nextShot>now()?Math.min(420,nextShot-now()):0;relEnd=now()+w.rl+d0;clearTimeout(relT);relT=setTimeout(()=>{if(relEnd)Arms.reload(now(),w.rl,mech)},d0);")
R("let swapT=0,","let swapT=0,dryAt=0,relT=0,")
R("swapT=now();nextShot=now()+250;if","swapT=now();clearTimeout(relT);Arms.set(wi,swapT);mech('rack');nextShot=now()+340;if")
R("ammo[wi]=W[wi].mag;beep(500,800,.08);ammoUi()","ammo[wi]=W[wi].mag;ammoUi()")
R("function setZoom(z){zoom=z;","function setZoom(z){zoom=z;if(window.Arms)Arms.ads(z>1);")
R("z>1?'關閉鏡':'瞄準鏡'","z>1?'收鏡':'瞄準'")
R("wi=0;ammo=W.map","wi=0;Arms.set(0,now());ammo=W.map")
# 復活時換彈狀態歸零
R("ammo=W.map(w=>w.mag);relEnd=0;ammoUi();pub()","ammo=W.map(w=>w.mag);relEnd=0;clearTimeout(relT);Arms.set(wi,t);ammoUi();pub()")
# 載入
R("load('下載瞄準系統',.02);if(!window.tf)await script('libs/tf.min.js');","load('下載瞄準系統',.02);if(!window.tf)await script('libs/tf.min.js');if(!window.THREE)await script('libs/three.min.js');if(!Arms.ready)await Arms.load($('gun'),p=>load('準備武器',.05+p*.2));Arms.on=mech;")
R("load('下載瞄準系統',Math.min(.9,got/total*.9))","load('下載瞄準系統',.25+Math.min(.65,got/total*.65))")
R("entering=true;fail('');audio();","entering=true;fail('');audio();const mp=Motion.ask();")
R("try{await camera()}","await mp;try{await camera()}")
# 偵測前先把側傾的畫面轉正，歪著手機也認得出人
R("gx.drawImage(cam,x0,y0,side,side,0,0,N,N);const img=gx.getImageData(0,0,N,N),d=await infer(img),out=[];","""const th=Motion.lean,ct=Math.cos(th),sn=Math.sin(th),q=N/side;gx.setTransform(1,0,0,1,0,0);gx.fillStyle='#777';gx.fillRect(0,0,N,N);gx.translate(N/2,N/2);gx.rotate(th);gx.drawImage(cam,-v.vw/2*q,-v.vh/2*q,v.vw*q,v.vh*q);
  const img=gx.getImageData(0,0,N,N);{let r=0,g=0,b=0,n=0;for(let i=0;i<img.data.length;i+=788){r+=img.data[i];g+=img.data[i+1];b+=img.data[i+2];n+=255}Arms.light([r/n,g/n,b/n])}
  const d=await infer(img),out=[];""")
R("side=Math.min(Math.min(v.w,v.h)*1.25,v.vw,v.vh),x0=(v.vw-side)/2,y0=(v.vh-side)/2,z=zoom;","side=Math.min(Math.min(v.w,v.h)*1.25,v.vw,v.vh),z=zoom;")
R("poses.to=(x,y)=>[(x/N*side+x0-v.vw/2)*v.s+innerWidth/2,(y/N*side+y0-v.vh/2)*v.s+innerHeight/2];","poses.to=(x,y)=>{const a=(x-N/2)/q*v.s,b=(y-N/2)/q*v.s;return[a*ct+b*sn+innerWidth/2,-a*sn+b*ct+innerHeight/2]};")
R("poses.c=[(v.vw/2-x0)/side*N,(v.vh/2-y0)/side*N];","poses.c=[N/2,N/2];")
# 畫面：3D 槍
a=s.index("  const w=W[wi],Wd=innerWidth");b=s.index("  if(sn){const r=")
s=s[:a]+"""  const w=W[wi],Wd=innerWidth,Hd=innerHeight,sn=zoom>1&&wi===3&&!relEnd,mz=Arms.draw(t,(t-drawT)/1000,Motion,sn||!me.al);drawT=t;
  if(!sn&&mz&&me.al)for(const f of fxs)if(f.k==='beam'){const a=(t-f.t)/80;if(a<1){const p=.12+a*.6;c.globalAlpha=(1-a)*.85;c.lineCap='round';c.lineWidth=f.w.w;c.strokeStyle=f.w.c;for(const o of f.w.near?[-26,-9,9,26]:[0]){c.beginPath();c.moveTo(mz.x+(X+o-mz.x)*p,mz.y+(Y+o*.4-mz.y)*p);c.lineTo(X+o,Y+o*.4);c.stroke()}c.lineCap='butt';c.globalAlpha=1}}
"""+s[b:]
R("let dpr=1;","let dpr=1,drawT=0;")
s=s.replace("zoom>1&&wi===2&&screen==='hud'","zoom>1&&wi===3&&screen==='hud'&&!relEnd").replace("[13,30,9][wi]","[14,13,30,9][wi]")
R("{size();poses=[];holding=false}","{size();Arms.resize();poses=[];holding=false}")
R("{size();poses=[]},350","{size();Arms.resize();poses=[]},350")
R("if(screen==='scan')scanTick();","Motion.flow(cam,t);if(screen==='scan')scanTick();")
# 受傷泛紅
R("$('hurt').style.opacity=1;setTimeout(()=>$('hurt').style.opacity=0,120);","$('hurt').style.opacity=1;clearTimeout(hurtT);hurtT=setTimeout(()=>$('hurt').style.opacity=me.hp<=30?.45:0,380);")
R("let kills={};","let kills={},hurtT=0;")
R("b.hidden=!html}","b.hidden=!html}\n if(me.hp>30&&t-lastHurt>500)$('hurt').style.opacity=0;")
R("'wss://broker.hivemq.com:8884/mqtt'","'wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'")
open(p,'w').write(s)
p='index.html';s=open(p).read()
R('<canvas id="fx" hidden></canvas>','<canvas id="gun" hidden></canvas><canvas id="fx" hidden></canvas>')
R("#fx,#view{","#fx,#view,#gun{");R("#fx{pointer-events:none;z-index:4}","#fx{pointer-events:none;z-index:4}#gun{pointer-events:none;z-index:3}")
R("#hurt{position:absolute;inset:0;box-shadow:inset 0 0 0 18px var(--or);opacity:0;transition:opacity .35s}","#hurt{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,rgba(150,0,0,0) 38%,rgba(150,0,8,.55) 72%,rgba(110,0,6,.88));opacity:0;transition:opacity .3s}")
R("瞄準鏡</button>","瞄準</button>")
R('<script src="game.js">','<script src="motion.js"></script><script src="arms.js"></script><script src="game.js">')
R('<p class="small">相機畫面','<p class="small">沒聽到槍聲？請關掉手機的靜音模式。相機畫面')
open(p,'w').write(s)
