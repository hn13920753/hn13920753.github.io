/* 手機動作：陀螺儀＋重力；沒有權限時改用畫面位移估算 */
window.Motion=(()=>{
const m={yaw:0,pitch:0,roll:0,lean:0,on:false},ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);let last=-9999,bound=false,grav=null;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),D=Math.PI/180;
function ev(e){const A=(screen.orientation?.angle??window.orientation??0)*D,c=Math.cos(A),s=Math.sin(A),r=e.rotationRate,g=e.accelerationIncludingGravity;
 if(r&&r.alpha!=null){const x=(r.beta||0)*D,y=(r.gamma||0)*D,k=.45;m.pitch+=(x*c-y*s-m.pitch)*k;m.yaw+=(x*s+y*c-m.yaw)*k;m.roll+=((r.alpha||0)*D-m.roll)*k;last=performance.now();m.on=true}
 if(g&&g.x!=null){const q=ios?-1:1;grav??=[0,0,0];for(const[i,v]of[[0,g.x*q],[1,g.y*q],[2,g.z*q]])grav[i]+=(v-grav[i])*.18;
  const u=Math.hypot(grav[0],grav[1]);if(u>3.2){const t=wrap(Math.atan2(-grav[0],grav[1])+A);m.lean=wrap(m.lean+wrap(t-m.lean)*.35)}else m.lean*=.96}}
// 直接在點擊當下呼叫（iPhone 規定）
m.ask=()=>{const go=()=>{if(!bound){bound=true;addEventListener('devicemotion',ev)}};try{const D=window.DeviceMotionEvent;if(D?.requestPermission)return D.requestPermission().then(v=>{v==='granted'&&go()}).catch(()=>{});go()}catch{}return Promise.resolve()};
const n=24,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d',{willReadFrequently:true});let pv=null,pt=0;
m.flow=(video,t)=>{if(t-last<1200)return;m.on=false;if(t-pt<55||!video.videoWidth)return;x.drawImage(video,0,0,n,n);const d=x.getImageData(0,0,n,n).data,g=new Float32Array(n*n);for(let i=0;i<n*n;i++)g[i]=d[i*4]+d[i*4+1]+d[i*4+2];
 if(pv){let b=1e15,bx=0,by=0;for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){let s=(Math.abs(dx)+Math.abs(dy))*500;for(let j=5;j<n-5;j+=1)for(let i=5;i<n-5;i+=1)s+=Math.abs(g[j*n+i]-pv[(j-dy)*n+i-dx]);if(s<b){b=s;bx=dx;by=dy}}const dt=Math.max(.05,(t-pt)/1000);m.yaw+=(bx/n*1.05/dt-m.yaw)*.5;m.pitch+=(by/n*.75/dt-m.pitch)*.5;m.roll*=.5;m.lean*=.9}pv=g;pt=t};
return m})();
