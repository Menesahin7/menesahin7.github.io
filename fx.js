/* 3D sahneler: açılıştaki ağ küresi ve Zero Trust kartındaki parçalanma animasyonu.
   WebGL yoksa false döner, sayfa 2D ağ çizimine geri düşer. */
(function(){
const ACC=new THREE.Color('#5fd4a8'),INK=new THREE.Color('#e4ebe9'),SOFT=new THREE.Color('#8c9c99');
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,cl=x=>Math.max(0,Math.min(1,x)),seg=(t,a,b)=>cl((t-a)/(b-a));

function ok(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch{return false}}

/* Ortak döngü: her sahne yalnızca görünürken ve sekme açıkken çizilir. */
function stage(canvas,setup){
  const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  r.setClearColor(0,0);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,.1,100);
  const S={r,scene,cam,canvas,vis:true,t:0};
  const tick=setup(S);
  function size(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;r.setPixelRatio(Math.min(devicePixelRatio||1,w<700?1.5:2));r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();S.w=w;S.h=h;S.onSize&&S.onSize()}
  new ResizeObserver(size).observe(canvas);size();
  new IntersectionObserver(es=>{S.vis=es[0].isIntersecting}).observe(canvas);
  let last=performance.now();
  function loop(now){requestAnimationFrame(loop);if(!S.vis||document.hidden){last=now;return}const dt=Math.min(.05,(now-last)/1000);last=now;S.t+=dt;tick(dt,S.t);r.render(scene,cam)}
  if(RM){tick(0,4.2);r.render(scene,cam);S.redraw=()=>r.render(scene,cam)}else requestAnimationFrame(loop);
  S.at=t=>{tick(0,t);r.render(scene,cam)};(window.FX_STAGES=window.FX_STAGES||[]).push(S);
  return S;
}

/* Yumuşak, kenarı silik nokta: arka yüzdeki noktalar sönükleşir. */
function dots(pos,col,size,fadeBack){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setAttribute('size',new THREE.Float32BufferAttribute(size,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{uPix:{value:Math.min(devicePixelRatio||1,2)},uBack:{value:fadeBack?1:0},uA:{value:1}},
    vertexShader:`attribute float size;attribute vec3 color;uniform float uPix,uBack;varying vec3 vC;varying float vA;
      void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vec3 c=(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz;
      float f=normalize(mv.xyz-c).z;vA=mix(1.,.18+.82*smoothstep(-.35,.55,f),uBack);vC=color;
      gl_PointSize=size*uPix*(15./-mv.z);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform float uA;varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);
      float a=smoothstep(.5,.0,d);a=a*a;gl_FragColor=vec4(vC,a*vA*uA);}`});
  return new THREE.Points(g,m);
}

/* ───────── Açılış: eşler arası ağ küresi ───────── */
function globe(canvas,data){
  return stage(canvas,S=>{
    const{scene,cam}=S;cam.position.set(0,0,13);
    const G=new THREE.Group();scene.add(G);
    const R=2,N=260,P=[],pos=[],col=[],size=[];
    for(let i=0;i<N;i++){const y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),a=i*2.399963;const v=new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r).multiplyScalar(R);
      v.x+=(Math.random()-.5)*.08;v.y+=(Math.random()-.5)*.08;v.z+=(Math.random()-.5)*.08;P.push(v)}
    // projeler küreye eşit aralıkla yerleşir; teknolojiler, kullanıldıkları projelerin arasına düşer
    const projs=(data&&data.projects)||[],used=new Set(),hubP=[],techs=[],tIdx={};
    const near=v=>{let b=-1,bd=1e9;P.forEach((p,j)=>{if(used.has(j))return;const d=p.distanceToSquared(v);if(d<bd){bd=d;b=j}});used.add(b);return b};
    projs.forEach((p,k)=>{const j=Math.floor((k+.5)*N/projs.length);used.add(j);hubP.push(j)});
    projs.forEach((p,k)=>p.techs.forEach(n=>{const key=n.toLowerCase();if(!(key in tIdx)){tIdx[key]=techs.length;techs.push({name:n,of:[]})}techs[tIdx[key]].of.push(k)}));
    techs.forEach(tc=>{const c=new THREE.Vector3();tc.of.forEach(k=>c.add(P[hubP[k]]));c.normalize().add(new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(tc.of.length>1?.25:.9)).normalize().multiplyScalar(R);tc.j=near(c)});
    const isHub=new Set(hubP),isTech=new Set(techs.map(t=>t.j));
    P.forEach((v,i)=>{pos.push(v.x,v.y,v.z);const c=isHub.has(i)?ACC:isTech.has(i)?INK:SOFT;col.push(c.r,c.g,c.b);size.push(isHub.has(i)?7:isTech.has(i)?3.4:2.2)});
    G.add(dots(pos,col,size,true));
    // her düğümü en yakın komşularına bağla
    const ep=[];for(let i=0;i<N;i++){const d=P.map((p,j)=>[p.distanceToSquared(P[i]),j]).sort((a,b)=>a[0]-b[0]);for(let k=1;k<=2;k++){const j=d[k][1];if(j>i)ep.push(P[i].x,P[i].y,P[i].z,P[j].x,P[j].y,P[j].z)}}
    const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.Float32BufferAttribute(ep,3));
    G.add(new THREE.LineSegments(eg,new THREE.LineBasicMaterial({color:ACC,transparent:true,opacity:.11,depthWrite:false})));
    // iç çekirdek: sönük tel kafes
    const core=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(R*.55,1)),new THREE.LineBasicMaterial({color:ACC,transparent:true,opacity:.07}));G.add(core);
    // yörünge halkaları ve üzerlerinde dolaşan uydular
    const rings=[];for(const[rad,tx,tz,sp]of[[2.75,1.15,.3,.35],[3.15,1.4,-.5,-.22]]){const pts=[];for(let i=0;i<=160;i++){const a=i/160*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(a)*rad,0,Math.sin(a)*rad))}
      const ring=new THREE.Group();ring.rotation.set(tx,0,tz);ring.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:INK,transparent:true,opacity:.08})));
      const sat=dots([rad,0,0],[ACC.r,ACC.g,ACC.b],[6],false);ring.add(sat);scene.add(ring);rings.push({ring,sat,rad,sp,a:Math.random()*6})}
    // hafif ışıma
    const cv=document.createElement('canvas');cv.width=cv.height=128;const cx=cv.getContext('2d'),gr=cx.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(95,212,168,.10)');gr.addColorStop(1,'rgba(95,212,168,0)');cx.fillStyle=gr;cx.fillRect(0,0,128,128);
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));glow.scale.setScalar(R*3.2);scene.add(glow);
    // projeden teknolojiye yay çizen paketler
    const PAIRS=[];projs.forEach((p,k)=>p.techs.forEach(n=>PAIRS.push([k,tIdx[n.toLowerCase()]])));
    let focus=-1;const ARCS=[],M=56,tGlow=techs.map(()=>0);
    const arcMat=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uH:{value:0},uC:{value:ACC}},
      vertexShader:`attribute float t;varying float vT;void main(){vT=t;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float uH;uniform vec3 uC;varying float vT;void main(){float a=smoothstep(uH-.45,uH,vT)*step(vT,uH)*(1.-smoothstep(1.15,1.55,uH));gl_FragColor=vec4(uC,a*.9);}`});
    function newArc(o,wait){if(!PAIRS.length)return;const pool=focus>=0?PAIRS.filter(q=>q[0]===focus):PAIRS,q=pool[Math.random()*pool.length|0],a=P[hubP[q[0]]],b=P[techs[q[1]].j];
      const pts=[],ts=[],ang=a.angleTo(b),h=.18+ang*.22;for(let i=0;i<M;i++){const t=i/(M-1),v=a.clone().normalize().lerp(b.clone().normalize(),t).normalize().multiplyScalar(R*(1+h*Math.sin(Math.PI*t)));pts.push(v.x,v.y,v.z);ts.push(t)}
      o.geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));o.geo.setAttribute('t',new THREE.Float32BufferAttribute(ts,1));o.geo.computeBoundingSphere();o.pts=pts;o.p=0;o.sp=.45+Math.random()*.3;o.wait=wait!=null?wait:Math.random()*1.5;o.tech=q[1];o.hit=false}
    for(let i=0;i<7;i++){const geo=new THREE.BufferGeometry(),mat=arcMat(),line=new THREE.Line(geo,mat),head=dots([0,0,0],[1,1,1],[5],false);G.add(line,head);const o={geo,mat,head};newArc(o);o.p=Math.random();ARCS.push(o)}
    // etiketler: projeler tıklanabilir, teknolojiler paket vardığında belirir
    const host=canvas.parentElement,box=document.createElement('div');box.className='g-l';box.setAttribute('aria-hidden','true');host.appendChild(box);
    const pL=projs.map((p,k)=>{const a=document.createElement('a');a.href=p.href;a.tabIndex=-1;a.textContent=p.name;
      a.addEventListener('pointerenter',()=>{focus=k;ARCS.forEach((o,i)=>newArc(o,i*.12));RM&&S.at&&S.at(4.2)});
      a.addEventListener('pointerleave',()=>{if(focus===k){focus=-1;RM&&S.at&&S.at(4.2)}});box.appendChild(a);return a});
    const tL=techs.map(tc=>{const s=document.createElement('span');s.textContent=tc.name.toLowerCase();box.appendChild(s);return s});
    S.setNames=names=>names.forEach((n,k)=>{if(pL[k]){pL[k].textContent=n;pL[k]._w=null}});
    const wp=new THREE.Vector3(),gc=new THREE.Vector3();
    function place(el,j,op){wp.copy(P[j]).applyMatrix4(G.matrixWorld);const f=wp.clone().sub(gc).normalize().z,o=op*cl((f+.05)/.45);
      wp.project(cam);const x=(wp.x+1)/2*S.w,y=(1-wp.y)/2*S.h;if(el._w==null)el._w=el.offsetWidth;const flip=x+el._w+24>S.w;el.classList.toggle('l',flip);el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${flip?' translateX(-100%)':''}`;el.style.opacity=o.toFixed(3);el.style.visibility=o<.03?'hidden':'visible';el.style.zIndex=f>0?2:1}
    // sürükleyerek çevir, fareyle hafifçe eğ
    let vy=0,drag=null,tx=0,ty=0,rx=0,nar=false;
    host.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();tx=((e.clientY-r.top)/r.height-.5)*.35;ty=((e.clientX-r.left)/r.width-.5)*.5;if(drag){vy=(e.clientX-drag)*.004;drag=e.clientX}});
    canvas.addEventListener('pointerdown',e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)});
    canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);
    S.onSize=()=>{nar=S.w<760;const hw=Math.tan(cam.fov*Math.PI/360)*cam.position.z*cam.aspect;G.position.set(nar?hw*.55:hw*.5,nar?2.2:-.1,0);G.scale.setScalar(nar?.8:1);glow.position.copy(G.position);for(const k of rings)k.ring.position.copy(G.position),k.ring.scale.setScalar(nar?.82:1);canvas.style.opacity=nar?.55:1;box.hidden=nar};
    return(dt,t)=>{
      const sc=Math.min(1,scrollY/innerHeight),slow=focus>=0?.35:1;
      G.rotation.y+=(dt*(.09+sc*.5)+vy)*slow;vy*=.93;rx+=(tx-rx)*.05;G.rotation.x=rx+.18;G.rotation.z=ty*.15;
      core.rotation.y-=dt*.12;core.rotation.x+=dt*.05;
      for(const k of rings){k.a+=dt*k.sp;const p=k.sat.geometry.attributes.position;p.setXYZ(0,Math.cos(k.a)*k.rad,0,Math.sin(k.a)*k.rad);p.needsUpdate=true;k.ring.rotation.y+=dt*.04}
      for(const o of ARCS){if(o.wait>0){o.wait-=dt;o.mat.uniforms.uH.value=0;o.head.visible=false;continue}o.p+=dt*o.sp;const h=o.p*1.15;o.mat.uniforms.uH.value=h;
        if(h>=1&&!o.hit){o.hit=true;tGlow[o.tech]=1}
        const i=Math.min(M-1,Math.floor(Math.min(1,h)*(M-1)));o.head.visible=h<1.02;const hp=o.head.geometry.attributes.position;hp.setXYZ(0,o.pts[i*3],o.pts[i*3+1],o.pts[i*3+2]);hp.needsUpdate=true;if(h>1.6)newArc(o)}
      if(RM)for(const o of ARCS){o.mat.uniforms.uH.value=1;o.head.visible=false}
      if(nar||!S.w)return;
      G.updateMatrixWorld();gc.setFromMatrixPosition(G.matrixWorld);
      pL.forEach((el,k)=>{el.classList.toggle('on',focus===k);place(el,hubP[k],focus<0||focus===k?1:.35)});
      techs.forEach((tc,i)=>{tGlow[i]=Math.max(0,tGlow[i]-dt*.45);const mine=focus>=0&&tc.of.includes(focus);place(tL[i],tc.j,Math.max(RM&&focus<0?.55:0,mine?.95:tGlow[i]*(focus>=0?.3:.85)))});
    };
  });
}

/* ───────── Zero Trust: dosya → 3 parça → şifrele → eşlere dağıt → geri birleştir ───────── */
function chunks(canvas,onPhase){
  return stage(canvas,S=>{
    const{scene,cam}=S;S.onSize=()=>{const tn=Math.tan(cam.fov*Math.PI/360),z=Math.max(3.75/(tn*cam.aspect),3.9/tn);cam.position.set(0,z*(cam.aspect<1?.5:.36),z);cam.lookAt(0,.1,0)};
    const W=new THREE.Group();scene.add(W);
    // eşler: halka üzerinde altı düğüm
    const NP=6,RAD=3,peers=[];
    const ringPts=[];for(let i=0;i<NP;i++){const a=i/NP*Math.PI*2+Math.PI/6;ringPts.push(new THREE.Vector3(Math.cos(a)*RAD,-.6,Math.sin(a)*RAD))}
    const lp=[];for(let i=0;i<NP;i++)for(let j=i+1;j<NP;j++){if(j-i===1||j-i===NP-1||j-i===3){const a=ringPts[i],b=ringPts[j];lp.push(a.x,a.y,a.z,b.x,b.y,b.z)}}
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));
    W.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:ACC,transparent:true,opacity:.16})));
    const octG=new THREE.EdgesGeometry(new THREE.OctahedronGeometry(.26));
    for(const p of ringPts){const m=new THREE.LineSegments(octG,new THREE.LineBasicMaterial({color:SOFT,transparent:true,opacity:.75}));m.position.copy(p);W.add(m);peers.push(m)}
    W.add(dots(ringPts.flatMap(p=>[p.x,p.y,p.z]),ringPts.flatMap(()=>[ACC.r,ACC.g,ACC.b]),ringPts.map(()=>3),false));
    // zemin ızgarası
    const grid=new THREE.PolarGridHelper(4.2,12,5,64,0x1e292e,0x1e292e);grid.position.y=-.62;grid.material.transparent=true;grid.material.opacity=.7;W.add(grid);
    // dosya: üç yatay dilim
    const H=.42,box=new THREE.BoxGeometry(1.15,H,.22),eg=new THREE.EdgesGeometry(box),PC=[];
    const targets=[0,2,4];
    for(let k=0;k<3;k++){const grp=new THREE.Group();
      const fill=new THREE.Mesh(box,new THREE.MeshBasicMaterial({color:ACC,transparent:true,opacity:.05,depthWrite:false}));
      const edge=new THREE.LineSegments(eg,new THREE.LineBasicMaterial({color:INK.clone(),transparent:true,opacity:.9}));
      // "veri satırları": şifrelenince karışan küçük çizgiler
      const rows=[];for(let r=0;r<2;r++){const ln=new THREE.Mesh(new THREE.PlaneGeometry(.75-r*.2,.035),new THREE.MeshBasicMaterial({color:INK,transparent:true,opacity:.55}));ln.position.set(-.08-r*.1,.07-r*.13,.112);grp.add(ln);rows.push(ln)}
      grp.add(fill,edge);W.add(grp);PC.push({grp,fill,edge,rows,home:new THREE.Vector3(0,.55+(1-k)*H,0),peer:ringPts[targets[k]].clone().add(new THREE.Vector3(0,.55,0))})}
    // eşe varınca yayılan halka
    const pulses=targets.map(i=>{const m=new THREE.Mesh(new THREE.RingGeometry(.3,.34,48),new THREE.MeshBasicMaterial({color:ACC,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.copy(ringPts[i]).setY(-.6);W.add(m);return m});
    const T=8.4;let last=-1;
    const PH=[[0,'dosya'],[1.1,'3 parçaya böl'],[1.9,'AES-256-GCM ile şifrele'],[2.7,'eşlere dağıt'],[4.0,'hiçbir eş dosyanın tamamını görmez'],[5.4,'yetkili eş parçaları toplar'],[6.6,'çöz ve birleştir']];
    return(dt,t)=>{
      W.rotation.y=t*.16;
      const u=t%T,split=ease(seg(u,1.1,1.8))-ease(seg(u,7,7.6)),enc=ease(seg(u,1.9,2.5))-ease(seg(u,6.6,7.2)),go=ease(seg(u,2.7,3.9))-ease(seg(u,5.4,6.6));
      const ph=PH.filter(p=>u>=p[0]).length-1;if(ph!==last){last=ph;onPhase&&onPhase(ph)}
      PC.forEach((c,k)=>{const lift=(1-k)*split*.28;
        const a=c.home.clone().add(new THREE.Vector3(0,lift,0)),b=c.peer,p=a.clone().lerp(b,go);p.y+=Math.sin(go*Math.PI)*1.1;c.grp.position.copy(p);
        c.grp.rotation.y=-W.rotation.y*go+Math.sin(t*.8+k)*.05*(1-go);c.grp.scale.setScalar(1-go*.42);
        c.edge.material.color.copy(INK).lerp(ACC,enc);c.fill.material.opacity=.05+enc*.16;
        c.rows.forEach((r,i)=>{r.material.color.copy(INK).lerp(ACC,enc);r.scale.x=1-enc*.5+enc*.5*Math.abs(Math.sin(t*9+i*2+k));r.material.opacity=.55*(1-enc*.3)})});
      const land=seg(u,3.9,4.1)*(1-seg(u,5.3,5.5));
      pulses.forEach((m,i)=>{const q=((u-3.9+i*.15)%1.2)/1.2;m.material.opacity=land*(1-q)*.8;m.scale.setScalar(1+q*1.6)});
      peers.forEach((m,i)=>{const on=targets.includes(i)?land:0;m.material.color.copy(SOFT).lerp(ACC,on);m.scale.setScalar(1+on*.35);m.rotation.y+=dt*(.4+on)})
    };
  });
}

window.FX={ok,globe,chunks};
})();
