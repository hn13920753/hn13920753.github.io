{
const $=i=>document.getElementById(i),now=()=>performance.now();
const IN_CLAUDE=!!window.claude;
const HP=100,OUT=5000,SAFE=3000,CD=5000,SIG=16;
const W=[
 {n:'手槍',d:14,cd:230,mag:12,rl:1700,z:1.4,pad:.12,c:'#ffe9a8',w:2.5},
 {n:'步槍',d:10,cd:120,mag:30,rl:2200,z:2,pad:.12,auto:1,c:'#ffe9a8',w:2.5},
 {n:'霰彈',d:36,cd:800,mag:5,rl:2900,z:1.4,pad:.55,near:1,c:'#ffe9a8',w:5},
 {n:'狙擊',d:60,cd:1350,mag:4,rl:2700,z:3,pad:.08,c:'#fff',w:3}];
const store={get(k){try{return localStorage.getItem('ld-'+k)||''}catch{return''}},set(k,v){try{localStorage.setItem('ld-'+k,v)}catch{}}};
const rnd=(n,a='ABCDEFGHJKMNPQRTUVWXY346789')=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>a[x%a.length]).join('');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

/* ---------- 畫面 ---------- */
let screen='home',toastT;
function show(s){screen=s;for(const i of['home','lobby','over','scan','hud'])$(i).hidden=i!==s;
 $('view').hidden=$('gun').hidden=s!=='hud';$('fx').hidden=s!=='hud'&&s!=='scan';$('cam').hidden=s!=='hud'&&s!=='scan';if(s!=='hud')setZoom(1)}
function toast(t,ms=3200){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,ms)}
function fail(t){$('err').textContent=t;$('err').hidden=!t}
function load(t,p){$('load').hidden=t==null;if(t!=null){$('lt').textContent=t;$('lb').style.width=(p*100|0)+'%'}}

/* ---------- 音效 ---------- */
let ac;
function audio(){try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume();if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}}
function beep(f,g,d,type='square',v=.12){if(!ac)return;const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(g,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start();o.stop(t+d)}
/* 槍聲＝爆音＋低頻衝擊＋房間殘響，全部即時合成 */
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
const buzz=p=>{try{navigator.vibrate?.(p)}catch{}};

/* ---------- 相機 ---------- */
const cam=$('cam');let stream;
async function camera(){
 if(stream?.active&&stream.getVideoTracks()[0]?.readyState==='live')return;
 if(!navigator.mediaDevices?.getUserMedia)throw{name:'NoApi'};
 stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
 cam.srcObject=stream;await cam.play();
}
function stopCam(){stream?.getTracks().forEach(t=>t.stop());stream=null;cam.srcObject=null}
const camErr=e=>e?.name==='NotFoundError'?'找不到相機。請改用有後鏡頭的手機。':e?.name==='NotReadableError'?'相機正被其他 App 使用，請關掉後再試。':
 IN_CLAUDE?'這裡不能使用相機。請用 Safari 或 Chrome 打開這個頁面，不要在 Claude App 內玩，並允許相機權限。':'沒有相機權限。請用 Safari 或 Chrome 打開網址，並在網站設定允許相機。LINE、FB 內建瀏覽器可能不行。';
let zoom=1;
function setZoom(z){zoom=z;if(window.Arms)Arms.ads(z>1);cam.style.transform=z>1?`scale(${z})`:'';$('zm').textContent=z>1?'收鏡':'瞄準'}
// 螢幕可見範圍（影片像素）
function vis(){const vw=cam.videoWidth,vh=cam.videoHeight,s=Math.max(innerWidth/vw,innerHeight/vh)*zoom;return{s,vw,vh,w:innerWidth/s,h:innerHeight/s}}

/* ---------- 偵測人體 ---------- */
let model,poses=[],busy=false,lastInf=0;const N=256;
const gc=document.createElement('canvas');gc.width=gc.height=N;const gx=gc.getContext('2d',{willReadFrequently:true});
const script=u=>new Promise((r,j)=>{const s=document.createElement('script');s.src=u;s.onload=r;s.onerror=()=>j(new Error('載入失敗 '+u));document.head.append(s)});
let modelP;
function getModel(){return modelP??=(async()=>{
 load('下載瞄準系統',.02);if(!window.tf)await script('libs/tf.min.js');if(!window.THREE)await script('libs/three.min.js');if(!Arms.ready)await Arms.load($('gun'),p=>load('準備武器',.05+p*.2));Arms.on=mech;
 const r=await fetch('movenet.json');if(!r.ok)throw new Error('模型下載失敗');
 const total=12850000,rd=r.body.getReader(),parts=[];let got=0;
 for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;load('下載瞄準系統',.25+Math.min(.65,got/total*.65))}
 const j=JSON.parse(await new Blob(parts).text());load('啟動瞄準系統',.93);
 const bin=atob(j.b),b=new Uint8Array(bin.length);for(let i=0;i<b.length;i++)b[i]=bin.charCodeAt(i);
 await tf.setBackend('webgl').catch(()=>0);await tf.ready();
 model=await tf.loadGraphModel(tf.io.fromMemory({modelTopology:j.m.modelTopology,weightSpecs:j.m.weightsManifest[0].weights,weightData:b.buffer}));
 await infer(new ImageData(N,N));
})().catch(e=>{modelP=null;throw e})}
async function infer(img){const x=tf.tidy(()=>tf.browser.fromPixels(img).expandDims(0).toInt());let o;
 try{o=model.execute(x);const d=await o.data();return d}finally{x.dispose();o?.dispose()}}
async function detect(){
 if(busy||!model||!cam.videoWidth||cam.hidden)return;busy=true;const t0=now();
 try{
  const v=vis(),side=Math.min(Math.min(v.w,v.h)*1.25,v.vw,v.vh),z=zoom;
  const th=Motion.lean,ct=Math.cos(th),sn=Math.sin(th),q=N/side;gx.setTransform(1,0,0,1,0,0);gx.fillStyle='#777';gx.fillRect(0,0,N,N);gx.translate(N/2,N/2);gx.rotate(th);gx.drawImage(cam,-v.vw/2*q,-v.vh/2*q,v.vw*q,v.vh*q);
  const img=gx.getImageData(0,0,N,N);{let r=0,g=0,b=0,n=0;for(let i=0;i<img.data.length;i+=788){r+=img.data[i];g+=img.data[i+1];b+=img.data[i+2];n+=255}Arms.light([r/n,g/n,b/n])}
  const d=await infer(img),out=[];
  for(let i=0;i<6;i++){const o=i*56;if(d[o+55]<.22)continue;
   const k=[];for(let q=0;q<17;q++)k.push({x:d[o+q*3+1]*N,y:d[o+q*3]*N,s:d[o+q*3+2]});
   if((k[5].s+k[6].s+k[11].s+k[12].s)/4<.2)continue;
   const p={k,box:[d[o+52]*N,d[o+51]*N,d[o+54]*N,d[o+53]*N]};
   p.sig=signature(img,k);p.id=identify(p.sig);
   out.push(p)}
  // 同一位玩家同時只能是一個人：保留最像的
  const best={};for(const p of out)if(p.id&&(!best[p.id.id]||best[p.id.id].id.sim<p.id.sim)){best[p.id.id]=p}
  if(playing().length>2)for(const p of out)if(p.id&&best[p.id.id]!==p)p.id=null;
  poses=out;poses.to=(x,y)=>{const a=(x-N/2)/q*v.s,b=(y-N/2)/q*v.s;return[a*ct+b*sn+innerWidth/2,-a*sn+b*ct+innerHeight/2]};
  poses.unit=side/N*v.s;poses.t=t0;poses.z=z;poses.c=[N/2,N/2];
  resolveShots(t0);lastInf=now()-t0;
 }catch(e){console.error(e)}finally{busy=false}
}
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
function torso(k){const a=mid(k[5],k[6]),w=Math.hypot(k[5].x-k[6].x,k[5].y-k[6].y);let b=mid(k[11],k[12]);
 if((k[11].s+k[12].s)/2<.2)b={x:a.x,y:a.y+Math.max(w*1.4,8)};const l=Math.hypot(b.x-a.x,b.y-a.y);return{a,b,l,w:Math.max(w,l*.45)}}
// 上衣顏色特徵：12 個色相 + 4 個灰階
function signature(img,k){const t=torso(k),h=new Array(SIG).fill(0),cx=(t.a.x+t.b.x)/2,cy=(t.a.y+t.b.y)/2,hw=t.w*.32,hh=t.l*.36;let n=0;
 const st=Math.max(1,Math.floor(Math.max(hw,hh)/14));
 for(let y=Math.max(0,cy-hh|0);y<=cy+hh&&y<N;y+=st)for(let x=Math.max(0,cx-hw|0);x<=cx+hw&&x<N;x+=st){
  const i=(y*N+x)*4,r=img.data[i]/255,g=img.data[i+1]/255,b=img.data[i+2]/255,M=Math.max(r,g,b),m=Math.min(r,g,b),c=M-m;n++;
  const cw=Math.min(1,Math.max(0,((M?c/M:0)-.15)/.2))*Math.min(1,Math.max(0,(M-.1)/.12));
  if(cw>0){let H=M===r?((g-b)/c+6)%6:M===g?(b-r)/c+2:(r-g)/c+4;H*=2;const f=Math.floor(H),q=H-f;h[f%12]+=cw*(1-q);h[(f+1)%12]+=cw*q}
  if(cw<1){const G=Math.min(2.999,M*3),f=Math.floor(G),q=G-f;h[12+f]+=(1-cw)*(1-q);h[13+f]+=(1-cw)*q}}
 return n<6?null:h.map(v=>Math.round(v/n*99))}
const sim=(a,b)=>{let s=0;for(let i=0;i<SIG;i++)s+=Math.min(a[i],b[i]);return s/99};

/* ---------- 房間狀態 ----------
 每位玩家只廣播自己的完整狀態；傷害是累計值，掉封包也會補回來。血量由被打的人自己計算。 */
const myId='p'+rnd(9,'abcdefghijkmnpqrstuvwxyz23456789');
let peers={},me,cf,endAt=0,seen={},tally={},code='',net=null,practice=false,born=0,wasHost=false;
const freshMe=(n,c)=>({id:myId,n,c:c?1:0,j:Date.now(),t:null,hp:HP,al:1,sf:0,rd:'',dm:{},kb:{},sg:{}});
const all=()=>[me,...Object.values(peers)].sort((a,b)=>b.c-a.c||a.j-b.j||(a.id<b.id?-1:1));
const host=()=>all()[0],isHost=()=>practice||host()?.id===myId;
const team=p=>p.t??(all().findIndex(q=>q.id===p.id)%2);
const playing=()=>practice?[me,bot]:all().filter(p=>p.rd===cf?.r);
const enemy=p=>p.id!==myId&&(cf.m!=='team'||practice||team(p)!==team(me));
const sigs=id=>all().map(p=>p.sg[id]).filter(Boolean);
const score=id=>Object.values({...tally,[myId]:me.kb}).reduce((s,k)=>s+(k[id]||0),0);
const num=(v,a,b,d=0)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):d;
const okId=i=>/^p[a-z0-9]{9}$/.test(i);
const map=(o,f,max=16)=>{const r={};if(o&&typeof o==='object')for(const k of Object.keys(o).slice(0,max))if(okId(k)){const v=f(o[k]);if(v!=null)r[k]=v}return r};
function clean(s){ // 其他玩家送來的資料一律檢查
 if(!s||!okId(s.id)||s.id===myId)return null;
 return{id:s.id,n:String(s.n||'玩家').slice(0,8),c:s.c?1:0,j:num(s.j,0,9e15),t:s.t===0||s.t===1?s.t:null,hp:num(s.hp,0,HP),al:s.al?1:0,sf:s.sf?1:0,rd:String(s.rd||'').slice(0,8),
  dm:map(s.dm,v=>num(v,0,1e6)),kb:map(s.kb,v=>num(v,0,999)),sg:map(s.sg,v=>Array.isArray(v)&&v.length===SIG?v.map(x=>num(x,0,99)):null),
  cf:s.cf&&typeof s.cf==='object'?{r:String(s.cf.r||'').slice(0,8),p:['lobby','play','end'].includes(s.cf.p)?s.cf.p:'lobby',m:s.cf.m==='team'?'team':'ffa',d:num(s.cf.d,1,10,5),e:s.cf.e?1:0,left:num(s.cf.left,0,7e5)}:null}}
function hear(raw){const s=clean(raw);if(!s||!me)return;if(!peers[s.id]&&Object.keys(peers).length>=11)return;
 const neu=!peers[s.id];s.at=now();peers[s.id]=s;if(neu){pub();if(screen==='lobby')beep(500,900,.12)}
 if(s.cf&&!isHost()&&host().id===s.id)follow(s.cf);
 if(cf.p==='play'&&s.rd===cf.r){tally[s.id]=s.kb;takeDamage(s)}
 if(screen==='lobby')lobby();if(screen==='over')over()}
function gone(id){const p=peers[id];if(!p)return;delete peers[id];if(screen==='lobby')lobby();else if(screen==='hud')feed(p.n+' 離線了');pub()}
function follow(c){const old=cf;cf={...c};
 if(c.p==='play'){const e=now()+c.left;if(old.r!==c.r||Math.abs(e-endAt)>800)endAt=e;if(me.rd!==c.r&&model&&screen!=='scan')begin()}
 else if(c.p==='end'&&screen==='hud')finish();
 else if(c.p==='lobby'&&(screen==='over'||screen==='hud')){show('lobby');lobby()}}
let pubT=0,lastPub=0;
function pub(){if(practice||!net||pubT)return;pubT=setTimeout(()=>{pubT=0;if(!net||!me)return;lastPub=now();const s={...me};if(isHost())s.cf={...cf,left:Math.max(0,Math.round(endAt-now()))};net.send(s)},Math.max(0,90-(now()-lastPub)))}

/* ---------- 連線：Claude 房間 或 MQTT ---------- */
async function connect(c){
 if(IN_CLAUDE){
  const room=await Promise.race([claude.use('room'),new Promise(r=>setTimeout(r,15000,null))]);
  if(!room)throw new Error('這個畫面無法連線。請確認已登入 Claude，而且頁面擁有者有邀請你。');
  const r=await room.join('duel-'+c.toLowerCase()),ids={};
  r.onPeers(ch=>{for(const p of[...ch.joined,...ch.updated])if(!p.sameTab&&p.presence.s){ids[p.peer]=p.presence.s.id;hear(p.presence.s)}for(const p of ch.left)if(ids[p.peer])gone(ids[p.peer])},()=>status(false));
  r.onConnection(status,()=>status(false));
  return{hb:4000,ttl:1e9,send:s=>r.presence({s}).catch(()=>{}),close:()=>r.leave().catch(()=>{})}}
 if(!window.mqtt)await script('libs/mqtt.min.js');
 const urls=window.DUEL_BROKERS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://mqtt.eclipseprojects.io/mqtt','wss://test.mosquitto.org:8081/mqtt'],base='lensduel-v1/'+c+'/',up=new Set(),last={};let q=0;
 const cs=urls.map(u=>{const m=mqtt.connect(u,{clientId:myId+rnd(6),keepalive:15,reconnectPeriod:2000,connectTimeout:9000,clean:true,will:{topic:base+myId,payload:'x',qos:0}});
  m.on('connect',()=>{up.add(m);m.subscribe(base+'+');status(true);pub()});m.on('close',()=>{up.delete(m);status(up.size>0)});m.on('error',()=>{});
  m.on('message',(t,b)=>{const id=t.slice(base.length);if(id===myId)return;const tx=b.toString();
   if(tx==='bye'){gone(id);return}if(tx.length>6000)return;
   try{const o=JSON.parse(tx);if(o.s?.id!==id||o.q<=(last[id]||0))return;last[id]=o.q;hear(o.s)}catch{}});return m});
 await new Promise((r,j)=>{const t=setInterval(()=>{if(up.size){clearInterval(t);clearTimeout(x);r()}},100),x=setTimeout(()=>{clearInterval(t);cs.forEach(m=>m.end(true));j(new Error('連不上對戰伺服器，請檢查網路後再試。'))},12000)});
 return{hb:1500,ttl:9000,send:s=>{const m=JSON.stringify({q:++q,s});up.forEach(c=>c.publish(base+myId,m))},close:()=>cs.forEach(c=>{try{c.publish(base+myId,'bye')}catch{}c.end()})}}
let online=false;function status(v){online=!!v;$('net').textContent=v?'已連線':'重新連線中';if(!v&&screen==='hud')feed('網路不穩，重新連線中')}

/* ---------- 進房 ---------- */
let entering=false;
async function enter(c,create){
 if(entering)return;entering=true;fail('');audio();const mp=Motion.ask();
 const n=$('name').value.trim()||'玩家'+rnd(2,'0123456789');$('name').value=n;store.set('name',n);
 try{
  await mp;try{await camera()}catch(e){throw new Error(camErr(e))}
  await getModel();
  practice=c==null;me=freshMe(n,create);peers={};seen={};tally={};cf={r:'',p:'lobby',m:'ffa',d:5,e:0};wasHost=false;
  if(practice){code='';cf={r:'solo',p:'play',m:'ffa',d:1};bot={id:'pbotbotbot',n:'練習靶',hp:HP,al:1,rd:'solo',kb:{},sg:{}};endAt=now()+9e8;begin()}
  else{load('連線中',.97);code=c;net=await connect(c);born=now();location.hash=c.toLowerCase();show('lobby');qr();lobby();pub();setTimeout(()=>screen==='lobby'&&lobby(),2600)}
 }catch(e){console.warn(e);fail(e.message||'發生錯誤，請再試一次。');stopCam();show('home')}
 load(null);entering=false}
function exit(){net?.close();net=null;practice=false;peers={};stopCam();lock(false);try{history.replaceState(null,'','#')}catch{}$('code').value='';show('home')}
let wl;async function lock(on){try{if(on)wl=await navigator.wakeLock?.request('screen');else{wl?.release();wl=null}}catch{}}

/* ---------- 大廳 ---------- */
const link=()=>location.origin+location.pathname+'#'+code.toLowerCase();
function qr(){const q=$('qr');q.hidden=IN_CLAUDE;if(IN_CLAUDE)return;const go=()=>{const c=qrcode(0,'M');c.addData(link());c.make();q.innerHTML=c.createSvgTag({scalable:true,margin:0})};window.qrcode?go():script('libs/qrcode.js').then(go).catch(()=>q.hidden=true)}
function sigColor(s){if(!s)return null;let r=0,g=0,b=0;for(let i=0;i<SIG;i++){let c;if(i<12){const f=n=>{const k=(n+i)%12;return .5-.5*Math.max(-1,Math.min(k-3,9-k,1))};c=[f(0),f(8),f(4)]}else c=Array(3).fill((i-12)/3);const w=s[i]**2;r+=c[0]*w;g+=c[1]*w;b+=c[2]*w}const t=s.reduce((a,v)=>a+v*v,0)||1;return`rgb(${[r,g,b].map(v=>v/t*235+10|0)})`}
const shirt=c=>`<svg class="sw" viewBox="0 0 34 40"><path d="M10 4 2 10 6 18 9 16V37H25V16L28 18 32 10 24 4Q17 9 10 4Z" fill="${c||'none'}" stroke="#14121a" stroke-width="2" ${c?'':'stroke-dasharray="3 3"'}/></svg>`;
function lobby(){const h=isHost(),a=all(),settled=now()-born>2200;$('rcode').textContent=code;$('cnt').textContent=a.length;
 $('plist').innerHTML=a.map(p=>{const s=sigs(p.id)[0],t=team(p);return`<div class="p">${shirt(sigColor(s))}<b>${esc(p.n)}${p.id===myId?'（你）':''}${p.id===a[0].id?' 房主':''}</b>${cf.m==='team'?`<button class="tm ${t?'l':'o'}" data-t="${p.id}" ${p.id===myId?'':'disabled style="opacity:1"'}>${t?'藍隊':'橘隊'}</button>`:''}${p.id===myId?'':`<button data-s="${p.id}">${s?'重掃':'掃描衣服'}</button>`}</div>`}).join('');
 $('tip').textContent=a.length<2?'還沒有其他人。把房號傳給朋友，最多 12 人。':a.length===2?'兩人對戰可以直接開始。':'三人以上請先掃描每個人的上衣，遊戲才知道打中誰。每人掃一次就好，全房共用；衣服顏色差越多越準。';
 for(const[i,v]of[['mode',cf.m],['dur',String(cf.d)],['elim',String(cf.e)]])for(const b of $(i).children){b.setAttribute('aria-pressed',b.dataset.v===v);b.disabled=!h}
 $('go').disabled=!h||a.length<2||!settled;$('go').textContent=h?(a.length<2?'等朋友加入':'開始對戰'):'等房主開始'}
$('plist').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.s)scan(b.dataset.s);else if(b.dataset.t===myId){me.t=1-team(me);pub();lobby()}};
$('elim').onclick=e=>{const v=e.target.dataset.v;if(!v||!isHost())return;cf.e=+v;pub();lobby()};
$('mode').onclick=$('dur').onclick=e=>{const v=e.target.dataset.v;if(!v||!isHost())return;if(isNaN(v))cf.m=v;else cf.d=+v;pub();lobby()};
$('go').onclick=()=>{const a=all();if(!isHost()||a.length<2)return;
 if(cf.m==='team'&&new Set(a.map(team)).size<2)return toast('兩隊都要有人才能開始');
 const un=a.filter(p=>!sigs(p.id).length);if(a.length>2&&un.length>1&&!$('go').warned){$('go').warned=1;return toast(`還有 ${un.length} 人沒掃描衣服，可能認錯人。再按一次可直接開始。`,4500)}
 $('go').warned=0;audio();cf={...cf,r:rnd(6),p:'play'};endAt=now()+cf.d*6e4+CD;begin();pub()};
$('leave').onclick=$('bye').onclick=exit;
$('inv').onclick=async()=>{const t=IN_CLAUDE?`來玩鏡頭對決！房號 ${code}`:`來玩鏡頭對決！房號 ${code}\n${link()}`;
 try{if(!IN_CLAUDE&&navigator.share){await navigator.share({title:'鏡頭對決',text:`來玩鏡頭對決！房號 ${code}`,url:link()});return}}catch(e){if(e.name==='AbortError')return}
 try{await navigator.clipboard.writeText(t);toast(IN_CLAUDE?'已複製房號。朋友要先被你邀請到這個頁面，才能輸入房號。':'已複製邀請連結，貼給朋友吧')}catch{toast('請把房號唸給朋友：'+code,6000)}};

/* ---------- 掃描衣服 ---------- */
let sc=null;
function scan(id){const p=peers[id];if(!p)return;sc={id,on:false,got:[],t:0};$('st').textContent=`把 ${p.n} 的上半身放進準星`;$('sp').style.width=0;$('scg').disabled=false;poses=[];show('scan')}
$('scx').onclick=()=>{sc=null;show('lobby');lobby();if(cf.p==='play')begin()};
$('scg').onclick=()=>{audio();sc.on=true;sc.got=[];$('scg').disabled=true};
function scanTick(){if(!sc?.on||poses.t===sc.t)return;sc.t=poses.t;const h=aim(.1);if(h?.p.sig){sc.got.push(h.p.sig);$('sp').style.width=sc.got.length*12.5+'%';beep(700,900,.05)}
 if(sc.got.length<8)return;const s=sc.got[0].map((_,i)=>Math.round(sc.got.reduce((a,g)=>a+g[i],0)/8)),id=sc.id;
 const like=all().find(p=>p.id!==id&&sigs(p.id).some(x=>sim(x,s)>.72));
 for(const p of all())if(p.id===myId)me.sg[id]=s;sc=null;pub();show('lobby');lobby();beep(600,1200,.2);buzz(40);
 toast(like?`完成，但和 ${like.n} 的衣服很像。建議其中一人換件衣服或穿號碼衣。`:'掃描完成',like?5500:2000);if(cf.p==='play')begin()}
// 認人
function identify(s){if(!me||!cf||screen!=='hud')return null;const o=playing().filter(p=>p.id!==myId);if(!o.length)return null;
 if(o.length===1)return{id:o[0].id,sim:1};if(!s)return null;
 let b=null;const un=[];for(const p of o){const g=sigs(p.id);if(!g.length){un.push(p);continue}const v=Math.max(...g.map(x=>sim(x,s)));if(!b||v>b.sim)b={id:p.id,sim:v}}
 if(b&&b.sim>=.42)return b;return un.length===1?{id:un[0].id,sim:.3}:null}

/* ---------- 射擊 ---------- */
let swapT=0,dryAt=0,relT=0,wi=0,ammo=[],nextShot=0,relEnd=0,holding=false,shots=[],outAt=0,safeAt=0,lastHurt=0,bot=null,fxs=[],kick=0;
const segD=(p,a,b)=>{const x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));return Math.hypot(p.x-a.x-x*t,p.y-a.y-y*t)};
const ARM=[[5,7],[7,9],[6,8],[8,10]],LEG=[[11,13],[13,15],[12,14],[14,16]];
// 準星中心落在誰身上：頭 1.5 倍、身體 1 倍、手和腳 0.6 倍
function aim(pad){if(!poses.c)return null;const c={x:poses.c[0],y:poses.c[1]};let best=null;
 for(const p of poses){const t=torso(p.k),u=t.w,e=u*pad+1.5;let z=null,m=0;
  const hs=[0,1,2,3,4].filter(i=>p.k[i].s>.25),hd=hs.length?{x:hs.reduce((a,i)=>a+p.k[i].x,0)/hs.length,y:hs.reduce((a,i)=>a+p.k[i].y,0)/hs.length}:{x:t.a.x,y:t.a.y-u*.6};
  if(Math.hypot(c.x-hd.x,c.y-hd.y)<u*.36+e*.6){z='頭部';m=1.5}
  else if(segD(c,t.a,t.b)<u*.52+e){z='身體';m=1}
  else{const on=l=>l.some(([a,b])=>p.k[a].s>.25&&p.k[b].s>.25&&segD(c,p.k[a],p.k[b])<u*.16+e);if(on(ARM)){z='手部';m=.6}else if(on(LEG)){z='腳部';m=.6}}
  if(z){const d=Math.hypot(c.x-(t.a.x+t.b.x)/2,c.y-(t.a.y+t.b.y)/2)/u;if(!best||d<best.d)best={p,z,m,d}}}
 return best}
const live=()=>cf?.p==='play'&&screen==='hud'&&(practice||endAt-now()<=cf.d*6e4)&&endAt>now();
function fire(){const t=now(),w=W[wi];if(!live()||!me.al||t<nextShot)return;
 if(relEnd){if(t<relEnd){if(t-dryAt>350){dryAt=t;mech('dry')}return}}if(ammo[wi]<=0)return reload();
 ammo[wi]--;nextShot=t+w.cd;me.sf=0;safeAt=0;kick=1;shots.push({t,w});fxs.push({k:'beam',t,w,x:0,y:0});bang(wi);Arms.fire(t,ammo[wi]<=0);
 if(ammo[wi]<=0)reload();ammoUi()}
function reload(){const w=W[wi];if(relEnd||ammo[wi]===w.mag)return;const d0=nextShot>now()?Math.min(420,nextShot-now()):0;relEnd=now()+w.rl+d0;clearTimeout(relT);relT=setTimeout(()=>{if(relEnd)Arms.reload(now(),w.rl,mech)},d0);ammoUi()}
function resolveShots(t0){ // 用開火後（或同時）那一格畫面判定
 const keep=[];for(const s of shots){if(t0<s.t-130){keep.push(s);continue}
  const h=aim(s.w.pad);
  if(practice){const g=h?{頭部:100,身體:50}[h.z]||30:10;me.pts=(me.pts||0)+g;fxs.push({k:'t',t:now(),s:(h?h.z+' ':'')+'+'+g,c:g===100?'#ffd60a':'#fff',f:g===100?44:h?34:26},{k:'spark',t:now(),c:'#ffe9a8'});beep(h?1200:700,h?1800:900,.07,'sine',.2);
   if(h){bot.hp-=s.w.d*h.m;if(bot.hp<=0){bot.hp=HP;me.pts+=200;feed('擊倒練習靶 +200');beep(400,1600,.3)}}ui();continue}
  if(!h){fxs.push({k:'t',t:now(),s:'沒打中',c:'#fff',f:20});continue}
  const id=h.p.id?.id,q=id&&(practice?bot:peers[id]);
  if(!q){fxs.push({k:'t',t:now(),s:'不是玩家',c:'#fff',f:20});continue}
  if(!enemy(q)){fxs.push({k:'t',t:now(),s:'隊友',c:'#fff',f:26});continue}
  if(!q.al||q.sf){fxs.push({k:'t',t:now(),s:q.al?'保護中':'已出局',c:'#fff',f:22});continue}
  let d=s.w.d*h.m;if(s.w.near){const big=torso(h.p.k).l*poses.unit/zoom/innerHeight;d*=Math.min(1,Math.max(.25,big/.16))}d=Math.max(1,Math.round(d));
  fxs.push({k:'t',t:now(),s:h.z+' −'+d,c:h.m>1?'#ffd60a':'#fff',f:h.m>1?44:34},{k:'spark',t:now(),c:s.w.c});beep(1200,1800,.08,'sine',.2);buzz(20);
  me.dm[id]=(me.dm[id]||0)+d;pub()}
 shots=keep.filter(s=>now()-s.t<1500)}
function takeDamage(s){const c=s.dm[myId]||0,o=seen[s.id]||0;seen[s.id]=c;const d=c-o;if(d<=0||!live()||!me.al||me.sf)return;if(cf.m==='team'&&team(s)===team(me))return;
 me.hp=Math.max(0,me.hp-d);lastHurt=now();$('hurt').style.opacity=1;clearTimeout(hurtT);hurtT=setTimeout(()=>$('hurt').style.opacity=me.hp<=30?.45:0,380);beep(160,60,.2,'sawtooth',.25);buzz(80);
 if(me.hp<=0){me.al=0;me.kb[s.id]=(me.kb[s.id]||0)+1;outAt=cf.e?Infinity:now()+OUT;holding=false;shots=[];buzz([120,60,200]);beep(500,50,.6,'sawtooth',.25);feed(`${s.n} 擊倒了你`)}
 pub();ui()}

/* ---------- 對戰 ---------- */
let kills={},hurtT=0;
function begin(){me.rd=cf.r;me.hp=HP;me.al=1;me.sf=0;me.dm={};me.kb={};me.pts=0;if(!practice)me.t=team(me);seen={};tally={};kills={};wi=0;Arms.set(0,now());ammo=W.map(w=>w.mag);relEnd=nextShot=0;shots=[];fxs=[];poses=[];holding=false;$('feed').innerHTML='';
 if(cf.e&&!practice&&endAt-now()<cf.d*6e4-3000){me.al=0;me.hp=0;outAt=Infinity}
 for(const p of Object.values(peers))if(p.rd===cf.r){seen[p.id]=p.dm[myId]||0;tally[p.id]=p.kb}
 sc=null;show('hud');weapons();ammoUi();ui();lock(true);pub()}
function finish(){if(cf.p==='play'&&isHost()){cf.p='end'}else cf.p='end';holding=false;$('hud').hidden=true;show('over');over();beep(400,900,.5);pub()}
function over(){const ids=[...new Set([myId,...Object.keys(tally)])],r=ids.map(id=>({id,p:id===myId?me:peers[id]||{n:'已離線',id,t:null},al:cf.e?(id===myId?me.al:peers[id]?.al||0):0,k:score(id),d:Object.values(id===myId?me.kb:tally[id]).reduce((a,b)=>a+b,0)})).sort((a,b)=>b.al-a.al||b.k-a.k||a.d-b.d);
 if(cf.m==='team'){let[o,b]=teams();if(cf.e){const n=[0,0];for(const x of r)if(x.al)n[team(x.p)]++;if(n[0]!==n[1])[o,b]=n}$('ot').textContent=o===b?`平手 ${o}：${b}`:`${o>b?'橘隊':'藍隊'}獲勝 ${Math.max(o,b)}：${Math.min(o,b)}`}
 else $('ot').textContent=r.length>1&&r[0].al===r[1].al&&r[0].k===r[1].k&&r[0].d===r[1].d?'平手！':r[0].id===myId?'你贏了！':`${r[0].p.n} 獲勝`;
 $('ol').innerHTML=r.map((x,i)=>`<div class="rk ${x.id===myId?'me':''}"><span class="n">${i+1}</span><b>${esc(x.p.n)}</b><span>擊倒 <span class="n">${x.k}</span></span><span>出局 <span class="n">${x.d}</span></span></div>`).join('');
 $('again').disabled=!isHost();$('again').textContent=isHost()?'回房間再戰':'等房主開下一場'}
function teams(){const s=[0,0];for(const p of all())if(p.rd===cf.r||p.id===myId)s[team(p)]+=score(p.id);return s}
$('again').onclick=()=>{if(!isHost())return;cf={...cf,p:'lobby'};show('lobby');lobby();pub()};
function feed(t){const d=document.createElement('div');d.textContent=t;$('feed').prepend(d);while($('feed').children.length>3)$('feed').lastChild.remove();setTimeout(()=>d.remove(),4500)}
function weapons(){$('ws').innerHTML=W.map((w,i)=>`<button data-w="${i}" aria-pressed="${i===wi}">${w.n}</button>`).join('')}
function ammoUi(){$('am').textContent=relEnd?'裝填中':ammo[wi]+' / '+W[wi].mag}
let hudKey='';
function ui(){if(screen!=='hud')return;
 $('hpb').firstChild.style.transform=`scaleX(${me.hp/HP})`;$('hpb').lastChild.textContent=Math.ceil(me.hp);$('hpb').classList.toggle('low',me.hp<=30);
 const k=score(myId);
 if(practice){$('sc').textContent=(me.pts||0)+' 分';$('rk').textContent='練習';return}
 if(cf.m==='team'){const[o,b]=teams();$('sc').innerHTML=`<span class="o">${o}</span><span class="l">${b}</span>`;$('rk').textContent=team(me)?'你是藍隊':'你是橘隊'}
 else{$('sc').textContent='擊倒 '+k;const l=playing();$('rk').textContent=`第 ${1+l.filter(p=>score(p.id)>k).length} / ${l.length}`}
 for(const p of playing())if(p.id!==myId){const n=p.kb[myId]||0;if(n>(kills[p.id]||0)){feed(`你擊倒了 ${p.n}`);beep(500,1600,.35,'square',.15);buzz([40,40,40])}kills[p.id]=n}}
const btn=(id,f)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();f(e)});
for(const i of['fire','view'])btn(i,()=>{holding=true;fire()});
for(const v of['pointerup','pointercancel','blur'])addEventListener(v,()=>holding=false);
btn('rl',reload);btn('zm',()=>setZoom(zoom>1?1:W[wi].z));
btn('ws',e=>{const i=e.target.dataset.w;if(i==null||+i===wi)return;wi=+i;relEnd=0;swapT=now();clearTimeout(relT);Arms.set(wi,swapT);mech('rack');nextShot=now()+340;if(zoom>1)setZoom(W[wi].z);weapons();if(!ammo[wi])reload();ammoUi()});
$('quit').onclick=()=>{if(practice||$('quit').ask){$('quit').ask=0;exit();$('quit').textContent='離開'}else{$('quit').ask=1;$('quit').textContent='再按一次離開';setTimeout(()=>{$('quit').ask=0;$('quit').textContent='離開'},2500)}};
addEventListener('contextmenu',e=>e.preventDefault());addEventListener('gesturestart',e=>e.preventDefault());

/* ---------- 疊加畫面 ---------- */
const fx=$('fx'),c=fx.getContext('2d');let dpr=1,drawT=0;
function size(){dpr=Math.min(2,devicePixelRatio||1);fx.width=innerWidth*dpr;fx.height=innerHeight*dpr}size();addEventListener('resize',()=>{size();Arms.resize();poses=[];holding=false});addEventListener('orientationchange',()=>setTimeout(()=>{size();Arms.resize();poses=[]},350));
function label(s,x,y,f,col,bg){c.font=`900 ${f}px "Noto Sans TC","PingFang TC",sans-serif`;c.textAlign='center';c.textBaseline='middle';const w=c.measureText(s).width;if(bg){c.fillStyle=bg;c.beginPath();c.rect(x-w/2-8,y-f*.75,w+16,f*1.5);c.fill()}else{c.lineWidth=5;c.strokeStyle='#14121a';c.lineJoin='round';c.strokeText(s,x,y)}c.fillStyle=col;c.fillText(s,x,y)}
function draw(){const t=now(),X=innerWidth/2,Y=innerHeight/2;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,innerWidth,innerHeight);
 const fresh=poses.t&&t-poses.t<900&&poses.z===zoom,h=fresh?aim(W[wi].pad):null;let col='#fff';
 if(fresh&&screen==='hud')for(const p of poses){const q=p.id&&(practice?bot:peers[p.id.id]);if(!q)continue;
  const en=enemy(q),k=torso(p.k),[x,y]=poses.to(k.a.x,k.a.y),u=k.w*poses.unit,ty=Math.max(130,y-u*1.35-18),tc=cf.m==='team'&&!practice?(team(q)?'#1746e0':'#ff5a1f'):'#14121a';
  c.globalAlpha=q.al?1:.5;label(q.al?q.n:q.n+' 出局',x,ty,17,'#fff',tc);const bw=74;c.fillStyle='#14121a';c.fillRect(x-bw/2-2,ty+15,bw+4,10);c.fillStyle=en?'#ffd60a':'#fff';c.fillRect(x-bw/2,ty+17,bw*q.hp/HP,6);
  if(q.sf&&q.al){c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.ellipse(x,y+k.l*poses.unit*.6,u*1.3,k.l*poses.unit*1.5,0,0,7);c.stroke()}c.globalAlpha=1}
 if(h){if(screen==='scan')col='#ffd60a';else{const q=h.p.id&&(practice?bot:peers[h.p.id.id]);col=q&&enemy(q)&&q.al?'#ff5a1f':'#9b96a6'}}
 if(screen==='hud'){ // 發射器與光束
  const w=W[wi],Wd=innerWidth,Hd=innerHeight,sn=zoom>1&&wi===3&&!relEnd,mz=Arms.draw(t,(t-drawT)/1000,Motion,sn||!me.al);drawT=t;
  if(!sn&&mz&&me.al)for(const f of fxs)if(f.k==='beam'){const a=(t-f.t)/80;if(a<1){const p=.12+a*.6;c.globalAlpha=(1-a)*.85;c.lineCap='round';c.lineWidth=f.w.w;c.strokeStyle=f.w.c;for(const o of f.w.near?[-26,-9,9,26]:[0]){c.beginPath();c.moveTo(mz.x+(X+o-mz.x)*p,mz.y+(Y+o*.4-mz.y)*p);c.lineTo(X+o,Y+o*.4);c.stroke()}c.lineCap='butt';c.globalAlpha=1}}
  if(sn){const r=Math.min(Wd,Hd)*.44;c.fillStyle='#050506';c.beginPath();c.rect(0,0,Wd,Hd);c.moveTo(X+r,Y);c.arc(X,Y,r,0,Math.PI*2);c.closePath();c.fill('evenodd');c.strokeStyle='#050506';c.lineWidth=1.5;c.beginPath();c.moveTo(X-r,Y);c.lineTo(X+r,Y);c.moveTo(X,Y-r);c.lineTo(X,Y+r);c.stroke();c.lineWidth=5;c.beginPath();c.moveTo(X-r,Y);c.lineTo(X-r*.45,Y);c.moveTo(X+r*.45,Y);c.lineTo(X+r,Y);c.moveTo(X,Y+r*.45);c.lineTo(X,Y+r);c.stroke()}
  for(const f of fxs){const a=(t-f.t)/(f.k==='spark'?320:750);if(a>=1)continue;if(f.k==='t'){c.globalAlpha=1-a*a;label(f.s,X,Y-58-a*46,f.f,f.c)}
   if(f.k==='spark'){c.globalAlpha=1-a;c.strokeStyle=f.c;c.lineWidth=5;c.beginPath();for(let i=0;i<9;i++){const g=i*.698+.3;c.moveTo(X+Math.cos(g)*(14+a*30),Y+Math.sin(g)*(14+a*30));c.lineTo(X+Math.cos(g)*(24+a*62),Y+Math.sin(g)*(24+a*62))}c.stroke()}c.globalAlpha=1}
  fxs=fxs.filter(f=>t-f.t<800)}
 const r=(screen==='scan'?60:[14,13,30,9][wi])+kick*9,ln=screen==='scan'?16:10;c.lineCap='round';if(!(zoom>1&&screen==='hud'&&!relEnd))for(const[w,k]of[[5,'rgba(10,10,14,.75)'],[2.5,col]]){c.lineWidth=w;c.strokeStyle=k;c.beginPath();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){c.moveTo(X+a*r,Y+b*r);c.lineTo(X+a*(r+ln),Y+b*(r+ln))}c.stroke()}c.lineCap='butt';
 c.fillStyle=col;c.beginPath();c.arc(X,Y,2,0,7);c.fill();
 kick*=.8}

/* ---------- 主迴圈 ---------- */
let lastDet=0,lastCount=-1;
function loop(){requestAnimationFrame(loop);const t=now();
 if(screen!=='hud'&&screen!=='scan')return;
 if(t-lastDet>Math.max(60,lastInf*.35)&&!busy){lastDet=t;detect()}
 Motion.flow(cam,t);if(screen==='scan')scanTick();
 if(screen==='hud'){if(relEnd&&t>=relEnd){relEnd=0;ammo[wi]=W[wi].mag;ammoUi()}
  if(holding&&W[wi].auto)fire()}
 if(screen==='hud'||screen==='scan')draw()}
requestAnimationFrame(loop);
setInterval(()=>{ // 不受畫面更新影響的計時
 if(!me||screen==='home')return;const t=now();
 if(net){for(const p of Object.values(peers))if(t-p.at>net.ttl)gone(p.id);if(t-lastPub>net.hb)pub();
  const h=isHost();if(h&&!wasHost&&!me.c&&cf.p==='play'&&screen==='hud')feed('你現在是房主');wasHost=h}
 if(screen!=='hud')return;
 const left=endAt-t,play=cf.d*6e4;
 if(!practice&&left<=0)return finish();
 if(!practice&&cf.e&&isHost()&&left<play-2000){const a=playing().filter(p=>p.al);if((cf.m==='team'?new Set(a.map(team)).size:a.length)<2)return finish()}
 if(!me.al&&t>outAt){me.al=1;me.hp=HP;me.sf=1;safeAt=t+SAFE;ammo=W.map(w=>w.mag);relEnd=0;clearTimeout(relT);Arms.set(wi,t);ammoUi();pub();beep(300,900,.3)}
 if(me.sf&&t>safeAt){me.sf=0;pub()}
 if(me.al&&me.hp<HP&&(!cf.e||practice)&&t-lastHurt>7000){me.hp=Math.min(HP,me.hp+1);if(me.hp%10===0||me.hp===HP)pub()}
 const b=$('big');let html='';
 if(!practice&&left>play){const n=Math.ceil((left-play)/1000);html=`<div>散開！準備開始</div><div class="n">${n}</div>`;if(n!==lastCount)beep(600,600,.1);lastCount=n}
 else if(!me.al&&cf.e)html='<div>你被淘汰了，等這場結束</div>';
 else if(!me.al)html=`<div>你出局了，重新集結</div><div class="n">${Math.max(1,Math.ceil((outAt-t)/1000))}</div>`;
 if(b.dataset.h!==html){b.dataset.h=html;b.className=me.al||!cf.e?'':'thin';b.innerHTML=html;b.hidden=!html}
 if(me.hp>30&&t-lastHurt>500)$('hurt').style.opacity=0;
 const s=Math.max(0,Math.ceil(Math.min(left,play)/1000));$('clock').textContent=practice?'∞':`${s/60|0}:${String(s%60).padStart(2,'0')}`;ui()},100);
document.addEventListener('visibilitychange',()=>{if(document.hidden)holding=false;else if(screen==='hud'){lock(true);cam.play().catch(()=>{});pub()}});
addEventListener('pagehide',()=>net?.close());

/* ---------- 首頁 ---------- */
$('name').value=store.get('name');$('name').oninput=e=>store.set('name',e.target.value.trim());
const fromHash=()=>{const h=location.hash.slice(1).toUpperCase();if(/^[A-Z0-9]{5}$/.test(h)&&screen==='home'){$('code').value=h;$('join').classList.add('pri');$('make').classList.remove('pri')}};fromHash();addEventListener('hashchange',fromHash);
$('make').onclick=()=>enter(rnd(5),true);
$('join').onclick=()=>{const v=$('code').value.trim().toUpperCase();/^[A-Z0-9]{5}$/.test(v)?enter(v,false):fail('房號是 5 個英文或數字')};
$('code').onkeydown=e=>{if(e.key==='Enter')$('join').click()};
$('prac').onclick=()=>enter(null,false);
}
