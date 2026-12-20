'use strict';
/* Lightweight 3D network globe for NetWiz authentication pages. */
const NWAuth3D={running:false,renderer:null,raf:0,observer:null,resize:null,root:null,scene:null,camera:null,group:null,mouse:{x:0,y:0},wanted:{x:0,y:0}};
NWAuth3D.visible=()=>{const el=document.getElementById('login-screen');return !!el&&getComputedStyle(el).display!=='none'};
NWAuth3D.mount=async function(){
  if(this.running||!this.visible())return;
  this.running=true;
  if(!V3.webgl()){this.running=false;return}
  try{await V3.load()}catch(e){this.running=false;return}
  if(!this.visible()){this.running=false;return}
  const THREE=window.THREE,host=document.querySelector('.login-bg');if(!host){this.running=false;return}
  const canvas=document.createElement('canvas');canvas.className='login-3d-canvas';canvas.setAttribute('aria-hidden','true');host.appendChild(canvas);this.root=host;
  const w=host.clientWidth||window.innerWidth,h=host.clientHeight||window.innerHeight;
  let renderer;try{renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})}catch(e){canvas.remove();this.running=false;return}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setSize(w,h);renderer.outputEncoding=THREE.sRGBEncoding;this.renderer=renderer;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,w/h,.1,100);camera.position.set(0,0,12);this.scene=scene;this.camera=camera;
  scene.add(new THREE.HemisphereLight(0xffffff,0x253b68,1.3));const key=new THREE.PointLight(0x60a5fa,2.2,30);key.position.set(3,4,6);scene.add(key);const cyan=new THREE.PointLight(0x22d3ee,1.3,20);cyan.position.set(-5,-2,3);scene.add(cyan);
  const group=new THREE.Group();const wide=w/Math.max(1,h)>1.05;group.position.set(wide?3.5:1.0,.1,0);scene.add(group);this.group=group;this._baseX=wide?3.5:1.0;
  const globe=new THREE.Mesh(new THREE.SphereGeometry(2.05,42,30),new THREE.MeshPhysicalMaterial({color:0x2563eb,metalness:.35,roughness:.28,transparent:true,opacity:.15,clearcoat:.9}));group.add(globe);
  const wire=new THREE.Mesh(new THREE.SphereGeometry(2.09,26,18),new THREE.MeshBasicMaterial({color:0x60a5fa,wireframe:true,transparent:true,opacity:.28}));group.add(wire);
  const ringMat=new THREE.MeshBasicMaterial({color:0x22d3ee,transparent:true,opacity:.42});
  const ring1=new THREE.Mesh(new THREE.TorusGeometry(2.55,.012,6,100),ringMat);ring1.rotation.set(.75,.25,.3);group.add(ring1);
  const ring2=new THREE.Mesh(new THREE.TorusGeometry(2.35,.009,6,100),new THREE.MeshBasicMaterial({color:0x3b82f6,transparent:true,opacity:.35}));ring2.rotation.set(1.15,.7,-.4);group.add(ring2);
  const pts=[],nodes=[];const count=52,golden=Math.PI*(3-Math.sqrt(5));
  for(let i=0;i<count;i++){const y=1-(i/(count-1))*2,r=Math.sqrt(1-y*y),a=golden*i;const p=new THREE.Vector3(Math.cos(a)*r*2.12,y*2.12,Math.sin(a)*r*2.12);pts.push(p);const m=new THREE.Mesh(new THREE.SphereGeometry(i%7===0?.065:.035,8,8),new THREE.MeshBasicMaterial({color:i%7===0?0x67e8f9:0x93c5fd}));m.position.copy(p);group.add(m);nodes.push(m)}
  const lines=[];for(let i=0;i<pts.length;i++){let best=[];for(let j=i+1;j<pts.length;j++){const d=pts[i].distanceTo(pts[j]);if(d<1.12)best.push({j,d})}best.sort((a,b)=>a.d-b.d).slice(0,2).forEach(x=>{const geo=new THREE.BufferGeometry().setFromPoints([pts[i],pts[x.j]]);const ln=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0x38bdf8,transparent:true,opacity:.20}));group.add(ln);lines.push({a:pts[i],b:pts[x.j],line:ln})})}
  const packets=[];for(let i=0;i<8;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.045,8,8),new THREE.MeshBasicMaterial({color:i%2?0x22d3ee:0xfbbf24}));group.add(m);packets.push({mesh:m,t:i/8,link:lines[i%lines.length]})}
  const resize=()=>{if(!this.renderer||!this.root)return;const nw=this.root.clientWidth||window.innerWidth,nh=this.root.clientHeight||window.innerHeight;renderer.setSize(nw,nh);camera.aspect=nw/nh;camera.updateProjectionMatrix()};this.resize=resize;window.addEventListener('resize',resize,{passive:true});
  const move=e=>{this.wanted.x=(e.clientX/window.innerWidth-.5)*.55;this.wanted.y=(e.clientY/window.innerHeight-.5)*.3};window.addEventListener('pointermove',move,{passive:true});this._move=move;
  let last=0;const tick=t=>{if(!this.running)return;this.raf=requestAnimationFrame(tick);if(!this.visible()){this.destroy();return}const dt=Math.min(.05,(t-last)/1000||0);last=t;if(!V3.reduced())group.rotation.y+=dt*.09;group.rotation.x+=(V3.reduced()?0:this.wanted.y-group.rotation.x)*.025;group.position.x+=((this._baseX||3.5)+this.wanted.x-group.position.x)*.025;group.position.y+=(.1-this.wanted.y*.25-group.position.y)*.025;packets.forEach(p=>{p.t=(p.t+dt*.18)%1;const v=p.link.a.clone().lerp(p.link.b,p.t);p.mesh.position.copy(v)});renderer.render(scene,camera)};
  this.raf=requestAnimationFrame(tick);
};
NWAuth3D.destroy=function(){if(!this.running)return;this.running=false;cancelAnimationFrame(this.raf);window.removeEventListener('resize',this.resize);if(this._move)window.removeEventListener('pointermove',this._move);if(this.scene){this.scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())}})}if(this.renderer){this.renderer.dispose();try{this.renderer.forceContextLoss()}catch(e){}this.renderer.domElement.remove()}this.renderer=null;this.scene=null;this.group=null;this.root=null};
NWAuth3D.observer=new MutationObserver(()=>{if(NWAuth3D.visible())NWAuth3D.mount();else NWAuth3D.destroy()});
NWAuth3D.observer.observe(document.getElementById('login-screen'),{attributes:true,attributeFilter:['style','class']});
document.addEventListener('DOMContentLoaded',()=>{if(NWAuth3D.visible())NWAuth3D.mount()});
