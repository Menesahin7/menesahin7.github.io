/* 3B manzara: arazi, balonlar, rota planlayıcı, İHA, kaydırmayla uçuş ve pilot modu. three.js r149 */
(()=>{
const $=s=>document.querySelector(s),cv=$('#world'),flight=$('#flight'),hero=$('#top');
const SMALL=Math.min(innerWidth,innerHeight)<700,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)},mix=(a,b,k)=>a+(b-a)*k;
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let x=Math.imul(s^s>>>15,1|s);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296}}

/* ───── Dünya ölçüleri: 300×300 birim. Duraklar [x,z]; sıra, sayfadaki kartlarla aynı. ───── */
const SIZE=300,ALT=14,STOPS=[[-55,36],[-48,-28],[-8,-56],[56,-22],[46,40]];
const bez=(p,t)=>{const u=1-t;return[0,1].map(i=>u*u*u*p[0][i]+3*u*u*t*p[1][i]+3*u*t*t*p[2][i]+t*t*t*p[3][i])};
const RIVER=[[30,170],[-26,50],[50,-20],[16,-170]],ROAD=[[-170,-6],[-50,-34],[40,40],[170,6]];
const samples=c=>[...Array(61)].map((_,i)=>bez(c,i/60)),rivP=samples(RIVER),roadP=samples(ROAD);
const near=(P,x,z)=>{let m=1e9;for(const p of P){const d=(p[0]-x)**2+(p[1]-z)**2;if(d<m)m=d}return Math.sqrt(m)};
const OUT=STOPS.map(([x,z])=>{const l=Math.hypot(x,z);return[x/l,z/l]}),MARK=STOPS.map(([x,z],i)=>[x+OUT[i][0]*17,z+OUT[i][1]*17]);
/* her yapının yönü: yerel +z rotaya bakar. toW yerel (x,z) noktasını dünyaya çevirir */
const TH=OUT.map(o=>Math.atan2(-o[0],-o[1])),toW=(i,x,z)=>{const c=Math.cos(TH[i]),s=Math.sin(TH[i]);return[MARK[i][0]+x*c+z*s,MARK[i][1]-x*s+z*c]};
const height=(x,z)=>{const r=Math.max(Math.abs(x),Math.abs(z)),k=smooth(88,145,r),dr=near(rivP,x,z),flat=Math.min(...MARK.map(m=>smooth(20,34,Math.hypot(m[0]-x,m[1]-z))));
  const roll=(Math.sin(x*.061+.7)*Math.cos(z*.053+1.9)+.55*Math.sin(x*.13-z*.09+2.4))*1.5*flat;
  const n=.5+.5*Math.sin(x*.052+1.3)*Math.cos(z*.047)+.3*Math.sin(x*.11+z*.08),hill=k?Math.max(0,k*n*15*(z>50?.3:1)):0;
  return (Math.max(roll,-.6)+.6+hill)*smooth(6.5,30,dr)-1.4*(1-smooth(4,7.5,dr))};

/* ───── Tarlaları boya. Ağaçların yerini de döndürür. ───── */
function paint(canvas,px,flat){
  const D=1500,U=D/SIZE,c=canvas.getContext('2d'),R=rng(23),trees=[];canvas.width=canvas.height=px;c.scale(px/D,px/D);
  const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2);
  const longest=p=>{let m=0,r;p.forEach((a,i)=>{const b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>m){m=l;r=[a,b,l]}});return r};
  const cut=(p,o,n)=>{const A=[],B=[];p.forEach((a,i)=>{const b=p[(i+1)%p.length],da=(a[0]-o[0])*n[0]+(a[1]-o[1])*n[1],db=(b[0]-o[0])*n[0]+(b[1]-o[1])*n[1];(da>=0?A:B).push(a);if(da>=0!==db>=0){const k=da/(da-db),q=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];A.push(q);B.push(q)}});return[A,B]};
  const out=[],split=(p,n)=>{const ar=area(p);if(n>11||ar<9500*(.7+R()*1.5)||p.length<3){out.push(p);return}const[a,b]=longest(p),k=.34+R()*.32,g=Math.atan2(b[1]-a[1],b[0]-a[0])+(R()-.5)*.34;cut(p,[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k],[Math.cos(g),Math.sin(g)]).forEach(q=>split(q,n+1))};
  const s=D*.88,ro=-.24;split([[-s,-s],[s,-s],[s,s],[-s,s]].map(([x,y])=>[D/2+x*Math.cos(ro)-y*Math.sin(ro),D/2+x*Math.sin(ro)+y*Math.cos(ro)]),0);
  const pal=['#dcb24e','#c99d3f','#e4c56e','#d6a945','#bf9244','#7f9a46','#5d8240','#98ab57','#9a7350','#7f5d43','#c9b57c','#8f7bbd'];
  const poly=p=>{c.beginPath();p.forEach((q,i)=>c[i?'lineTo':'moveTo'](...q));c.closePath()};
  const inside=(p,x,y)=>{let g=0;return p.every((a,i)=>{const b=p[(i+1)%p.length],k=Math.sign((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]));if(!g)g=k;return k===g})};
  const tree=(x,y,r,bank)=>{const X=x/U-150,Z=y/U-150,dr=near(rivP,X,Z);if(dr<(bank?6.6:8)||near(roadP,X,Z)<3||MARK.some(m=>Math.hypot(m[0]-X,m[1]-Z)<23))return;
    c.fillStyle='rgba(20,40,20,.34)';c.beginPath();c.ellipse(x+r*.8,y-r*.8,r*1.3,r*.85,-.8,0,7);c.fill();
    if(flat){c.fillStyle='#2b6238';c.beginPath();c.arc(x,y,r,0,7);c.fill()}else trees.push([X,Z,r/U])};
  let last=-1;const hedges=[],orch=[];
  for(const p of out){
    let i;do i=R()*pal.length|0;while(i===last||(i===11&&R()<.5));last=i;
    const[a,b]=longest(p),g=Math.atan2(b[1]-a[1],b[0]-a[0]),mx=p.reduce((q,v)=>q+v[0],0)/p.length,my=p.reduce((q,v)=>q+v[1],0)/p.length,big=Math.sqrt(area(p)),kind=R(),m=big*2.2;
    c.save();poly(p);c.clip();c.fillStyle=pal[i];c.fill();c.translate(mx,my);c.rotate(g);
    if(kind<.12&&big>80){c.fillStyle='#4f8a3c';const r=big*.43;c.beginPath();c.arc(0,0,r,0,7);c.fill();c.fillStyle='#7fa33a';c.beginPath();c.moveTo(0,0);c.arc(0,0,r,.4,2.3);c.fill();c.strokeStyle='rgba(255,255,255,.22)';for(let q=r;q>6;q-=8){c.beginPath();c.arc(0,0,q,0,7);c.stroke()}}
    else if(kind<.24)orch.push([p,g,mx,my,big]);
    else{const st=kind<.6?6:10;c.fillStyle='rgba(70,40,10,.11)';for(let y=-m;y<m;y+=st)c.fillRect(-m,y,2*m,st*.42);if(kind>.8){c.fillStyle='rgba(255,250,220,.16)';for(let y=-m;y<m;y+=46)c.fillRect(-m,y,2*m,15)}}
    /* tarlanın içinde renk dalgalanması: ıslak, kuru ve seyrek yerler */
    for(let k=0;k<5;k++){const x=(R()-.5)*big*1.6,y=(R()-.5)*big*1.6,r=big*(.25+R()*.5),gr=c.createRadialGradient(x,y,0,x,y,r),d=R()<.5;gr.addColorStop(0,d?'rgba(60,45,20,.16)':'rgba(255,245,210,.14)');gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr;c.fillRect(x-r,y-r,2*r,2*r)}
    c.restore();poly(p);c.strokeStyle='rgba(78,62,34,.42)';c.lineWidth=2.2;c.stroke();if(R()<.3)hedges.push([a,b]);
  }
  /* toprak ve ot dokusu: tüm yüzeye ince benekler */
  {const n=document.createElement('canvas');n.width=n.height=192;const g=n.getContext('2d'),q=rng(5),im=g.createImageData(192,192);for(let i=0;i<im.data.length;i+=4){const v=q()*255;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=46}g.putImageData(im,0,0);
   c.save();c.globalCompositeOperation='overlay';c.fillStyle=c.createPattern(n,'repeat');c.fillRect(0,0,D,D);c.restore();
   for(let k=0;k<70;k++){const x=R()*D,y=R()*D,r=60+R()*200,gr=c.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,R()<.5?'rgba(40,50,20,.10)':'rgba(255,240,200,.09)');gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr;c.fillRect(x-r,y-r,2*r,2*r)}}
  for(const[p,g,mx,my,big]of orch)for(let y=-big*1.3;y<big*1.3;y+=19)for(let x=-big*1.3;x<big*1.3;x+=19){const X=mx+x*Math.cos(g)-y*Math.sin(g),Y=my+x*Math.sin(g)+y*Math.cos(g);if(inside(p,X,Y))tree(X,Y,5)}
  for(const[a,b]of hedges){const l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let q=8;q<l-8;q+=12+R()*10)tree(a[0]+(b[0]-a[0])*q/l+R()*3,a[1]+(b[1]-a[1])*q/l+R()*3,5+R()*4)}
  const line=(P,w,col)=>{c.lineCap='round';c.lineJoin='round';c.lineWidth=w;c.strokeStyle=col;c.beginPath();P.forEach((p,i)=>c[i?'lineTo':'moveTo']((p[0]+150)*U,(p[1]+150)*U));c.stroke()};
  /* nehir: kumlu kıyı, sazlık, derin ve sığ su */
  line(rivP,84,'rgba(106,128,62,.55)');line(rivP,70,'#cdb98a');line(rivP,56,'#2c6f6e');line(rivP,44,'#1f8a90');line(rivP.map(p=>[p[0]-1.2,p[1]]),10,'#4fb0b2');
  for(const p of rivP)for(let k=0;k<5;k++){const a=R()*6.28,r=6.8+R()*1.6,X=p[0]+Math.cos(a)*r,Z=p[1]+Math.sin(a)*r;if(R()<.6)tree((X+150)*U,(Z+150)*U,3+R()*3,1)}
  line(roadP,19,'#d9cfb4');line(roadP,13,'#5f5c55');c.setLineDash([9,10]);line(roadP,1.5,'#f3eee0');c.setLineDash([]);
  /* duraklardaki yerlerin zemini (yerel birimlerle çizilir) */
  const site=(i,f)=>{c.save();c.translate((MARK[i][0]+150)*U,(MARK[i][1]+150)*U);const k=Math.cos(TH[i]),s=Math.sin(TH[i]);c.transform(k,-s,s,k,0,0);c.scale(U,U);f();c.restore()};
  const rr=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const lineL=(P,w,col,dash)=>{c.lineWidth=w;c.strokeStyle=col;c.setLineDash(dash||[]);c.beginPath();P.forEach((p,i)=>c[i?'lineTo':'moveTo'](...p));c.stroke();c.setLineDash([])};
  site(0,()=>{ // Bilkent: çim, yürüyüş yolları, meydan
    c.fillStyle='#6f9a45';c.beginPath();c.ellipse(0,0,23,19,0,0,7);c.fill();rr(-15,-9,30,12,'#cdbf9c');rr(-8,2,16,10,'#e1d6bb');
    lineL([[0,12],[0,21]],3.4,'#e1d6bb');lineL([[-21,10],[21,10]],2.2,'#d8ccae');lineL([[-16,-12],[-21,6]],1.6,'#d8ccae');lineL([[16,-12],[21,6]],1.6,'#d8ccae');
    for(let x=-7;x<8;x+=1.6)lineL([[x,2],[x,12]],.12,'rgba(120,100,70,.5)')});
  site(1,()=>{ // AutoDidactic: otopark
    rr(-18,-11,36,23,'#b9b3a4');rr(-16,1,32,10,'#55534f');for(let x=-15;x<=15;x+=2.6){lineL([[x,1.4],[x,4.6]],.16,'#f3eee0');lineL([[x,7.4],[x,10.6]],.16,'#f3eee0')}
    lineL([[-16,6],[16,6]],.2,'#f4c430',[1,1]);lineL([[0,11],[0,21]],5,'#55534f')});
  site(2,()=>{ // Ms Spektral: tepe, çakıl yol
    const gr=c.createRadialGradient(0,0,2,0,0,20);gr.addColorStop(0,'#9b927f');gr.addColorStop(.6,'#8a8a64');gr.addColorStop(1,'rgba(120,130,80,0)');c.fillStyle=gr;c.beginPath();c.arc(0,0,20,0,7);c.fill();
    c.lineCap='round';lineL([[9,3],[12,10],[6,22]],2.4,'#bfb397')});
  site(3,()=>{ // TEI: apron ve taksi yolu
    rr(-19,-12,38,24,'#c9c6bc');rr(-19,1,38,11,'#a9a69c');lineL([[-19,6.5],[19,6.5]],.3,'#f4c430');lineL([[4,6.5],[4,12]],.3,'#f4c430');
    for(let x=-18;x<19;x+=4)lineL([[x,-12],[x,12]],.08,'rgba(80,80,70,.35)');rr(-30,13,60,6,'#7c7a74');lineL([[-28,16],[28,16]],.3,'#f3eee0',[2,2])});
  site(4,()=>{ // BİLGEM: kampüs
    c.fillStyle='#759c48';c.beginPath();c.ellipse(0,0,23,18,0,0,7);c.fill();rr(-14,-9,28,11,'#cfc8b6');rr(-17,3,12,8,'#55534f');for(let x=-16.5;x<-5;x+=2.4)lineL([[x,3.4],[x,6]],.15,'#f3eee0');
    lineL([[2,3],[2,20]],2.6,'#d8ccae');lineL([[2,9],[16,9]],1.6,'#d8ccae')});
  return trees;
}

/* ───── three.js yoksa: aynı tarlaların kuşbakışı resmi ───── */
let gl=null;
try{if(window.THREE)gl=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch{}
if(!gl){const p=document.createElement('canvas');p.className='flat';paint(p,1500,true);cv.replaceWith(p);document.body.classList.add('no3d');return}

const T=THREE,col=h=>new T.Color(h).convertSRGBToLinear();
gl.outputEncoding=T.sRGBEncoding;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;gl.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.5,1400);scene.fog=new T.Fog(0xffffff,130,560);
const mat=(c,o)=>new T.MeshLambertMaterial({color:col(c),...o}),mats={},M=c=>mats[c]??=mat(c,{flatShading:true});
const add=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,typeof m==='string'?M(m):m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o};
const box=(a,b,c)=>new T.BoxGeometry(a,b,c),cyl=(a,b,h,n=16)=>new T.CylinderGeometry(a,b,h,n);
const inst=(g,m,list,shadow,par=scene)=>{const o=new T.InstancedMesh(g,m,list.length),d=new T.Object3D;list.forEach((l,i)=>{d.position.set(...l.p);d.rotation.set(0,l.r||0,0);Array.isArray(l.s)?d.scale.set(...l.s):d.scale.setScalar(l.s);d.updateMatrix();o.setMatrixAt(i,d.matrix);if(l.c)o.setColorAt(i,col(l.c))});o.castShadow=!!shadow;o.receiveShadow=true;o.frustumCulled=false;par.add(o);return o};
const R=rng(7),glow=[];

/* ışık ve gökyüzü */
const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight(),SUN=new T.Vector3(-.5,.66,.56).normalize();
sun.castShadow=true;sun.shadow.mapSize.setScalar(SMALL?1024:2048);Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:10,far:420});sun.shadow.bias=-.0006;sun.shadow.normalBias=.25;scene.add(hemi,sun,sun.target);
const skyU={top:{value:new T.Color},mid:{value:new T.Color},orb:{value:new T.Color},dir:{value:new T.Vector3(.34,.2,-.92).normalize()}};
const sky=new T.Mesh(new T.SphereGeometry(900,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:skyU,
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 d;uniform vec3 top,mid,orb,dir;void main(){vec3 n=normalize(d);vec3 c=mix(mid,top,smoothstep(0.,.34,n.y));float a=dot(n,dir);c=mix(c,orb,smoothstep(.93,1.,a)*.4);c=mix(c,orb,smoothstep(.9968,.9972,a));gl_FragColor=vec4(c,1.);}'}));
sky.renderOrder=-2;scene.add(sky);
const starG=new T.BufferGeometry;starG.setAttribute('position',new T.Float32BufferAttribute([...Array(700)].flatMap(()=>{const a=R()*6.283,y=.06+R()*.9,r=Math.sqrt(1-y*y);return[850*r*Math.cos(a),850*y,850*r*Math.sin(a)]}),3));
const stars=new T.Points(starG,new T.PointsMaterial({color:0xfff3d0,size:2.2,sizeAttenuation:false,fog:false,transparent:true,opacity:.8}));scene.add(stars);

/* arazi */
const tex=document.createElement('canvas'),trees=paint(tex,Math.min(SMALL?2048:4096,gl.capabilities.maxTextureSize)),map=new T.CanvasTexture(tex);
map.encoding=T.sRGBEncoding;map.anisotropy=Math.min(12,gl.capabilities.getMaxAnisotropy());
const gg=new T.PlaneGeometry(SIZE,SIZE,110,110).rotateX(-Math.PI/2);{const p=gg.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,height(p.getX(i),p.getZ(i)));gg.computeVertexNormals()}
const groundM=new T.MeshLambertMaterial({map}),ground=new T.Mesh(gg,groundM);ground.receiveShadow=true;scene.add(ground);
const far=new T.Mesh(new T.CircleGeometry(900,48).rotateX(-Math.PI/2),mat('#c2a964'));far.position.y=-.6;scene.add(far);
/* nehir suyu: kıvrılan şerit, güneşte parlayan dalga dokusu */
const water=(()=>{const N=220,P=[...Array(N+1)].map((_,i)=>bez(RIVER,i/N)),v=[],uv=[],ix=[];let L=0;
  P.forEach((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(N,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*6.6,nz=dx/l*6.6;if(i)L+=Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1]);
    v.push(p[0]+nx,-.25,p[1]+nz,p[0]-nx,-.25,p[1]-nz);uv.push(0,L/13,1,L/13);if(i){const k=i*2;ix.push(k-2,k,k-1,k-1,k,k+1)}});
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  const S=128,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),im=x.createImageData(S,S),hf=(i,j)=>Math.sin(i/S*6.283*3+Math.sin(j/S*6.283*2)*1.4)*.6+Math.sin(j/S*6.283*7+i/S*6.283)*.35+Math.sin((i+j)/S*6.283*5)*.2;
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const dx=hf(i+1,j)-hf(i-1,j),dy=hf(i,j+1)-hf(i,j-1),k=(j*S+i)*4;im.data[k]=128-dx*90;im.data[k+1]=128-dy*90;im.data[k+2]=255;im.data[k+3]=255}x.putImageData(im,0,0);
  const nm=new T.CanvasTexture(c);nm.wrapS=nm.wrapT=T.RepeatWrapping;
  const m=new T.MeshPhongMaterial({color:col('#1d7f86'),specular:col('#fff4d6'),shininess:70,normalMap:nm,normalScale:new T.Vector2(.55,.55),transparent:true,opacity:.92});
  const o=new T.Mesh(g,m);o.receiveShadow=true;scene.add(o);return nm})();
/* sırtlar ve karlı dağ */
const peak=(x,z,r,h,base,snow,seed)=>{const g=new T.ConeGeometry(r,h,14,7),p=g.attributes.position,c=[],q=rng(seed),jit={};for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>+v.toFixed(1)+0).join();const j=jit[k]??=.82+q()*.36,y=p.getY(i)/h+.5;p.setX(i,p.getX(i)*j);p.setZ(i,p.getZ(i)*j);if(y>.02&&y<.98)p.setY(i,p.getY(i)+(j-1)*h*.22)}
  const n=g.toNonIndexed(),w=n.attributes.position;for(let i=0;i<w.count;i+=3){const y=(w.getY(i)+w.getY(i+1)+w.getY(i+2))/3/h+.5+(q()-.5)*.08,v=.9+q()*.2,k=col(y>snow?'#fbfaf4':y<.22?'#6e7c48':y<.34?'#7f7a56':base).multiplyScalar(y>snow?1:v);for(let j=0;j<3;j++)c.push(k.r,k.g,k.b)}n.setAttribute('color',new T.Float32BufferAttribute(c,3));
  const o=new T.Mesh(n,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));o.position.set(x,h/2-3,z);scene.add(o)};
peak(95,-330,150,92,'#857a84',.56,3);
[[-210,-260,90,40],[-110,-320,110,46],[-20,-300,80,28],[210,-280,90,38],[300,-190,90,42],[-300,-150,100,44],[-320,0,90,36],[330,-40,90,34],[-300,150,90,30],[310,130,90,30],[0,330,120,34],[-160,300,110,36],[170,310,110,36]].forEach((a,i)=>peak(...a,i%2?'#93806a':'#86766a',i%3?2:.8,i+11));
/* ağaçlar, köy, peribacaları, bulutlar */
{const cap=SMALL?1300:2600,step=Math.max(1,trees.length/cap),L=[];for(let i=0;i<trees.length;i+=step)L.push(trees[i|0]);
 const q=rng(31);for(let i=0;i<(SMALL?500:1100);i++){const x=(q()-.5)*296,z=(q()-.5)*296,h=height(x,z);if(h>2.2&&near(rivP,x,z)>9&&q()<.85)L.push([x,z,.9+q()*.9,1])}
 const D=L.filter(t=>!t[3]),C=L.filter(t=>t[3]),G=['#2f6b3a','#3d7a3c','#4f8a3c','#5b8f3a','#3f6f33'];
 inst(new T.IcosahedronGeometry(1,1),mat('#fff',{flatShading:true}),D.map(([x,z,r])=>({p:[x,height(x,z)+r*1.45,z],s:[r*1.15,r*1.3,r*1.15],r:x,c:G[Math.abs(x*7+z*3|0)%5]})),1);
 inst(cyl(.12,.18,1,5),mat('#5a4030'),D.map(([x,z,r])=>({p:[x,height(x,z)+r*.35,z],s:[r,r*.8,r]})));
 inst(new T.ConeGeometry(1,1,7),mat('#fff',{flatShading:true}),C.map(([x,z,r])=>({p:[x,height(x,z)+r*1.6,z],s:[r*1.1,r*3.6,r*1.1],r:z,c:['#2c5a35','#35643a','#264f31'][Math.abs(z*5|0)%3]})),1)}
const H=[];for(let i=0;i<30;i++){const x=74+(i%6)*6.5+R()*2.5,z=-2+(i/6|0)*6+R()*2.5;if(near(roadP,x,z)>4&&Math.hypot(x-90,z-12)>5.5)H.push([x,z,2.6+R()*1.4,2+R(),R()*.4-.2])}
inst(box(1,1,1),mat('#f4ead0'),H.map(([x,z,w,h,r])=>({p:[x,height(x,z)+h/2,z],s:[w,h,w*.8],r})),1);
inst(cyl(0,.78,1,4).rotateY(Math.PI/4),mat('#c8481f',{flatShading:true}),H.map(([x,z,w,h,r])=>({p:[x,height(x,z)+h+.7,z],s:[w,1.5,w*.85],r})),1);
{ // köy camisi
  const x=90,z=12,y=height(x,z),g=new T.Group;g.position.set(x,y,z);g.rotation.y=.3;scene.add(g);add(g,box(5,3.4,5),'#f1e6cc',0,1.7,0);add(g,cyl(2.3,2.3,.5,16),'#e6d9bb',0,3.6,0);add(g,new T.SphereGeometry(2.3,20,10,0,6.3,0,1.57),'#8fa7aa',0,3.8,0);
  add(g,cyl(.36,.42,9.5,10),'#f6eedb',3.3,4.75,-1.6);add(g,cyl(.62,.62,.35,12),'#e6d9bb',3.3,7.6,-1.6);add(g,new T.ConeGeometry(.42,2.2,10),'#8fa7aa',3.3,10.6,-1.6)}
const win=new T.MeshBasicMaterial({color:col('#ffd36b')}),winI=inst(box(1,1,.1),win,H.map(([x,z,w,h,r])=>({p:[x+Math.sin(r)*w*.41,height(x,z)+h*.5,z+Math.cos(r)*w*.41],s:[.5,.6,1],r})));
const F=[...Array(46)].map(()=>{const a=R()*95-118,z=-88-R()*44;return[a,z,1.6+R()*2.2,7+R()*10]}).filter(f=>near(rivP,f[0],f[1])>9);
inst(cyl(.42,1,1,9),mat('#e9c48a',{flatShading:true}),F.map(([x,z,r,h])=>({p:[x,height(x,z)+h/2-1,z],s:[r,h,r],r:x})),1);
inst(new T.ConeGeometry(1,1,9),mat('#8f5236',{flatShading:true}),F.map(([x,z,r,h])=>({p:[x,height(x,z)+h-.2+r*.35,z],s:[r*.78,r*1.1,r*.78],r:z})),1);
const cloudM=mat('#ffffff',{emissive:col('#ffffff'),emissiveIntensity:.18}),clouds=inst(new T.IcosahedronGeometry(1,2),cloudM,[[-190,52,-230],[-70,66,-260],[70,40,-190],[165,62,-230],[230,46,-120],[-230,44,-90],[10,80,-300]].flatMap(([x,y,z])=>[...Array(6)].map((_,i)=>({p:[x+(i-2.5)*9+R()*4,y+R()*4,z+R()*9],s:[9+R()*7,4+R()*4.5,8+R()*4]}))));

/* balonlar */
const balloonG=()=>{const pts=[[.16,-1.28],[.3,-1.12],[.62,-.72],[.88,-.3],[1,.1],[.96,.42],[.78,.7],[.5,.88],[.2,.97],[0,.98]].map(p=>new T.Vector2(...p));return new T.LatheGeometry(new T.SplineCurve(pts).getPoints(26),32).toNonIndexed()};
const baseG=balloonG(),balM=new T.MeshLambertMaterial({vertexColors:true,emissive:col('#ffd9a0'),emissiveIntensity:0}),basketM=mat('#8f5236'),ropeM=new T.LineBasicMaterial({color:col('#5a3a22')});
balM.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=vColor.rgb;')};
function balloon(r,c){const g=new T.Group,e=baseG.clone(),p=e.attributes.position,cs=c.map(col),a=[];
  for(let i=0;i<p.count;i+=3){let x=0,y=0,z=0;for(let j=0;j<3;j++){x+=p.getX(i+j)/3;y+=p.getY(i+j)/3;z+=p.getZ(i+j)/3}const s=((Math.atan2(z,x)/6.28319+1)*16|0),band=y>-.12&&y<.34,k=cs[c.length>2&&band?2:s%2];for(let j=0;j<3;j++)a.push(k.r,k.g,k.b)}
  e.setAttribute('color',new T.Float32BufferAttribute(a,3));const b=add(g,e,balM);b.receiveShadow=false;add(g,box(.34,.26,.34),basketM,0,-1.78,0);
  const l=[];for(const x of[-.15,.15])for(const z of[-.15,.15])l.push(x*1.1,-1.26,z*1.1,x,-1.65,z);const lg=new T.BufferGeometry;lg.setAttribute('position',new T.Float32BufferAttribute(l,3));g.add(new T.LineSegments(lg,ropeM));g.scale.setScalar(r);scene.add(g);return g}
const B=[{x:-30,z:-50,r:8,c:['#e8511f','#fffdf6']},{x:-6,z:-2,r:10.5,c:['#0f6e78','#f4c430']},{x:60,z:10,r:7.5,c:['#a32f12','#f3d46e','#fffdf6']},{x:12,z:52,r:5.5,c:['#fffdf6','#c8401a','#10302f']}];
B.forEach((b,i)=>{b.y=ALT+6;b.g=balloon(b.r,b.c);b.g.traverse(o=>o.userData.b=b);b.ph=i*1.7});
const sky2=[[34,52,-70,7],[74,44,-110,7],[112,62,-90,8],[56,78,-150,8],[140,40,-160,8],[150,84,-200,9],[20,40,-160,7],[-90,38,-150,7],[60,36,-215,7],[175,52,-60,8],[-200,40,150,8],[-120,42,90,8],[130,48,110,8]].map(([x,y,z,r],i)=>{const g=balloon(r,[['#f4c430','#c8401a'],['#fffdf6','#0f6e78'],['#c8401a','#fffdf6','#10302f'],['#8f7bbd','#fffdf6'],['#2b6238','#f3d46e']][i%5]);g.userData={x,y,z,ph:i*2.1};g.traverse(o=>o.castShadow=false);return g});

/* duraklardaki yerler: her birinin önü (+z) rotaya bakar */
const anim=[],lit=(c,k=1)=>{const m=new T.MeshLambertMaterial({color:col(c),emissive:col(c)});glow.push([m,.25*k,1*k]);return m};
const mark=MARK.map(([x,z],i)=>{const g=new T.Group;g.position.set(x,height(x,z),z);g.rotation.y=TH[i];scene.add(g);return g});
const put=(g,o,x,y,z,ry=0)=>{o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o};
const ctex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;const d=()=>{f(c.getContext('2d'),w,h);t.needsUpdate=true};d();return[t,d]};
const redraw=[],sign=(text,w,h,bg,fg)=>{const[t,d]=ctex(Math.round(w*56),Math.round(h*56),(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);let fs=H*.62;const f=()=>g.font=`800 ${fs}px Archivo,Arial,sans-serif`;f();while(g.measureText(text).width>W*.9&&fs>6){fs--;f()}g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.fillText(text,W/2,H/2+fs*.06)});
  redraw.push(d);const m=new T.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t});glow.push([m,0,.45]);const o=new T.Mesh(new T.PlaneGeometry(w,h),m);return o};
document.fonts?.ready.then(()=>redraw.forEach(d=>d()));
/* pencere dokusu: gündüz cam, gece bazı pencereler yanar */
const windows=(glass,frame,seed,cols=8,rows=8)=>{const mk=night=>ctex(256,256,(g,W,H)=>{const q=rng(seed),cw=W/cols,rh=H/rows;g.fillStyle=night?'#000':frame;g.fillRect(0,0,W,H);for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const on=q()<.45;g.fillStyle=night?(on?'#ffd98a':'#000'):glass;g.fillRect(x*cw+cw*.12,y*rh+rh*.14,cw*.76,rh*.68);if(!night){g.fillStyle='rgba(255,255,255,.22)';g.fillRect(x*cw+cw*.12,y*rh+rh*.14,cw*.76,rh*.2)}}})[0];
  const m=new T.MeshLambertMaterial({map:mk(0),emissive:0xffffff,emissiveMap:mk(1)});glow.push([m,0,.9]);return m};
const cars=(g,list)=>{const C=['#c8401a','#fffdf6','#10302f','#9aa3a0','#0f6e78','#f4c430','#3d3d3d'];inst(box(1.6,.75,3.4),mat('#fff'),list.map(([x,z],i)=>({p:[x,.5,z],c:C[(i*5+3)%C.length]})),1,g);inst(box(1.4,.6,1.7),mat('#2a3a40'),list.map(([x,z])=>({p:[x,1.15,z-.2]})),0,g)};
const people=(g,n,paths,seed)=>{const q=rng(seed),m=new T.InstancedMesh(new T.CapsuleGeometry(.24,.72,3,6),new T.MeshLambertMaterial(),n),d=new T.Object3D,P=[...Array(n)].map(()=>({p:paths[q()*paths.length|0],k:q()*2,v:.025+q()*.03}));
  P.forEach((u,i)=>m.setColorAt(i,col(['#c8401a','#0f6e78','#f4c430','#fffdf6','#10302f','#8f7bbd','#2b6238'][i%7])));m.castShadow=true;m.frustumCulled=false;g.add(m);
  anim.push(t=>{P.forEach((u,i)=>{const k=1-Math.abs((u.k+t*u.v)%2-1),[a,b]=u.p;d.position.set(mix(a[0],b[0],k),.62+Math.abs(Math.sin(t*7+i))*.05,mix(a[1],b[1],k));d.updateMatrix();m.setMatrixAt(i,d.matrix)});m.instanceMatrix.needsUpdate=true});anim[anim.length-1](0)};
const ST=[],trees2=(i,L)=>L.forEach(([x,z,r=1.5])=>ST.push([...toW(i,x,z),r]));
const camera=(g,x,y,z,s)=>{const c=new T.Group;c.position.set(x,y,z);c.scale.setScalar(s);g.add(c);add(c,box(1.5,1.5,3),'#fffdf6',0,0,.2);add(c,box(1.8,.2,3.8),'#e2ddcf',0,.85,.4);add(c,cyl(.58,.58,.6,18).rotateX(1.5708),'#10302f',0,0,1.9);add(c,cyl(.28,.28,.7,12).rotateX(1.5708),lit('#e8511f'),0,0,1.9);anim.push(()=>c.lookAt(drone.position))};

{ // Bilkent: kütüphane, meydan, bayrak, öğrenciler
  const g=mark[0],brick='#b4593a',cream='#efe6d2';
  const[books]=ctex(512,256,(c,W,H)=>{const q=rng(9),C=['#c8401a','#0f6e78','#f4c430','#2b6238','#efe6d2','#8f7bbd','#a32f12','#5dbcc0','#10302f'];c.fillStyle='#3a2a20';c.fillRect(0,0,W,H);
    for(let r=0;r<3;r++){const y0=r*H/3;c.fillStyle='#f6e3b8';c.fillRect(0,y0,W,H/3);for(let s=0;s<3;s++){const y=y0+6+s*25;let x=3;while(x<W-3){const w=3+q()*5,h=15+q()*7;c.fillStyle=C[q()*C.length|0];c.fillRect(x,y+22-h,w,h);x+=w+.7;if(q()<.035)x+=16}c.fillStyle='#6b4a32';c.fillRect(0,y+22,W,3)}}
    c.fillStyle='#ece5d3';for(let x=0;x<=W;x+=64)c.fillRect(x-2,0,4,H);for(let r=0;r<=3;r++)c.fillRect(0,r*H/3-4,W,8)});
  add(g,box(27,.5,14),'#ddd2b8',0,.25,-3.5);add(g,box(22,10.4,8),brick,0,5.4,-4);
  const fac=new T.MeshLambertMaterial({map:books,emissive:0xffffff,emissiveMap:books});glow.push([fac,0,.6]);add(g,new T.PlaneGeometry(18,7.4),fac,0,4.45,.03).castShadow=false;
  add(g,box(23,.8,9),cream,0,11,-4);add(g,box(18.8,.5,.5),cream,0,8.4,.2);put(g,sign('BİLKENT KÜTÜPHANESİ',15,1.5,brick,'#fff4dc'),0,9.55,.04);
  add(g,box(9,.45,4.4),cream,0,3.55,2.2);for(const x of[-4,-1.35,1.35,4])add(g,cyl(.27,.32,3,10),cream,x,2,3.9);add(g,box(11,.5,1.5),'#e6dece',0,.25,4.4);add(g,box(11,.25,1.2),'#e6dece',0,.12,5.6);
  const w=lit('#ffe3a6',.8);for(const s of[-1,1]){add(g,box(6,6.4,7),brick,s*14.2,3.4,-4.5);add(g,box(6.4,.5,7.4),cream,s*14.2,6.8,-4.5);for(const y of[2,4.4])add(g,box(5,.9,.1),w,s*14.2,y,-.95)}
  const[flag]=ctex(192,128,(c,W,H)=>{c.fillStyle='#e30a17';c.fillRect(0,0,W,H);c.fillStyle='#fff';c.beginPath();c.arc(H*.5,H/2,H*.25,0,7);c.fill();c.fillStyle='#e30a17';c.beginPath();c.arc(H*.5625,H/2,H*.2,0,7);c.fill();
    c.fillStyle='#fff';c.beginPath();for(let k=0;k<10;k++){const a=Math.PI+k*Math.PI/5,r=k%2?H*.05:H*.125;c.lineTo(H*.86+Math.cos(a)*r,H/2+Math.sin(a)*r)}c.fill()});
  add(g,cyl(.07,.1,12.5,8),'#dcdcd6',-11,6.25,7);const fg=new T.Group;fg.position.set(-11,11.5,7);g.add(fg);const fl=add(fg,new T.PlaneGeometry(2.7,1.8,8,1),new T.MeshLambertMaterial({map:flag,side:T.DoubleSide}),1.35,0,0);
  {const p=fl.geometry.attributes.position,x0=[...Array(p.count)].map((_,i)=>p.getX(i));anim.push(t=>{fg.rotation.y=Math.sin(t*.7)*.3;for(let i=0;i<p.count;i++){const u=(x0[i]+1.35)/2.7;p.setZ(i,Math.sin(t*5-u*5)*.22*u)}p.needsUpdate=true})}
  people(g,18,[[[-13,8.5],[13,8.5]],[[-12,10.6],[12,10.6]],[[0,6.5],[0,19]],[[-17,-10],[-21,7]],[[17,-10],[21,7]],[[-6,7],[6,12]]],4);
  trees2(0,[[-17,6],[-14.5,10],[17,6],[14.5,10],[-20,-2],[20,-2],[-9,14],[9,14],[-16,14.5],[16,14.5],[-21,-9],[21,-9],[-5,15.5,1.2],[5,15.5,1.2],[-12,-12],[12,-12]]);
}
{ // AutoDidactic: teknoloji ofisi, otopark, İHA'yı izleyen kameralar, izleme ekranları
  const g=mark[1],side=windows('#5d9aa0','#dfe7e4',12,8,9),roof=M('#c9cfcb');
  add(g,box(10,13,8),[side,side,roof,roof,side,side],-5,6.5,-5);add(g,box(10.4,.5,8.4),'#eef1ee',-5,13.2,-5);put(g,sign('AutoDidactic',8.6,1.4,'#10302f','#fffdf6'),-5,11.4,-.97);
  add(g,box(8,5,7),'#f1ece0',6,2.5,-5.5);add(g,box(8.4,.4,7.4),'#d9d3c4',6,5.15,-5.5);add(g,box(7.6,4,.3),'#10302f',6,2.6,-1.85);
  for(let i=0;i<6;i++)add(g,box(2.2,1.5,.08),lit(['#9fd0cc','#f4c430','#e8511f','#f3d46e','#5dbcc0','#fffdf6'][i],.7),6+(i%3-1)*2.45,1.75+(i/3|0)*1.75,-1.66);
  for(const x of[-8.5,-1.5]){add(g,box(.3,1,.3),'#dfe7e4',x,13.9,-1.6);camera(g,x,14.7,-1.4,.55)}
  for(const x of[-15,15]){add(g,cyl(.14,.2,6,8),'#d9d9d4',x,3,11.5);camera(g,x,6.4,11.5,.5)}
  const q=rng(3),L=[];for(const z of[3,9])for(let x=-13.7;x<15;x+=2.6)if(q()<.62)L.push([x,z]);cars(g,L);
  people(g,6,[[[-12,6],[12,6]],[[0,6],[0,-1]]],8);
  trees2(1,[[-18,-2],[18,-1],[-19,6],[19,7],[-17,13],[17,13],[12,-12],[-15,-12],[2,-12,1.2]]);
}
{ // Ms Spektral: fırtınalı tepede 360° kamera kulesi ve test laboratuvarı
  const g=mark[2],hill=add(g,new T.IcosahedronGeometry(7,1),mat('#8d8574',{flatShading:true}),0,-.6,-1);hill.scale.set(1.25,.42,1.15);
  add(g,cyl(1.25,2.3,10.4,8),'#ece6d6',0,7.4,-1);add(g,cyl(3.2,2.2,.9,24),'#10302f',0,12.9,-1);
  const h=new T.Group;h.position.set(0,14.8,-1);g.add(h);add(h,cyl(2.1,2.1,2.8,24),'#fffdf6');add(h,new T.SphereGeometry(2.1,24,10,0,6.3,0,1.57),'#c8401a',0,1.4,0);
  for(let i=0;i<4;i++){const q=new T.Group;q.rotation.y=i*1.5708;h.add(q);add(q,cyl(.85,.85,.8,20).rotateX(1.5708),'#10302f',0,0,2.1);add(q,cyl(.45,.45,.9,16).rotateX(1.5708),lit('#5dbcc0'),0,0,2.15)}
  anim.push(t=>h.rotation.y=t*.7);
  const beam=new T.Mesh(new T.ConeGeometry(4.6,18,24,1,true).translate(0,-9,0).rotateX(-1.5708),new T.MeshBasicMaterial({color:col('#fff3c4'),transparent:true,opacity:.18,side:T.DoubleSide,depthWrite:false}));h.add(beam);
  add(g,box(8,3.6,5),'#f4f1e8',9.5,1.8,4);add(g,box(8.3,.35,5.3),'#cfc9b9',9.5,3.75,4);add(g,box(6.6,.9,.1),lit('#ffe3a6',.8),9.5,1.7,6.55);put(g,sign('Ms Spektral',6.6,.95,'#10302f','#fffdf6'),9.5,3.02,6.53);
  const dish=add(g,new T.SphereGeometry(1.25,18,8,0,6.3,0,1.15),mat('#fffdf6',{side:T.DoubleSide}),11.8,5,3);dish.rotation.x=-1.05;add(g,cyl(.12,.12,1.2,6),'#9aa3a0',11.8,4.3,3);
  inst(box(.16,1.5,.16),mat('#5b5f5c'),[...Array(26)].map((_,k)=>{const a=k/26*6.283;return{p:[Math.cos(a)*11.5,.75,-1+Math.sin(a)*10.5]}}).filter(l=>!(l.p[0]>4&&l.p[2]>2)),1,g);
  const fm=new T.MeshLambertMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:.15,transparent:true,opacity:.4,depthWrite:false});
  [...Array(12)].forEach((_,i)=>{const o=new T.Mesh(new T.IcosahedronGeometry(2.2+R()*2.4,2),fm),a=i/12*6.283,r=7+R()*6,y=2+R()*7;o.scale.y=.55;g.add(o);anim.push(t=>o.position.set(Math.cos(a+t*.06)*r,y+Math.sin(t*.5+i)*.5,-1+Math.sin(a+t*.06)*r))});
  /* fırtına bulutu, yağmur ve şimşek: "zorlu hava" */
  const cm=new T.MeshLambertMaterial({color:col('#6b7580'),emissive:col('#fff3cf'),emissiveIntensity:0,flatShading:true});
  [[-6,24,-3,5],[0,25.5,-2,6],[6,24,-1,5],[-2,23,2,4.5],[3,23.5,-6,4.5],[9,23,-4,3.8],[-9,23,-6,3.6]].forEach(([x,y,z,r])=>{const o=new T.Mesh(new T.IcosahedronGeometry(r,1),cm);o.position.set(x,y,z);o.scale.y=.55;g.add(o)});
  const N=SMALL?160:300,rp=new Float32Array(N*6),rs=[...Array(N)].map(()=>{const a=R()*6.283,r=Math.sqrt(R())*12;return[Math.cos(a)*r,R()*22,-1+Math.sin(a)*r]});
  const rg=new T.BufferGeometry;rg.setAttribute('position',new T.BufferAttribute(rp,3));const rain=new T.LineSegments(rg,new T.LineBasicMaterial({color:col('#d9e8ee'),transparent:true,opacity:.55}));rain.frustumCulled=false;g.add(rain);
  anim.push(t=>{rs.forEach(([x,y0,z],i)=>{const y=21.5-((21.5-y0+t*26)%21.5),k=i*6;rp[k]=x;rp[k+1]=y+.2;rp[k+2]=z;rp[k+3]=x-.12;rp[k+4]=y+1.2;rp[k+5]=z});rg.attributes.position.needsUpdate=true;const p=t%7.3;cm.emissiveIntensity=p<.09||(p>.2&&p<.27)?1.2:0});
  trees2(2,[[-15,5],[-17,-4],[15,-7],[-12,10,1.2],[-19,2,1.3]]);
}
{ // TEI: motor fabrikası, test standında motor, apronda uçak
  const g=mark[3];add(g,box(18,6,10),'#e3e6e2',-3,3,-6);
  const sh=new T.Shape;sh.moveTo(0,0);sh.lineTo(4.5,0);sh.lineTo(0,2.2);sh.closePath();const tooth=new T.ExtrudeGeometry(sh,{depth:10,bevelEnabled:false}).translate(0,0,-5);
  for(let k=0;k<4;k++){add(g,tooth,'#9aa3a0',-12+k*4.5,6,-6);add(g,box(.08,2,9.6),lit('#cfe6ea',.5),-12+k*4.5-.05,7.05,-6)}
  add(g,box(5.4,4.8,.2),'#46505a',-3.3,2.4,-.92);add(g,box(3.4,4.6,.1),lit('#ffe2a8',.7),-7.7,2.3,-.95);put(g,sign('TEI',4,1.7,'#c8401a','#fffdf6'),2.6,4.4,-.97);
  const st=new T.Group;st.position.set(11,0,-1.5);st.rotation.y=-.55;g.add(st);add(st,box(5,.6,9),'#46505a',0,.3,0);for(const z of[-2.6,2.6])add(st,box(.7,3.6,.7),'#f4c430',0,2.1,z);
  const e=new T.Group;e.position.y=4.4;e.scale.setScalar(.5);st.add(e);
  const shl=new T.LatheGeometry([[4.4,7],[5.2,7.2],[5.7,6.2],[5.8,3],[5.3,-2],[4.2,-5],[3.9,-5]].map(p=>new T.Vector2(...p)),40).rotateX(1.5708);add(e,shl,new T.MeshLambertMaterial({color:col('#fffdf6'),side:T.DoubleSide}));
  add(e,new T.TorusGeometry(4.8,.48,12,40),'#c8401a',0,0,7);add(e,cyl(2.6,3.2,5,28,1).rotateX(-1.5708),'#8a8f8c',0,0,-6);add(e,new T.ConeGeometry(1.7,5,24).rotateX(-1.5708),'#5b615f',0,0,-9.6);add(e,cyl(4.5,4.5,.3,32).rotateX(1.5708),'#10302f',0,0,3.6);
  const fan=new T.Group;fan.position.z=5.2;e.add(fan);for(let i=0;i<20;i++){const q=new T.Group;q.rotation.z=i/20*6.283;fan.add(q);const b=add(q,box(1,3.5,.14),'#b9c4c2',0,2.7,0);b.rotation.y=.7;b.castShadow=false}
  add(fan,new T.ConeGeometry(1.35,2.4,24).rotateX(1.5708),'#10302f',0,0,1.1);add(fan,box(.25,.9,.1),'#fffdf6',.45,.45,1.35).rotation.z=-.8;anim.push(t=>fan.rotation.z=t*3.2);
  /* heat shimmer yerine motorun arkasında hafif egzoz izi */
  const ex=new T.Mesh(new T.ConeGeometry(1.6,9,16,1,true).rotateX(1.5708).translate(0,0,-16.5),new T.MeshBasicMaterial({color:col('#ffd7a0'),transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide}));e.add(ex);anim.push(t=>ex.material.opacity=.08+Math.sin(t*9)*.03);
  const pl=new T.Group;pl.position.set(-6,0,6.8);g.add(pl);const W='#fffdf6',Rd='#c8401a';
  add(pl,cyl(.85,.85,11,16).rotateZ(1.5708),W,0,1.7,0);add(pl,new T.SphereGeometry(.85,16,10),W,5.5,1.7,0).scale.set(1.9,1,1);add(pl,new T.ConeGeometry(.85,3.2,16).rotateZ(1.5708),W,-7.1,1.95,0);
  add(pl,box(11,.22,1.75),Rd,-.2,1.55,0);add(pl,box(1.1,.35,1.4),'#10302f',6.3,2.1,0);
  const wing=add(pl,box(2.6,.16,13),'#e9e6dc',.3,1.25,0);wing.rotation.y=.12;for(const z of[-2.9,2.9])add(pl,cyl(.45,.42,1.8,14).rotateZ(1.5708),Rd,.9,.75,z);
  add(pl,box(2.1,2.6,.16),Rd,-7.3,3.4,0).rotation.z=.35;add(pl,box(1.6,.12,4.6),'#e9e6dc',-7.6,2.2,0);for(const[x,z]of[[4.5,0],[0,-1.5],[0,1.5]])add(pl,box(.3,.6,.3),'#2a2a2a',x,.3,z);
  people(g,4,[[[-12,1],[0,1]],[[2,1],[2,8]]],11);
  trees2(3,[[-18,-8],[-19,0],[18,-10],[19,-4],[-17,-14,1.3]]);
}
{ // TÜBİTAK BİLGEM: araştırma kampüsü ve veri merkezi
  const g=mark[4],side=windows('#7fb0b0','#f1f1ec',21,7,10),roof=M('#cfd2cd');
  add(g,box(15,5.4,8),'#eef0ec',-3,2.7,-5.5);add(g,box(15.4,.4,8.4),'#d4d7d2',-3,5.55,-5.5);add(g,box(13.4,3.9,.12),'#16302f',-3,2.6,-1.44);
  const L=[];for(let r=0;r<10;r++){for(let y=0;y<7;y++)for(let k=0;k<3;k++)L.push([-8.9+r*1.32+k*.3,1.1+y*.5,-1.32,k])}
  inst(box(.08,3.7,.06),mat('#3f5c5a'),[...Array(11)].map((_,r)=>({p:[-9.4+r*1.32,2.6,-1.34]})),0,g);
  const bm=new T.MeshBasicMaterial({color:0xffffff}),b=new T.InstancedMesh(box(.16,.14,.05),bm,L.length),d=new T.Object3D,on=[col('#f4c430'),col('#5dffb0'),col('#ff6a3d')],off=col('#1f4442');L.forEach((l,i)=>{d.position.set(l[0],l[1],l[2]);d.updateMatrix();b.setMatrixAt(i,d.matrix);b.setColorAt(i,off)});g.add(b);let lt=-1;
  anim.push(t=>{const k=t*5|0;if(k===lt)return;lt=k;L.forEach((l,i)=>b.setColorAt(i,Math.sin(i*12.9+k*(1+i%3))>.1?on[l[3]]:off));b.instanceColor.needsUpdate=true});
  for(let k=0;k<4;k++){const x=-8.6+k*3.8;add(g,box(2.6,1,2.6),'#c9cdc9',x,6.25,-5.5);const f=new T.Group;f.position.set(x,6.8,-5.5);g.add(f);add(f,cyl(1,1,.1,16),'#3d4a4a');for(const r of[0,1.5708]){const bl=add(f,box(1.8,.06,.32),'#9aa3a0',0,.1,0);bl.rotation.y=r}anim.push(t=>f.rotation.y=t*(6+k))}
  add(g,box(7,11,7),[side,side,roof,roof,side,side],9,5.5,-6);add(g,box(7.3,.4,7.3),'#e2e4df',9,11.2,-6);put(g,sign('TÜBİTAK BİLGEM',6.6,1.1,'#0f6e78','#fffdf6'),9,9.7,-2.47);
  add(g,cyl(.16,.34,20,6),'#d9d9d4',-12.5,10,-9);const red=lit('#ff3b2f',1.4);add(g,new T.SphereGeometry(.4,10,8),red,-12.5,20.2,-9);anim.push(t=>red.emissiveIntensity=t%1.6<.3?2.2:.15);
  for(const z of[-6,-3])add(g,box(1.8,.12,.12),'#d9d9d4',-12.5,15+z*.4,-9);
  const dish=add(g,new T.SphereGeometry(1.5,18,8,0,6.3,0,1.15),mat('#fffdf6',{side:T.DoubleSide}),1,6.8,-8);dish.rotation.x=-1.1;dish.rotation.z=.4;
  cars(g,[[-15.3,4.7],[-12.9,4.7],[-8.1,4.7],[-5.7,4.7]].map(([x,z])=>[x,z]));
  people(g,8,[[[2,3],[2,19]],[[2,9],[16,9]],[[-14,8],[0,8]]],17);
  trees2(4,[[-19,-6],[-20,2],[17,2],[19,-8],[14,13],[-10,13],[8,15,1.3],[-4,15,1.3],[20,10,1.4]]);
}
{const T2=new T.IcosahedronGeometry(1,1);inst(T2,mat('#fff',{flatShading:true}),ST.map(([x,z,r])=>({p:[x,height(x,z)+r*1.45,z],s:[r*1.15,r*1.3,r*1.15],r:x,c:['#3d7a3c','#4f8a3c','#5b8f3a'][Math.abs(x*3|0)%3]})),1);inst(cyl(.12,.18,1,5),mat('#5a4030'),ST.map(([x,z,r])=>({p:[x,height(x,z)+r*.35,z],s:[r,r*.8,r]})))}

/* İHA: burnu +z */
const drone=new T.Group,body=new T.Group;drone.add(body);scene.add(drone);let prop;
{const w='#fffdf6',r='#e8511f';add(body,new T.LatheGeometry([[0,-4.6],[.22,-4.4],[.34,-2.5],[.72,-.4],[.82,1.2],[.66,2.7],[.3,3.5],[0,3.7]].map(p=>new T.Vector2(...p)),20).rotateX(1.5708),mat(w));
 const wing=s=>{const sh=new T.Shape;sh.moveTo(0,1.1);sh.lineTo(5.2,.6);sh.lineTo(5.2,-.35);sh.lineTo(0,-.9);const g=new T.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:false}).rotateX(1.5708),o=add(body,g,new T.MeshLambertMaterial({color:col(w),side:T.DoubleSide}),0,.62,.6);o.scale.x=s;const tip=add(body,box(1.1,.24,1.15),r,s*5.6,.56,.72);tip.rotation.z=s*.06;add(body,box(.14,1.1,.8),r,s*6.1,1,.6)};wing(1);wing(-1);
 add(body,box(4.2,.14,.95),w,0,1.5,-4);add(body,box(.16,1.7,1.2),r,0,.75,-3.9);const c=add(body,new T.SphereGeometry(.62,18,12),'#10302f',0,.55,1.75);c.scale.set(.85,.75,1.6);add(body,new T.SphereGeometry(.42,16,12),'#10302f',0,-.75,1.9);add(body,new T.SphereGeometry(.2,12,8),lit('#f4c430'),0,-.82,2.25);
 prop=new T.Group;prop.position.z=3.75;body.add(prop);add(prop,new T.SphereGeometry(.24,12,8),r);for(const s of[0,1.5708]){const b=add(prop,box(3.1,.22,.07),'#10302f');b.rotation.z=s}body.scale.setScalar(.74)}

/* halkalar ve rota */
const ringM=STOPS.map(()=>Object.assign(lit('#f4c430',1.1),{transparent:true})),rings=STOPS.map(([x,z],i)=>{const o=add(scene,new T.TorusGeometry(5.6,.3,12,48),ringM[i],x,ALT,z);o.receiveShadow=false;return o});
const dashes=new T.InstancedMesh(box(.26,.12,1.7),new T.MeshBasicMaterial({color:0xffffff}),400);dashes.frustumCulled=false;const nearU={value:15};dashes.material.onBeforeCompile=s=>{s.uniforms.near=nearU;s.fragmentShader='uniform float near;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','if(1./gl_FragCoord.w<near)discard;')};scene.add(dashes);
let path=[],pinS=[];const STEP=.8;
function plan(){ // ızgara üzerinde A*, ardından yumuşatma
  const E=84,c=2.6,n=Math.ceil(2*E/c),cost=new Float32Array(n*n),o=B.map(b=>[b.x,b.z,b.r+5.5]);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=(i+.5)*c-E,y=(j+.5)*c-E;let k=1;for(const[a,b,r]of o){const q=Math.hypot(x-a,y-b)/r;k+=q<1?70:q<1.3?(1.3-q)*8:0}cost[j*n+i]=k}
  const cell=p=>clamp((p[1]+E)/c|0,0,n-1)*n+clamp((p[0]+E)/c|0,0,n-1);
  const leg=(a,z)=>{const s=cell(a),e=cell(z),ex=e%n,ey=e/n|0,g=new Float32Array(n*n).fill(1e9),from=new Int32Array(n*n).fill(-1),hp=[];
    const push=(f,v)=>{let i=hp.push([f,v])-1;while(i){const p=i-1>>1;if(hp[p][0]<=hp[i][0])break;[hp[p],hp[i]]=[hp[i],hp[p]];i=p}};
    const pop=()=>{const r=hp[0],l=hp.pop();if(hp.length){hp[0]=l;let i=0;for(;;){let m=i,a=2*i+1;if(a<hp.length&&hp[a][0]<hp[m][0])m=a;if(a+1<hp.length&&hp[a+1][0]<hp[m][0])m=a+1;if(m===i)break;[hp[m],hp[i]]=[hp[i],hp[m]];i=m}}return r};
    g[s]=0;push(0,s);
    while(hp.length){const v=pop()[1];if(v===e)break;const x=v%n,y=v/n|0;for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=n||Y>=n)continue;const q=Y*n+X,w=g[v]+cost[q]*(dx&&dy?1.414:1);if(w<g[q]){g[q]=w;from[q]=v;push(w+Math.hypot(X-ex,Y-ey),q)}}}
    const r=[];for(let v=e;v!==-1;v=from[v])r.push([(v%n+.5)*c-E,((v/n|0)+.5)*c-E]);return r.reverse()};
  const pts=[],pins=[];STOPS.forEach((a,i)=>{pins.push([pts.length,a]);pts.push([...a],...leg(a,STOPS[(i+1)%5]).slice(1,-1))});const m=pts.length;
  for(let it=0;it<46;it++){const q=pts.map(p=>[...p]);for(let i=0;i<m;i++){const a=q[(i+m-1)%m],b=q[(i+1)%m],p=pts[i];p[0]=q[i][0]*.4+(a[0]+b[0])*.3;p[1]=q[i][1]*.4+(a[1]+b[1])*.3;for(const[x,y,r]of o){const d=Math.hypot(p[0]-x,p[1]-y)||1;if(d<r-1){p[0]=x+(p[0]-x)/d*(r-1);p[1]=y+(p[1]-y)/d*(r-1)}}}for(const[i,a]of pins){pts[i][0]+=(a[0]-pts[i][0])*.3;pts[i][1]+=(a[1]-pts[i][1])*.3}}
  for(const[i,a]of pins){const dx=a[0]-pts[i][0],dy=a[1]-pts[i][1];for(let k=-24;k<=24;k++){const w=Math.exp(-((k/8)**2)),p=pts[(i+k+m)%m];p[0]+=dx*w;p[1]+=dy*w}}
  path=[];let carry=0;for(let i=0;i<m;i++){const a=pts[i],b=pts[(i+1)%m],l=Math.hypot(b[0]-a[0],b[1]-a[1]);while(carry<l){path.push([a[0]+(b[0]-a[0])*carry/l,a[1]+(b[1]-a[1])*carry/l]);carry+=STEP}carry-=l}
  pinS=STOPS.map(closest);
  const d=new T.Object3D;let k=0;for(let i=0;i<path.length-3&&k<400;i+=4){const p=path[i],q=path[(i+2)%path.length];d.position.set(p[0],ALT-1.6,p[1]);d.lookAt(q[0],ALT-1.6,q[1]);d.updateMatrix();dashes.setMatrixAt(k++,d.matrix)}dashes.count=k;dashes.instanceMatrix.needsUpdate=true;
  rings.forEach((r,i)=>{const[a,b]=tan(pinS[i]);r.rotation.y=Math.atan2(a,b)});
}
function closest([x,z]){let m=1e9,k=0;path.forEach((p,i)=>{const d=(p[0]-x)**2+(p[1]-z)**2;if(d<m){m=d;k=i}});return k}
const at=s=>{const n=path.length;s=(s%n+n)%n;const i=s|0,a=path[i],b=path[(i+1)%n],k=s-i;return[mix(a[0],b[0],k),mix(a[1],b[1],k)]};
const tan=s=>{const a=at(s-5),b=at(s+5),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]};

/* gündüz ve gece */
function theme(){const n=isDark();
  skyU.top.value.set(n?'#0b2433':'#f4c430');skyU.mid.value.set(n?'#2f6f78':'#ffeebb');skyU.orb.value.set(n?'#fff3d0':'#fffbe8');scene.fog.color.copy(col(n?'#2f6f78':'#ffeebb'));
  hemi.color.copy(col(n?'#6f9fc0':'#fff6dd'));hemi.groundColor.copy(col(n?'#1b3a44':'#c9a45a'));hemi.intensity=n?.36:.56;sun.color.copy(col(n?'#a9c8e6':'#fff1cf'));sun.intensity=n?.34:.72;
  stars.visible=n;winI.visible=n;balM.emissiveIntensity=n?.85:0;cloudM.emissiveIntensity=n?.02:.3;cloudM.color.copy(col(n?'#5f8c99':'#ffffff'));for(const[m,d,k]of glow)m.emissiveIntensity=n?k*.85:d}
new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);

/* boyut ve kaydırma */
let W=1,HH=1,mids=[0],wide=true;let cards=[];const tags=[...document.querySelectorAll('.wp')];
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;if(w!==W||h!==HH){W=w;HH=h;gl.setSize(W,HH,false);cam.aspect=W/HH}wide=W>820;cam.fov=W/HH<.8?66:W/HH<1.2?54:45;
  sky2.forEach(g=>g.visible=wide||g.userData.y<45);cards=[...document.querySelectorAll('.stop .card')];mids=[0,...cards.map(c=>{const r=c.getBoundingClientRect(),t=r.top+scrollY;return wide?t+r.height/2-innerHeight/2-20:t+r.height+20-innerHeight})]}
const progress=()=>{const y=scrollY;for(let i=0;i<mids.length-1;i++)if(y<mids[i+1])return i+clamp((y-mids[i])/(mids[i+1]-mids[i]),0,1);return mids.length-1};

/* girdi: balon sürükleme ve pilot */
const ray=new T.Raycaster,ptr=new T.Vector2,mouse={x:0,y:0};let drag=null,pilot=null,dirty=false,S=0;
const hit=e=>{const r=cv.getBoundingClientRect();ptr.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(ptr,cam);const h=ray.intersectObjects(B.map(b=>b.g),true)[0];return h&&h.object.userData.b};
const replan=()=>{if(!dirty){dirty=true;requestAnimationFrame(()=>{dirty=false;plan();S=closest([drone.position.x,drone.position.z])})}};
const layer=$('#flight');
layer.addEventListener('touchstart',e=>{if(pilot&&!e.target.closest('button')||(!e.target.closest('a,button,.card')&&hit(e.touches[0])))e.preventDefault()},{passive:false});
layer.addEventListener('pointerdown',e=>{if(e.target.closest('a,button,.card'))return;if(pilot){pilot.px=e.clientX;pilot.py=e.clientY;pilot.down=true;return}const b=hit(e);if(b){drag={b,x:e.clientX,y:e.clientY,bx:b.x,bz:b.z,k:cam.position.distanceTo(b.g.position)*2*Math.tan(cam.fov*Math.PI/360)/HH};e.preventDefault()}});
addEventListener('pointermove',e=>{mouse.x=e.clientX/innerWidth*2-1;mouse.y=e.clientY/innerHeight*2-1;
  if(pilot?.down){pilot.tx=clamp((e.clientX-pilot.px)/90,-1,1);pilot.ty=clamp((pilot.py-e.clientY)/90,-1,1)}
  if(drag){const b=drag.b;b.x=clamp(drag.bx+(e.clientX-drag.x)*drag.k,-74,74);b.z=clamp(drag.bz+(e.clientY-drag.y)*drag.k*2.2,-74,66);replan()}
  else if(e.pointerType==='mouse'&&!pilot)layer.style.cursor=e.target.closest?.('#flight')&&!e.target.closest('a,button,.card')&&hit(e)?'grab':''});
const up=()=>{drag=null;if(pilot){pilot.down=false;pilot.tx=pilot.ty=0}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
const KEY={ArrowLeft:'l',a:'l',ArrowRight:'r',d:'r',ArrowUp:'u',w:'u',ArrowDown:'n',s:'n'};
addEventListener('keydown',e=>{if(!pilot)return;if(e.key==='Escape')return land();const k=KEY[e.key]||KEY[e.key.toLowerCase()];if(k){pilot[k]=1;e.preventDefault()}});
addEventListener('keyup',e=>{const k=KEY[e.key]||KEY[e.key.toLowerCase()];if(pilot&&k)pilot[k]=0});
function takeoff(){scrollTo({top:0,behavior:'instant'});pilot={yaw:drone.rotation.y,tx:0,ty:0,st:0,cl:0,seen:new Set};document.body.classList.add('flying');$('#score').textContent='0/5';$('#exit').focus({preventScroll:true})}
function land(){pilot=null;document.body.classList.remove('flying');ringM.forEach(m=>{m.color.copy(col('#f4c430'));m.emissive.copy(col('#f4c430'))});plan();S=closest([drone.position.x,drone.position.z]);$('#pilot').focus({preventScroll:true})}
document.addEventListener('click',e=>{if(pilot&&e.target.closest('nav a'))land()},true);
$('#pilot').onclick=takeoff;$('#exit').onclick=land;

/* kare döngüsü */
const P=new T.Vector3,Q=new T.Vector3,camT=new T.Vector3(0,20,0),V=new T.Vector3,off={x:0,y:0};let tickN=0,shadowN=2,slow=16,lastT=0,pr=gl.getPixelRatio();gl.shadowMap.autoUpdate=false;
let time=0,prev=0,roll=0,on=false,first=true;
function frame(now){
  if(!on)return;requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-prev)/1000);prev=now;if(!still)time+=dt;const ez=k=>first||(still&&!pilot)?1:1-Math.exp(-dt*k);
  const f=progress(),i=Math.min(Math.floor(f),cards.length),q=smooth(.14,.86,f-i),n=path.length;let D=drone.position;
  if(pilot){const p=pilot,c=ez(3.2);p.st+=((p.r?1:0)-(p.l?1:0)+p.tx-p.st)*c;p.cl+=((p.u?1:0)-(p.n?1:0)+p.ty-p.cl)*c;p.yaw-=clamp(p.st,-1,1)*1.25*dt;
    if(Math.hypot(D.x,D.z)>118){let a=Math.atan2(-D.x,-D.z)-p.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));p.yaw+=a*dt*1.6}
    D.x+=Math.sin(p.yaw)*24*dt;D.z+=Math.cos(p.yaw)*24*dt;D.y=clamp(D.y+p.cl*13*dt,height(D.x,D.z)+5,46);drone.rotation.set(0,p.yaw,0);roll+=(clamp(p.st,-1,1)*.75-roll)*c;body.rotation.set(-p.cl*.3,0,roll);
    for(const b of B){const d=Math.hypot(b.x-D.x,b.z-D.z),r=b.r+4;if(d<r&&Math.abs(b.y-D.y)<b.r*1.6){b.x+=(b.x-D.x)/d*(r-d);b.z+=(b.z-D.z)/d*(r-d);b.x=clamp(b.x,-74,74);b.z=clamp(b.z,-74,66)}}
    STOPS.forEach(([x,z],k)=>{if(!p.seen.has(k)&&Math.hypot(D.x-x,D.z-z,D.y-ALT)<8.5){p.seen.add(k);ringM[k].color.copy(col('#e8511f'));ringM[k].emissive.copy(col('#e8511f'));$('#score').textContent=p.seen.size+'/5'}});
  }else{
    if(i===0&&q===0){if(!still)S+=dt*17/STEP}
    else{let t=i===0?pinS[0]-(1-q)*26:pinS[i-1];if(i>0&&i<cards.length){const d=((pinS[i]-pinS[i-1])%n+n)%n;t+=d*q}let d=((t-S)%n+n)%n;if(d>n/2)d-=n;S+=d*ez(4)}
    S=(S%n+n)%n;const[x,z]=at(S),[tx,tz]=tan(S),[ux,uz]=tan(S+14),turn=tx*uz-tz*ux,k=ez(9);
    D.x+=(x-D.x)*k;D.z+=(z-D.z)*k;D.y+=(ALT+Math.sin(time*1.4)*.35-D.y)*ez(3);let a=Math.atan2(tx,tz)-drone.rotation.y;a=Math.atan2(Math.sin(a),Math.cos(a));drone.rotation.set(0,drone.rotation.y+a*ez(7),0);roll+=(clamp(turn*1.5,-.7,.7)-roll)*ez(3);body.rotation.set(0,0,roll+Math.sin(time*.9)*.04);
  }
  prop.rotation.z=time*26;
  B.forEach(b=>{b.g.position.x+=(b.x-b.g.position.x)*ez(10);b.g.position.z+=(b.z-b.g.position.z)*ez(10);b.g.position.y=b.y+Math.sin(time*.6+b.ph)*.8;b.g.rotation.y=time*.06+b.ph});
  sky2.forEach(g=>{const u=g.userData;g.position.set(u.x+Math.sin(time*.05+u.ph)*5,u.y+Math.sin(time*.4+u.ph)*1.2,u.z);g.rotation.y=time*.05+u.ph});clouds.position.x=Math.sin(time*.012)*30;water.offset.set(time*.01,-time*.05);for(const a of anim)a(time);

  /* kamera */
  const tall=W/HH<.8,back=tall?1.3:1,heroP=V.set(mouse.x*(wide?7:0)+Math.sin(time*.1)*4,24-mouse.y*(wide?2.5:0),tall?128:114);let ox=0,oy=0;
  const stopCam=(k,p,t)=>{const s=STOPS[k],o=OUT[k],sw=Math.sin(time*.17+k)*4,side=19+sw;p.set(s[0]-o[0]*23*back-o[1]*side,ALT+3*back,s[1]-o[1]*23*back+o[0]*side);t.set(MARK[k][0],8.5,MARK[k][1])};
  if(pilot){const a=drone.rotation.y;P.set(D.x-Math.sin(a)*21*back,D.y+7.5*back,D.z-Math.cos(a)*21*back);Q.set(D.x+Math.sin(a)*16,D.y+1,D.z+Math.cos(a)*16)}
  else if(i===0){const p=new T.Vector3,t=new T.Vector3;stopCam(0,p,t);P.copy(heroP).lerp(p,q);P.y+=Math.sin(q*Math.PI)*16;Q.set(0,21.5,0).lerp(t,q);oy=mix(wide?-.13:tall?-.14:-.15,wide?0:.23,q);ox=wide?-.15:0}
  else{const p=new T.Vector3,t=new T.Vector3;stopCam(i-1,P,Q);if(i<cards.length){stopCam(i,p,t);P.lerp(p,q);Q.lerp(t,q);const w=Math.sin(q*Math.PI)*.85,[tx,tz]=tan(S);p.set(D.x-tx*22*back,ALT+9,D.z-tz*22*back);t.set(D.x+tx*14,ALT-2,D.z+tz*14);P.lerp(p,w);Q.lerp(t,w)}ox=wide?-.17:0;oy=wide?0:.23}
  if(!pilot&&f>.6)for(const b of B){const d=Math.hypot(P.x-b.x,P.z-b.z)||1,r=b.r+13;if(d<r){P.x=b.x+(P.x-b.x)/d*r;P.z=b.z+(P.z-b.z)/d*r}}
  const ck=ez(pilot?4.5:5);cam.position.lerp(P,ck);camT.lerp(Q,ck);off.x+=(ox-off.x)*ck;off.y+=(oy-off.y)*ck;cam.position.y=Math.max(cam.position.y,height(cam.position.x,cam.position.z)+4);
  cam.setViewOffset(W,HH,off.x*W,off.y*HH,W,HH);cam.lookAt(camT);cam.updateMatrixWorld();
  sky.position.copy(cam.position);stars.position.copy(cam.position);const focus=f<.5&&!pilot?V.set(0,0,0):V.set(D.x,0,D.z);sun.target.position.copy(focus);sun.position.copy(focus).addScaledVector(SUN,210);
  const park=pilot?0:smooth(.5,.9,f)*(1-Math.sin(q*Math.PI)*(i<cards.length&&i>0?1:0));rings.forEach((r,k)=>ringM[k].opacity=1-park*(1-clamp((cam.position.distanceTo(r.position)-30)/16,.12,1)));nearU.value=15+park*20;
  const show=!pilot&&f<.2;tags.forEach((e,k)=>{V.set(STOPS[k][0],ALT+8,STOPS[k][1]).project(cam);const ok=show&&V.z<1&&Math.abs(V.x)<.93&&(!wide||V.x>-.35);e.style.opacity=ok?1:0;e.style.visibility=ok?'visible':'hidden';e.style.transform=`translate(-50%,-100%) translate(${(V.x*.5+.5)*W}px,${(.5-V.y*.5)*HH}px)`});
  /* yavaş cihazda çözünürlüğü kendiliğinden düşür; gölgeyi iki karede bir yenile */
  gl.shadowMap.needsUpdate=first||!(tickN%shadowN);tickN++;if(now-lastT<250)slow+=((now-lastT)-slow)*.06;lastT=now;if(tickN>50&&slow>24&&pr>.8){pr=Math.max(.8,pr*.82);gl.setPixelRatio(pr);gl.setSize(W,HH,false);tickN=0;slow=16;if(pr<1.2)shadowN=4}
  gl.render(scene,cam);first=false;
}
size();theme();plan();S=pinS[0]+20;{const[x,z]=at(S),[a,b]=tan(S);drone.position.set(x,ALT,z);drone.rotation.y=Math.atan2(a,b)}B.forEach(b=>b.g.position.set(b.x,b.y,b.z));
addEventListener('resize',size);new ResizeObserver(size).observe(flight);new ResizeObserver(size).observe(cv);document.fonts?.ready.then(size);
new IntersectionObserver(([e])=>{const was=on;on=e.isIntersecting;if(on&&!was){lastT=performance.now();slow=16;prev=performance.now();requestAnimationFrame(frame)}}).observe(flight);
document.body.classList.add('ready3d');
})();
