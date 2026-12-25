/* 第一人稱武器：即時 3D、跟著手機晃動、後座力、換彈動畫 */
window.Arms=(()=>{
let T,r,sc,cam,rig,inner,models=[],cur=-1,env,sun,hemi,flash,flashL,smoke=[],shells=[],dot,ok=false;
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),sm=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t;
// 位置 x,y,z、轉向 yaw,pitch,roll；piv = 握把位置
const C=[
 {f:'pistol',piv:[0,-.05,-.02],hip:[.055,-.108,-.285,.13,.05,-.05],ads:[0,-.0765,-.275,0,0,0],mz:[0,.004,-.215],kick:[.030,.16],slide:.036,port:[.012,.02,-.09]},
 {f:'rifle',piv:[0,-.05,-.17],hip:[.088,-.170,-.235,.135,.075,-.03],ads:[0,-.118,-.25,0,0,0],mz:[0,0,-.92],kick:[.018,.035],port:[.02,.01,-.28],dot:[0,.068,-.31]},
 {f:'shotgun',piv:[0,-.05,-.17],hip:[.088,-.170,-.235,.135,.075,-.03],ads:[0,-.107,-.25,0,0,0],mz:[0,.012,-.92],kick:[.060,.17],pump:1,port:[.02,.01,-.30]},
 {f:'sniper',piv:[0,-.05,-.17],hip:[.092,-.182,-.235,.135,.075,-.03],ads:[0,-.118,-.25,0,0,0],mz:[0,.004,-1.03],kick:[.070,.20],bolt:1,port:[.02,.02,-.28]}];
const S={ads:0,adsT:0,rl0:0,rlD:0,shot:-9999,empty:false,sw:-9999,kz:0,kv:0,kp:0,kpv:0,kr:0,krv:0,x:0,xv:0,y:0,yv:0,ya:0,yav:0,pi:0,piv:0,ro:0,rov:0,lum:1,col:[1,1,1],snd:0};
function spring(k,v,to,st,da,dt){S[v]+=((to-S[k])*st-S[v]*da)*dt;S[k]+=S[v]*dt}
function tex(draw,n=128){const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);return new T.CanvasTexture(c)}
async function load(canvas,prog){
 T=window.THREE;r=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15;
 sc=new T.Scene();cam=new T.PerspectiveCamera(48,1,.02,10);
 const pm=new T.PMREMGenerator(r);env=pm.fromScene(new T.RoomEnvironment(),.04).texture;sc.environment=env;
 hemi=new T.HemisphereLight(0xdfe8ff,0x4a4038,1.1);sun=new T.DirectionalLight(0xfff2e0,2.6);sun.position.set(-1.2,2.2,.8);const rim=new T.DirectionalLight(0xbcd4ff,1.4);rim.position.set(1.4,1,-1.6);sc.add(hemi,sun,rim);
 rig=new T.Group();rig.rotation.order='YXZ';inner=new T.Group();rig.add(inner);sc.add(rig);
 const keep=window.createImageBitmap;try{window.createImageBitmap=undefined}catch{} // 改用 <img> 解貼圖，各手機最穩
 const L=new T.GLTFLoader();
 let n=0;models=await Promise.all(C.map(async(c,i)=>{const g=(await L.loadAsync('img/'+c.f+'.glb')).scene,p={};g.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.material.envMapIntensity=.6;o.material.color.setScalar(.62)}});for(const k of['body','slide','mag','lhand'])p[k]=g.getObjectByName(k);
  const w=new T.Group();w.add(g);g.position.set(-c.piv[0],-c.piv[1],-c.piv[2]);w.visible=false;inner.add(w);prog?.(++n/4);return{w,g,p,c}}));try{window.createImageBitmap=keep}catch{}
 const star=tex((x,n)=>{const h=n/2;x.translate(h,h);const g=x.createRadialGradient(0,0,0,0,0,h);g.addColorStop(0,'#fff');g.addColorStop(.18,'#ffe9a0');g.addColorStop(.5,'rgba(255,140,40,.55)');g.addColorStop(1,'rgba(255,70,0,0)');x.fillStyle=g;x.beginPath();for(let i=0;i<18;i++){const a=i*Math.PI/9,q=h*(i%2?.34:.7+.3*((i*7)%5)/4);x.lineTo(Math.cos(a)*q,Math.sin(a)*q)}x.fill()});
 flash=new T.Sprite(new T.SpriteMaterial({map:star,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));flash.visible=false;sc.add(flash);flashL=new T.PointLight(0xffb060,0,2.5,1.5);sc.add(flashL);
 const puff=tex((x,n)=>{const g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'rgba(210,210,215,.5)');g.addColorStop(1,'rgba(210,210,215,0)');x.fillStyle=g;x.fillRect(0,0,n,n)});
 for(let i=0;i<8;i++){const s=new T.Sprite(new T.SpriteMaterial({map:puff,depthWrite:false,transparent:true,opacity:0}));s.visible=false;s.v=new T.Vector3();sc.add(s);smoke.push(s)}
 const br=new T.MeshStandardMaterial({color:0xd6a040,metalness:1,roughness:.25}),rd=new T.MeshStandardMaterial({color:0xb01810,roughness:.45});
 for(let i=0;i<10;i++){const m=new T.Mesh(new T.CylinderGeometry(.0042,.0042,.019,10),br);m.visible=false;m.v=new T.Vector3();sc.add(m);shells.push(m)}shells.br=br;shells.rd=rd;
 dot=new T.Mesh(new T.PlaneGeometry(.0042,.0042),new T.MeshBasicMaterial({map:tex((x,n)=>{const g=x.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'#ff8080');g.addColorStop(.35,'#ff1010');g.addColorStop(1,'rgba(255,0,0,0)');x.fillStyle=g;x.fillRect(0,0,n,n)}),transparent:true,depthTest:false,blending:T.AdditiveBlending,toneMapped:false}));dot.position.set(...C[1].dot);models[1].g.add(dot);
 resize();ok=true}
function resize(){if(!r)return;const w=innerWidth,h=innerHeight,a=w/h;r.setPixelRatio(S.low?1:Math.min(1.75,devicePixelRatio||1));r.setSize(w,h,false);cam.aspect=a;cam.base=Math.max(.44,.27/a);cam.updateProjectionMatrix()}
const v3=()=>new T.Vector3(),wp=(m,p)=>m.g.localToWorld(v3().set(...p));
const api={load,resize,get ready(){return ok},
 set(i,now){cur=i;S.sw=now;S.rlD=0;S.empty=false;models.forEach((m,k)=>m.w.visible=k===i)},
 ads(v){S.adsT=v?1:0},
 fire(now,last){const c=C[cur];S.shot=now;S.empty=last&&cur===0;const q=1-S.ads*.45;S.kv+=c.kick[0]*26*q;S.kpv+=c.kick[1]*24*q;S.krv+=(Math.random()-.5)*c.kick[1]*18*q;S.flash=now;S.fr=Math.random()*6;S.eject=now+(c.pump?330:c.bolt?520:20);S.cyc=true},
 reload(now,d,snd){S.rl0=now;S.rlD=d;S.snd=snd;S.done=0},
 cancel(){S.rlD=0},
 light(rgb){const l=Math.max(.05,(rgb[0]+rgb[1]+rgb[2])/3);S.lum=lerp(S.lum,cl(.38+l*1.35,.42,1.5),.18);for(let i=0;i<3;i++)S.col[i]=lerp(S.col[i],lerp(1,cl(rgb[i]/l,.6,1.5),.55),.18)},
 // m: {yaw,pitch,roll} 角速度 rad/s，lean 手機側傾 rad
 draw(now,dt,m,hidden){if(!ok||cur<0)return null;dt=Math.min(.033,dt);const M=models[cur],c=C[cur],p=M.p;
  S.ads+=(S.adsT-S.ads)*(1-Math.exp(-dt*13));const a=S.rlD?S.ads*.25:S.ads,free=1-a*.72;
  // 慣性：手機轉動時槍會慢半拍再跟上
  const L=cl(m.lean,-.9,.9),H=dt/2;for(let i=0;i<2;i++){
   spring('x','xv',(cl(m.yaw*.016,-.045,.045)-Math.sin(L)*.016)*free,150,15,H);spring('y','yv',cl(-m.pitch*.014,-.04,.04)*free,150,15,H);
   spring('ya','yav',cl(-m.yaw*.085,-.26,.26)*free,130,13,H);spring('pi','piv',cl(-m.pitch*.075,-.22,.22)*free,130,13,H);spring('ro','rov',(cl(-m.roll*.09,-.34,.34)-L*.32+cl(m.yaw*.05,-.14,.14))*free,110,12,H);
   spring('kz','kv',0,320,24,H);spring('kp','kpv',0,260,21,H);spring('kr','krv',0,240,20,H)}
  const b=now/1000,br=free*.0022,h=c.hip,d=c.ads,k=i=>lerp(h[i],d[i],a);
  let x=k(0)*(cam.aspect<1?.62:1)+S.x+Math.sin(b*1.1)*br,y=k(1)+S.y+Math.sin(b*2.2)*br,z=k(2)+S.kz,ya=k(3)+S.ya,pi=k(4)+S.pi+S.kp+Math.sin(b*1.7)*br*1.5,ro=k(5)+S.ro+S.kr;
  // 收槍／拔槍
  const sw=1-sm(0,320,now-S.sw);y-=sw*.22;pi-=sw*.7;ro+=sw*.3;
  for(const n of['slide','mag','lhand'])if(p[n]){p[n].position.set(0,0,0);p[n].rotation.set(0,0,0);p[n].visible=true}
  const since=now-S.shot;
  if(c.slide){const s=since<40?since/40:since<115?1-(since-40)/75:0;p.slide.position.z=c.slide*(S.empty?1:s)}
  if(c.pump&&S.cyc&&!S.rlD){const s=sm(230,350,since)*(1-sm(390,540,since));p.slide.position.z=p.lhand.position.z=s*.095;ro+=s*.07;pi+=s*.03;if(since>300&&!S.p1){S.p1=1;api.on?.('pump')}if(since>600){S.cyc=S.p1=0}}
  if(c.bolt&&S.cyc&&!S.rlD){const e=sm(280,430,since)*(1-sm(900,1100,since)),s=sm(430,560,since)*(1-sm(700,860,since));p.slide.position.z=s*.075;p.slide.position.y=e*.012;ro+=e*.16;x-=e*.012;if(since>430&&!S.p1){S.p1=1;api.on?.('pump')}if(since>1150){S.cyc=S.p1=0}}
  if(S.rlD){const q=(now-S.rl0)/S.rlD;if(q>=1){S.rlD=0;S.empty=false}else{
   const e=sm(0,.16,q)*(1-sm(.86,1,q));
   if(cur===2){x-=e*.02;y+=e*.045;ya+=e*.10;pi+=e*.16;ro+=e*.62;const n=5,u=cl((q-.14)/.62,0,.999)*n,f=u%1,s=Math.sin(f*Math.PI);if(q>.12&&q<.8){p.lhand.position.set(-.02*s,-.05-.11*s,.20-.03*s);const i=u|0;if(f>.45&&S.done<=i){S.done=i+1;S.snd?.('shell')}}
    else{const w=q<.5?sm(.02,.12,q):1-sm(.8,.86,q);p.lhand.position.set(0,-.05*w,.20*w)}
    const pk=sm(.87,.91,q)*(1-sm(.93,.98,q));p.slide.position.z=pk*.095;if(q>=.86)p.lhand.position.z=pk*.095;if(q>.9&&S.done<9){S.done=9;S.snd?.('pump')}}
   else{const P=cur===0;x-=e*(P?.035:.02);y+=e*(P?.045:.055);ya+=e*(P?.42:.16);pi+=e*(P?.42:.20);ro+=e*(P?-.42:.50);
    const out=sm(.13,.30,q),ins=sm(.50,.68,q),off=out*(1-ins),dn=P?-.27:-.30;
    if(p.mag){const g=q<.32?Math.pow(cl((q-.13)/.19,0,1),2):0;p.mag.position.y=q<.40?-g*.42:-(1-ins)*.24;p.mag.position.z=q<.40?g*.05:(1-ins)*.05;p.mag.rotation.x=q<.4?g*.5:0;p.mag.visible=q<.31||q>.5}
    const back=sm(.72,.84,q),tz=P?0:cur===1?.20:.19,hx=P?.012:-.004,near=sm(.06,.16,q)*(1-back);p.lhand.position.set(hx*near,dn*off-near*(P?.055:.085),tz*near);
    if(q>.15&&S.done<1){S.done=1;S.snd?.('out')}if(q>.65&&S.done<2){S.done=2;S.snd?.('in')}if(q>.85&&S.done<3){S.done=3;S.empty=false;S.snd?.('rack')}
    if(q>.60&&q<.72)y+=Math.sin((q-.6)/.12*Math.PI)*.008;
    if(p.slide&&cur===3){const s=sm(.80,.86,q)*(1-sm(.90,.95,q));p.slide.position.z=s*.075}}}}
  rig.position.set(x,y,z);rig.rotation.set(pi,ya,ro);
  cam.fov=2*Math.atan(cam.base*(1-S.ads*.14))*57.2958;cam.updateProjectionMatrix();
  hemi.intensity=1.1*S.lum;sun.intensity=2.6*S.lum;sun.color.setRGB(...S.col);hemi.color.setRGB(...S.col);sc.environmentIntensity=.8*S.lum;
  dot.visible=cur===1;dot.material.opacity=.35+a*.65;
  dot.visible&&=!S.rlD;rig.visible=!hidden;rig.updateMatrixWorld(true);const mz=wp(M,c.mz);
  const f=now-(S.flash??-999);if(f<55&&!hidden){flash.visible=true;flash.position.copy(mz);const s=[.11,.16,.30,.30][cur]*(1-f/110);flash.scale.set(s,s,1);flash.material.rotation=S.fr;flashL.position.copy(mz).add(v3().set(0,.05,.12));flashL.intensity=1.6*(1-f/70);if(!S.sm){S.sm=1;for(let i=0;i<(cur>1?3:1);i++){const q=smoke.find(o=>!o.visible);if(q){q.visible=true;q.t=now;q.position.copy(mz);q.v.set((Math.random()-.5)*.08,.05+Math.random()*.05,-.12)}}}}else{flash.visible=false;flashL.intensity=0;S.sm=0}
  for(const o of smoke)if(o.visible){const u=(now-o.t)/650;if(u>=1||hidden){o.visible=false;continue}o.position.addScaledVector(o.v,dt);const s=.04+u*.17;o.scale.set(s,s,1);o.material.opacity=.45*(1-u)}
  if(S.eject&&now>S.eject){S.eject=0;const q=shells.find(o=>!o.visible)||shells[0];q.visible=!hidden;q.t=now;q.material=cur===2?shells.rd:shells.br;const s=[1,1.2,2.6,2][cur];q.scale.set(s*.9,s,s*.9);q.position.copy(wp(M,c.port));q.v.set(.55+Math.random()*.3,.75+Math.random()*.3,.15);q.rotation.set(Math.random()*3,0,1.4)}
  for(const o of shells)if(o.visible){if(now-o.t>750||hidden){o.visible=false;continue}o.v.y-=4.2*dt;o.position.addScaledVector(o.v,dt);o.rotation.x+=14*dt;o.rotation.z+=9*dt}
  if(now-S.pf<200&&now>S.pf){S.av=(S.av||16)*.97+(now-S.pf)*.03;if(S.av>30&&!S.low){S.low=1;r.setPixelRatio(1);r.setSize(innerWidth,innerHeight,false)}}S.pf=now;r.render(sc,cam);const s=mz.project(cam);return{x:(s.x+1)/2*innerWidth,y:(1-s.y)/2*innerHeight,a}}
};return api})();
