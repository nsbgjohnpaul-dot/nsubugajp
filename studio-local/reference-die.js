(async function referenceDie(){
 const canvas=document.getElementById('die');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const innerPage=canvas.hasAttribute('data-inner-die');
 const dock=document.querySelector('[data-die-dock]');
 let travel=0,touchY=null,wheelImpulse=0;
 const fixedPage=()=>document.documentElement.scrollHeight<=innerHeight+2 ||
  getComputedStyle(document.documentElement).overflowY==='hidden';
 function moveDie(delta){
  if(!dock){wheelImpulse=Math.max(-500,Math.min(500,wheelImpulse+delta));return;}
  travel=Math.min(1,Math.max(0,travel+delta/Math.max(150,innerHeight*.42)));
 }
 if(innerPage){
  const interactive=target=>target.closest('dialog,.idea-project,.home-mobile-menu,textarea,select,[contenteditable=true]');
  addEventListener('wheel',event=>{
   if(event.ctrlKey||interactive(event.target)||!event.deltaY)return;
   if(!fixedPage())return;
   const card=event.target.closest('.contact-card');
   if(card&&card.scrollHeight>card.clientHeight+1&&
     (event.deltaY>0?card.scrollTop+card.clientHeight<card.scrollHeight-1:card.scrollTop>0))return;
   event.preventDefault();event.stopPropagation();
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
 renderer.setPixelRatio(devicePixelRatio);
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
const atlas=document.createElement('canvas');atlas.width=2048;atlas.height=1024;
const ink=atlas.getContext('2d');
const menuLabels=['Projects','About','Idea Box','Contact'];
const nameLabel='Nsubuga John Paul';
const homeLabel=menuLabels.push('Home')-1;
const faceLabels=[0,1,2,3,null,homeLabel];
function drawLettering(){
 ink.clearRect(0,0,atlas.width,atlas.height);
 faceLabels.forEach((item,i)=>{
  ink.save();
  ink.translate(i%4*512+256,Math.floor(i/4)*512+256);
  ink.fillStyle='white';ink.textAlign='center';ink.textBaseline='middle';
  ink.letterSpacing='0px';
  if(item===null){
   const [first,...rest]=nameLabel.split(' ');
   ink.font='700 103px Caveat, "Segoe Print", cursive';
   ink.fillText(first,0,-46,318);
   ink.fillText(rest.join(' '),0,42,318);
  }else{
   ink.font='700 124px Caveat, "Segoe Print", cursive';
   ink.fillText(menuLabels[item],0,0,345);
  }
  ink.restore();
 });
}
 await document.fonts.load('700 124px Caveat');
 drawLettering();
 const lettering=new T.CanvasTexture(atlas);
 lettering.flipY=false;lettering.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 // Recover the twelve pentagons, placing each label on opposite sides.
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
 const material=new T.MeshPhysicalMaterial({color:0xff4500,toneMapped:false,roughness:.16,metalness:.08,clearcoat:1,clearcoatRoughness:.07,transparent:true});
 material.onBeforeCompile=shader=>{
  shader.uniforms.lettering={value:lettering};
  shader.vertexShader='varying vec2 faceUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n faceUV=uv;');
  shader.fragmentShader='varying vec2 faceUV; uniform sampler2D lettering;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),texture2D(lettering,faceUV).a);');
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 reflection=reflect(-normalize(vViewPosition),normal);
   float softbox=pow(max(0.,dot(reflection,normalize(vec3(-.72,.6,.38)))),14.);
   float ribbon=(1.-smoothstep(.024,.082,abs(reflection.y-.64+.2*reflection.x)))*smoothstep(-.3,.25,reflection.z);
   float rimLight=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
   outgoingLight+=vec3(1.,.94,.9)*(.58*softbox+.88*ribbon+.24*rimLight);
   #include <opaque_fragment>
  `);
 };
 const mesh=new T.Mesh(geometry,material);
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
  camera.left=-w*unit/2;camera.right=-camera.left;
  camera.top=h*unit/2;camera.bottom=-camera.top;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  renderer.setSize(w,h);
 }
 resize();addEventListener('resize',resize);
 function roll(x,y){
  const length=Math.hypot(x,y);
  if(length>0)die.rotateOnWorldAxis(axis.set(-y,x,0).normalize(),length/(1.2*die.scale.x));
 }
 document.addEventListener('pointerdown',e=>{
  if(e.button!==0||e.target.closest('a,button'))return;
  ray.setFromCamera({x:2*e.clientX/w-1,y:1-2*e.clientY/h},camera);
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
  const goal=fixedPage()?travel:Math.min(1,Math.max(0,scroll/(h*.42)));
  progress+=(goal-progress)*damp;
  const p=progress;
  if(dock){
   const rect=dock.getBoundingClientRect();
   const diameter=Math.min(rect.width,rect.height,h*.26);
   const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
   die.scale.setScalar(diameter*unit/2.46);
   const startY=h+diameter/2+6;
   pos.set((x-w/2)*unit,(h/2-startY+(startY-y)*p)*unit,0);
  }else{
   // The reference homepage pins the center to the upper-left corner.
   die.scale.setScalar(small?.75:1);
   pos.set((50-w/2)*unit,(h/2-(small?0:50))*unit,0);
  }
  if(!reduce.matches){
   roll(pos.x-die.position.x,pos.y-die.position.y-(scroll-prev)*unit);
   inertia.y-=Math.max(-.14,Math.min(.14,wheelImpulse*unit*.04));wheelImpulse=0;
   roll(inertia.x,inertia.y);inertia.multiplyScalar(Math.exp(-3*dt));
   if(!drag){die.rotation.x+=dt*.2;die.rotation.z+=dt*.2}
  }
  die.quaternion.normalize();
  prev=scroll;die.position.copy(pos);
  const t=innerPage||reduce.matches?1:Math.min(1,(now-start)/2000);
  const enter=t===1?1:t<.5?Math.pow(2,20*t-10)/2:1-Math.pow(2,10-20*t)/2;
  mesh.material.opacity=enter;mesh.scale.setScalar(.5+enter*.5);
  mesh.rotation.y=-5*enter;mesh.rotation.x=2*enter;mesh.position.z=-2*(1-enter);
  if(!dock||p>.0001||canvas.dataset.visible==="yes")renderer.render(scene,camera);
  canvas.dataset.visible=!dock||p>.0001?"yes":"no";
  canvas.dataset.status='ready';
  requestAnimationFrame(draw);
 }
 draw(start);
})().catch(error=>{document.getElementById('die').dataset.error=String(error);console.error(error)});
