(async function referenceDie(){
 const canvas=document.getElementById('die');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const innerPage=canvas.hasAttribute('data-inner-die');
 const dock=document.querySelector('[data-die-dock]');
 const wheel=document.querySelector('.idea-project');
 const caption=document.querySelector('.idea-caption');
 let lastArtwork,turnStart=-Infinity,turnProgress=0;
 const projectTitle=document.querySelector('.page-work [data-highlight-title]');
 const views=document.querySelector('.work-views');
 const projectList=document.querySelector('.work-list');
 const caseStudy=document.body.matches('.page-case, .page-portfolio-detail');
 const listActive=()=>projectList&&!projectList.hidden;
 let listProgress=0;
 const home=document.querySelector('.frame-signature--work');
 const titleRange=document.createRange();
 let titleEdge;
 let travel=0,touchY=null;
 const fixedPage=()=>document.documentElement.scrollHeight<=innerHeight+2 ||
  getComputedStyle(document.documentElement).overflowY==='hidden';
 function moveDie(delta){
  if(listActive())return;
  travel=Math.min(1,Math.max(0,travel+delta/Math.max(150,innerHeight*(dock?.42:1))));
 }
 if(innerPage&&!wheel){
  const interactive=target=>target.closest('dialog,.idea-project,.home-mobile-menu,textarea,select,[contenteditable=true]');
  addEventListener('wheel',event=>{
   if(event.ctrlKey||interactive(event.target)||!event.deltaY)return;
   if(!fixedPage())return;
   const card=event.target.closest('.contact-card');
   if(card&&card.scrollHeight>card.clientHeight+1&&
     (event.deltaY>0?card.scrollTop+card.clientHeight<card.scrollHeight-1:card.scrollTop>0))return;
   if(dock){event.preventDefault();event.stopPropagation()}
   moveDie(event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1));
  },{capture:true,passive:false});
  addEventListener('touchstart',e=>{
   touchY=e.touches.length===1&&!interactive(e.target)&&!e.target.closest('.contact-card')?e.touches[0].clientY:null;
  },{passive:true});
  addEventListener('touchmove',e=>{
   if(touchY===null||e.touches.length!==1||!fixedPage())return;
   const next=e.touches[0].clientY;moveDie(touchY-next);touchY=next;
  },{passive:true});
  addEventListener('keydown',e=>{
   if(interactive(e.target)||e.target.closest('button,input,a')||!fixedPage())return;
   if(['ArrowDown','PageDown','ArrowUp','PageUp'].includes(e.key))moveDie(e.key.endsWith('Down')?120:-120);
  });
 }
 const assets=window.dieAssets,urls={};
 // Local file URLs cannot fetch modules or binary assets directly in Chrome.
 for(const file of ['three.module.min.js','WorkerPool.js','BufferGeometryUtils.js','ktx-parse.module.js','zstddec.module.js','KTX2Loader.js']){
  const source=new TextDecoder().decode(Uint8Array.from(atob(assets[file]),c=>c.charCodeAt(0)))
   .replace(/from\s*['"]([^'"]+)['"]/g,(full,path)=>{
    const url=urls[path==='three'?'three.module.min.js':path.split('/').pop()];
    return url?"from '"+url+"'":full;
   });
  urls[file]=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
 }
 const [T,{KTX2Loader}]=await Promise.all(['three.module.min.js','KTX2Loader.js'].map(file=>import(urls[file])));
 for(const [name,base64] of Object.entries(assets)){
  if(!urls[name])urls[name]=URL.createObjectURL(new Blob([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))]));
 }
 delete window.dieAssets;
 const manager=new T.LoadingManager();
 manager.setURLModifier(path=>urls[path.split('/').pop()]||path);
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 // Supersample only the square around the die.
 let size,baseScale;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,100);
 camera.position.z=50;
 const ktx=new KTX2Loader(manager).setTranscoderPath('basis/').detectSupport(renderer);
 const env=await ktx.loadAsync('envmap.ktx2');
 const pmrem=new T.PMREMGenerator(renderer);
 scene.environment=pmrem.fromEquirectangular(env).texture;
 pmrem.dispose();env.dispose();ktx.dispose();
 Object.values(urls).forEach(url=>URL.revokeObjectURL(url));
 const die=new T.Group();
 // Each pair of opposite faces shares one pip pattern.
 const atlas=document.createElement('canvas');
 atlas.width=2048;atlas.height=1024;
 const ink=atlas.getContext('2d');
 ink.fillStyle='white';
 ink.fillRect(0,0,atlas.width,atlas.height);
 const diagonal=[[-1,-1],[1,1]];
 const corners4=[...diagonal,[1,-1],[-1,1]];
 const centerPip=[0,0];
 const patterns=[
  [centerPip],diagonal,[...diagonal,centerPip],
  corners4,[...corners4,centerPip],[...corners4,[-1,0],[1,0]]
 ];
 patterns.forEach((pattern,i)=>{
  for(const [col,row] of pattern){
   const x=i%4*512+256+col*93,y=Math.floor(i/4)*512+256+row*93;
   const r=i===0?55:44;
   const bowl=ink.createRadialGradient(x,y,0,x,y,r);
   bowl.addColorStop(0,'black');
   bowl.addColorStop(.3,'#111');
   bowl.addColorStop(.6,'#444');
   bowl.addColorStop(.82,'#888');
   bowl.addColorStop(.94,'#ddd');
   bowl.addColorStop(1,'white');
   ink.fillStyle=bowl;
   ink.fillRect(x-r,y-r,2*r,2*r);
  }
 });
 const relief=new T.CanvasTexture(atlas);
 relief.flipY=false;
 relief.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const base=new T.DodecahedronGeometry(1.23,0);
 const vertices=[],faces=[],positions=[],uvs=[],edges=new Map(),corners=[];
 const source=base.attributes.position;
 for(let i=0;i<source.count;i+=3){
  const ids=[0,1,2].map(k=>{
   const point=new T.Vector3().fromBufferAttribute(source,i+k);
   let id=vertices.findIndex(v=>v.distanceToSquared(point)<1e-9);
   if(id<0){id=vertices.push(point)-1;corners.push([])}
   return id;
  });
  const n=new T.Triangle(...ids.map(id=>vertices[id])).getNormal(new T.Vector3());
  let face=faces.find(f=>f.n.dot(n)>.9999);
  if(!face){face={n,ids:new Set()};faces.push(face)}
  ids.forEach(id=>face.ids.add(id));
 }
 base.dispose();
 const blank=[.875,.75],normals=[],rounding=.215;
 const radius=rounding*Math.abs(faces[0].n.dot(vertices[[...faces[0].ids][0]]));
 function rounded(origin,n){
  const point=origin.clone().addScaledVector(n,radius);
  point.surfaceNormal=n;
  return point;
 }
 function triangle(a,b,c,ua=blank,ub=blank,uc=blank){
  if(new T.Triangle(a,b,c).getNormal(new T.Vector3()).dot(a)<0){
   [b,c]=[c,b];[ub,uc]=[uc,ub];
  }
  positions.push(...a.toArray(),...b.toArray(),...c.toArray());
  for(const point of [a,b,c]){
   const normal=point.surfaceNormal.clone().addScaledVector(point,.055).normalize();
   normals.push(...normal.toArray());
  }
  uvs.push(...ua,...ub,...uc);
 }
 let nextTile=0;
 for(const face of faces){
  const {n,ids}=face;
  if(face.tile===undefined){
   face.tile=nextTile++;
   faces.find(f=>f.n.dot(n)<-.9999).tile=face.tile;
  }
  const center=n.clone().multiplyScalar(n.dot(vertices[[...ids][0]]));
  center.surfaceNormal=n;
  const up=vertices[[...ids][0]].clone().sub(center).normalize();
  const right=up.clone().cross(n);
  const ring=[...ids].map(id=>{
   const point=rounded(vertices[id].clone().multiplyScalar(1-rounding),n);
   corners[id].push(point);
   const d=point.clone().sub(center),x=d.dot(right),y=d.dot(up);
   return {id,point,x,y,angle:Math.atan2(y,x)};
  }).sort((a,b)=>a.angle-b.angle);
  const uv=(x,y)=>[(face.tile%4+.5+x/1.30)/4,(Math.floor(face.tile/4)+.5-y/1.30)/2];
  ring.forEach((a,i)=>{
   const b=ring[(i+1)%ring.length];
   triangle(center,a.point,b.point,uv(0,0),uv(a.x,a.y),uv(b.x,b.y));
   const key=[a.id,b.id].sort((x,y)=>x-y).join(':');
   const pair=edges.get(key);
   if(pair){
    // Sweep a circular arc along the common edge of both pentagons.
    const originA=vertices[a.id].clone().multiplyScalar(1-rounding);
    const originB=vertices[b.id].clone().multiplyScalar(1-rounding);
    let left=a.point,rightPoint=b.point;
    for(let j=1;j<=12;j++){
     const dir=n.clone().lerp(pair[0].surfaceNormal,j/12).normalize();
     const nextA=rounded(originA,dir),nextB=rounded(originB,dir);
     triangle(left,rightPoint,nextB);triangle(left,nextB,nextA);
     left=nextA;rightPoint=nextB;
    }
   }else edges.set(key,[a.point,b.point]);
  });
 }
 // Fill the three-way joins with spherical patches sharing the arc normals.
 corners.forEach((points,index)=>{
  const origin=vertices[index].clone().multiplyScalar(1-rounding);
  const [a,b,c]=points.map(p=>p.surfaceNormal);
  function sample(i,j){
   return rounded(origin,a.clone().multiplyScalar(12-i-j).addScaledVector(b,i).addScaledVector(c,j).normalize());
  }
  for(let i=0;i<12;i++)for(let j=0;j<12-i;j++){
   const u=sample(i+1,j),v=sample(i,j+1);
   triangle(sample(i,j),u,v);
   if(i+j<11)triangle(u,sample(i+1,j+1),v);
  }
 });
 if(faces.length!==12||edges.size!==30||corners.length!==20)throw Error('Invalid dodecahedron');
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 const material=new T.MeshPhysicalMaterial({bumpMap:relief,bumpScale:.045,color:0xff4500,toneMapped:false,roughness:.16,metalness:.08,clearcoat:1,clearcoatRoughness:.07,transparent:true});
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float depth=1.0-texture2D(bumpMap,vBumpMapUv).r;
   float pip=smoothstep(.12,.27,depth);
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 reflection=reflect(-normalize(vViewPosition),normal);
   float softbox=pow(max(0.,dot(reflection,normalize(vec3(-.72,.6,.38)))),14.);
   float ribbon=(1.-smoothstep(.024,.082,abs(reflection.y-.64+.2*reflection.x)))*smoothstep(-.3,.25,reflection.z);
   float rimLight=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
   outgoingLight+=vec3(1.,.94,.9)*(.58*softbox+.88*ribbon+.24*rimLight);
   // Keep the enamel shaded inside the recess, with a narrow lip catching light.
   vec2 axis=-.42*dFdx(vBumpMapUv)+.91*dFdy(vBumpMapUv);
   vec2 offset=axis*(4./max(.001,length(axis*vec2(2048.,1024.))));
   float light=5.5*(texture2D(bumpMap,vBumpMapUv-offset).r
                   -texture2D(bumpMap,vBumpMapUv+offset).r)+.32*normal.z;
   float enamel=.001+.012*smoothstep(-.75,1.15,light);
   vec3 blackPip=vec3(.88,.94,1.)*enamel;
   blackPip+=.085*smoothstep(.65,1.35,light)*(1.-smoothstep(.3,.6,depth));
   outgoingLight*=1.-.64*smoothstep(.01,.14,depth);
   outgoingLight=mix(outgoingLight,blackPip,pip);
   #include <opaque_fragment>
  `);
 };
 const mesh=new T.Mesh(geometry,material);
 // Keep the existing travel paths and layout spacing across all pages.
 die.add(mesh);
 scene.add(new T.AmbientLight(0xffffff,2.1),die);
 const key=new T.DirectionalLight(0xfff8ee,2.4),rim=new T.DirectionalLight(0xffffff,2.8);
 key.position.set(-4,6,4);rim.position.set(5,3,-3);scene.add(key,rim);
 let w,h,unit,small,drag=null,last=performance.now(),start=last,prev=scrollY,progress=0;
 const pos=new T.Vector3(),axis=new T.Vector3(),inertia=new T.Vector2(),ray=new T.Raycaster();
 function resize(){
  w=document.documentElement.clientWidth;h=innerHeight;small=w<1024;
  // Use identical world units per CSS pixel on both axes, even near screen edges.
  unit=Math.max(100*Math.tan(Math.PI/36)/h,2.46/(w*.62));
  // Use the homepage's final scale for every position and page.
  baseScale=small ? .75 : 1;
  if(caseStudy)baseScale*=1.2;
  if(wheel&&w>800)baseScale=Math.min(w*.065,h*.11)*unit/1.23;
  titleEdge=undefined;
  die.scale.setScalar(baseScale);
  document.documentElement.style.setProperty('--die-radius', (1.23*die.scale.x/unit)+'px');
  size=Math.ceil(1.23*baseScale/unit+3)*2;
  camera.left=-size*unit/2;camera.right=-camera.left;
  camera.top=camera.right;camera.bottom=camera.left;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  renderer.setPixelRatio(Math.min(4,Math.max(2.5,devicePixelRatio*1.5)));
  renderer.setSize(size,size);
 }
 resize();addEventListener('resize',resize);
 function roll(x,y){
  const length=Math.hypot(x,y);
  if(length>0)die.rotateOnWorldAxis(axis.set(-y,x,0).normalize(),length/(1.2*die.scale.x));
 }
 document.addEventListener('pointerdown',e=>{
  if(wheel&&w<=800)return;
  if(e.button!==0||e.target.closest('a,button'))return;
  const rect=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-rect.left)/size-1,y:1-2*(e.clientY-rect.top)/size},camera);
  if(!ray.intersectObject(mesh).length)return;
  drag=[e.clientX,e.clientY];inertia.set(0,0);e.preventDefault();
 });
 addEventListener('pointermove',e=>{
  if(!drag)return;
  inertia.set(e.clientX-drag[0],drag[1]-e.clientY).multiplyScalar(2*unit);
  drag=[e.clientX,e.clientY];
 });
 for(const event of ['pointerup','pointercancel','blur'])addEventListener(event,()=>{drag=null});
 function draw(now){
  const dt=Math.min(.06,(now-last)/1000);last=now;
  const damp=reduce.matches?1:1-Math.exp(-12*dt);
  const scroll=prev+(scrollY-prev)*damp;
  const range=dock?h*.42:Math.max(1,document.documentElement.scrollHeight-h);
  const goal=innerPage?(fixedPage()?travel:Math.min(1,Math.max(0,(dock?scroll:scrollY)/range)))
   :Math.min(1,Math.max(0,scrollY/(h*.86)));
  progress+=(goal-progress)*(innerPage||reduce.matches?damp:1-Math.exp(-8*dt));
  const p=progress;
  mesh.scale.setScalar(projectTitle && !listActive() ? 0.85 : 0.92);
  const radius=Math.min(1.23*baseScale/unit,(caseStudy?1.2:1)*(small?48:Math.min(80,w*.065)));
  const inset=radius+10;
  const top=inset+(small?0:caseStudy?34:56);
  const grow=1-Math.pow(1-p,2.45);
  if(!dock)die.scale.setScalar(T.MathUtils.lerp(radius*unit/1.23,baseScale,innerPage?0:grow));
  if(listActive()){
   const distance=projectList.scrollHeight-projectList.clientHeight;
   const fraction=distance>0?T.MathUtils.clamp(projectList.scrollTop/distance,0,1):0;
   listProgress+=(fraction-listProgress)*damp;
   const r=Math.min(1.23*baseScale/unit,h*.0984,w*.0636);
   die.scale.setScalar(r*unit/1.23);
   const x=w>800?w*.08:w-r-6;
   const y=T.MathUtils.lerp(r+(w>800?56:10),h-r-(w>800?10:48),listProgress);
   pos.set((x-w/2)*unit,(h/2-y)*unit,0);
  }else if(wheel&&w>800){
   die.scale.setScalar(baseScale);
   pos.set(w/2*unit,0,0);
  }else if(projectTitle&&views&&home&&w>800){
   const buttons=views.getBoundingClientRect(),link=home.getBoundingClientRect();
   titleRange.selectNodeContents(projectTitle);
   let title=titleRange.getBoundingClientRect();
   if(!title.width)title=document.querySelector('.work-feature + h1').getBoundingClientRect();
   const gapRadius=Math.max(24,(link.left-buttons.right)/2-10);
   const finalRadius=Math.min(1.23*baseScale/unit,gapRadius);
   const r=T.MathUtils.lerp(Math.min(radius,h*.078,finalRadius*.65),finalRadius,grow);
   die.scale.setScalar(r*unit/1.23);
   const endX=(buttons.right+link.left)/2;
   const endY=Math.min(h-finalRadius-6,(buttons.top+buttons.bottom+link.top+link.bottom)/4);
   const edge=Math.min(title.right+r+Math.max(24,w*.038),w*.48);
   titleEdge=Math.max(edge,T.MathUtils.lerp(titleEdge??edge,edge,damp));
   const startY=title.height?title.top+title.height/2:h*.28;
   // Track the title first, then curve down into the footer gap.
   const fall=T.MathUtils.smoothstep(p,.3,1);
   const x=T.MathUtils.lerp(titleEdge,titleEdge+r*.3,T.MathUtils.smoothstep(p,0,.3));
   const y=T.MathUtils.lerp(startY,endY,fall);
   pos.set((T.MathUtils.lerp(x,endX,fall*fall)-w/2)*unit,(h/2-y)*unit,0);
  }else if(wheel&&document.body.dataset.view==='wheel'){
   const rect=wheel.getBoundingClientRect();
   pos.set(w/2*unit,(h/2-rect.top-rect.height/2)*unit,0);
  }else if(wheel){
   pos.set((w/2-inset)*unit,(h/2-inset)*unit,0);
  }else if(dock){
   const rect=dock.getBoundingClientRect();
   const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
   const startY=h+1.23*die.scale.x/unit+6;
   pos.set((x-w/2)*unit,(h/2-startY+(startY-y)*p)*unit,0);
  }else if(!innerPage){
   const x=w-inset-(w/2-inset)*grow;
   const startY=small?inset:Math.min(h-inset,.145*w+radius);
   const y=startY+(h/2-startY)*(1-Math.pow(1-p,1.35));
   pos.set((x-w/2)*unit,(h/2-y)*unit,0);
  }else{
   const x=small?w-inset:inset;
   pos.set((x-w/2)*unit,(h/2-top)*(1-2*p)*unit,0);
  }
  if(wheel&&w<=800){
   const active=document.body.dataset.view==='wheel'
    ?wheel.querySelector('[data-centered]'):caption;
   const id=active?.dataset.artwork;
   if(id&&id!==lastArtwork){
    if(lastArtwork&&!reduce.matches){
     turnStart=now;
     turnProgress=0;
    }
    lastArtwork=id;
   }
   if(reduce.matches)turnStart=-Infinity;
   if(turnStart!==-Infinity){
    const next=T.MathUtils.smoothstep(now-turnStart,0,480);
    die.rotation.x+=(next-turnProgress)*Math.PI*.5;
    die.rotation.z+=(next-turnProgress)*Math.PI*.2;
    turnProgress=next;
    if(next===1)turnStart=-Infinity;
   }
   inertia.set(0,0);
  }else if(!reduce.matches){
   const pageShift=innerPage&&!dock?0:(scroll-prev)*unit;
   if(!wheel)roll(pos.x-die.position.x,pos.y-die.position.y-pageShift);
   roll(inertia.x,inertia.y);inertia.multiplyScalar(Math.exp(-3*dt));
   if(!drag){die.rotation.x+=dt*(wheel?.85:.2);die.rotation.z+=dt*.2}
  }
  die.quaternion.normalize();
  prev=scroll;die.position.copy(pos);
  camera.position.x=pos.x;
  camera.position.y=pos.y;
  const left=Math.round((w-size)/2+pos.x/unit);
  const upper=Math.round((h-size)/2-pos.y/unit);
  if(listActive()){
   canvas.style.translate='none';
   canvas.style.left=left+'px';
   canvas.style.top=upper+'px';
  }else{
   canvas.style.left='';
   canvas.style.top='';
   canvas.style.translate=`${left}px ${upper}px`;
  }
  const t=innerPage||reduce.matches?1:Math.min(1,(now-start)/2000);
  const enter=t===1?1:t<.5?Math.pow(2,20*t-10)/2:1-Math.pow(2,10-20*t)/2;
  mesh.material.opacity=enter;
  mesh.rotation.y=-5*enter;mesh.rotation.x=2*enter;mesh.position.z=-2*(1-enter);
  if(!dock||p>.0001||canvas.dataset.visible==="yes")renderer.render(scene,camera);
  canvas.dataset.visible=!dock||p>.0001?"yes":"no";
  canvas.dataset.status='ready';
  requestAnimationFrame(draw);
 }
 draw(start);
})().catch(error=>{document.getElementById('die').dataset.error=String(error);console.error(error)});
