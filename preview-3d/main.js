import * as THREE from './vendor/three.module.min.js';
import {createCharacter} from './character.js';
import {createWorld} from './world.js';
import {bindControls} from './controls.js';
import {WALK_SPEED,RUN_SPEED,GATHER_SECONDS,clamp,moveRelative,movePlayer,nearestTree,cameraClearance,finishGather} from './simulation.js';
const $=id=>document.getElementById(id);
const canvas=$('scene');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('error').hidden=false;throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
const scene=new THREE.Scene();scene.background=new THREE.Color(0xaec9c9);scene.fog=new THREE.FogExp2(0xaec9c9,.028);
scene.add(new THREE.HemisphereLight(0xe4f2ff,0x78845e,2.0));const sunlight=new THREE.DirectionalLight(0xffe4b9,2.15);sunlight.position.set(-10,18,7);scene.add(sunlight);
const world=createWorld(scene),character=createCharacter();scene.add(character.root);
const shadow=new THREE.Mesh(new THREE.CircleGeometry(.33,18).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x172719,opacity:.25,transparent:true,depthWrite:false}));shadow.position.y=.023;scene.add(shadow);
const marker=new THREE.Mesh(new THREE.RingGeometry(.48,.52,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xd3f0a2,transparent:true,opacity:.85,side:THREE.DoubleSide}));marker.position.y=.031;marker.visible=false;scene.add(marker);
const camera=new THREE.PerspectiveCamera(52,1,.08,115);const lookAt=new THREE.Vector3(),desired=new THREE.Vector3();let yaw=0,targetYaw=0,pitch=.30,cameraDistance=5.3,face=Math.PI,pos={x:0,z:0},wood=0,action=null,inspect=false,last=performance.now(),noticeUntil=performance.now()+5500,mode='IDLE',frameCount=0,start=performance.now(),fps=0,lookGrace=0,wasMoving=false;
const allObstacles=[...world.trees,...world.rocks];
function say(msg,ms=1800){$('notice').textContent=msg;$('notice').style.opacity=1;noticeUntil=performance.now()+ms;}
function gather(){if(action)return;const tree=nearestTree(world.trees,pos.x,pos.z);if(!tree){say('Move closer to a pine first.');return;}inspect=false;$('inspect').textContent='Character';action={tree,time:0};say('Gathering wood…',1000);}
function cancelGather(){if(action){action=null;say('Gathering interrupted.');}}
const input=bindControls({canvas,pad:$('pad'),stick:$('stick'),run:$('run'),gather:$('gather'),onGather:gather,onReset:cancelGather});
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.fov=w<h?57:51;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();input.reset();$('error').hidden=false;});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
$('reset').addEventListener('click',()=>{input.reset();world.reset();pos={x:0,z:0};wood=0;$('wood').textContent=wood;yaw=targetYaw=0;pitch=.30;face=Math.PI;action=null;inspect=false;$('inspect').textContent='Character';say('Forest reset.');});
$('inspect').addEventListener('click',()=>{inspect=!inspect;input.reset();$('inspect').textContent=inspect?'Back to game':'Character';if(inspect){targetYaw=-face;pitch=.12;say('Drag to inspect your character from any angle.',3000);}else{targetYaw=Math.PI-face;pitch=.30;}});
const angle=(a,b,k,dt)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*(1-Math.exp(-k*dt));
function frame(now){
  requestAnimationFrame(frame);const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
  const c=input.state,look=c.readLook();if(look.x||look.y){targetYaw-=look.x*.0055;pitch=clamp(pitch+look.y*.0035,.09,.79);lookGrace=1.6;}
  lookGrace=Math.max(0,lookGrace-dt);
  yaw=angle(yaw,targetYaw,15,dt);
  const m=c.movement(),mag=Math.hypot(m.x,m.y);if(mag>.1&&inspect){inspect=false;$('inspect').textContent='Character';}
  let speed=0;mode='IDLE';
  if(action){if(mag>.1)cancelGather();else{action.time+=dt;face=angle(face,Math.atan2(action.tree.x-pos.x,action.tree.z-pos.z),15,dt);mode='GATHER';if(action.time>=GATHER_SECONDS){if(finishGather(action.tree)){wood++;$('wood').textContent=wood;world.updateTree(action.tree);say(action.tree.hits?'Wood +1':'Tree harvested · Wood +1');}action=null;}}}
  if(!action&&mag>.1){const v=moveRelative(m.x,m.y,yaw);const desiredSpeed=(c.running?RUN_SPEED:WALK_SPEED)*mag;const newPos=movePlayer(pos,v.x*desiredSpeed/mag*dt,v.z*desiredSpeed/mag*dt,allObstacles);speed=dt>0?Math.hypot(newPos.x-pos.x,newPos.z-pos.z)/dt:0;pos=newPos;face=angle(face,Math.atan2(v.x,v.z),17,dt);mode=speed<.07?'IDLE':c.running?'RUN':'WALK';}
  if(wasMoving&&mag<=.1&&!inspect&&!action&&lookGrace===0&&c.lookId===null)targetYaw=Math.PI-face;
  wasMoving=mag>.1;
  character.root.position.set(pos.x,0,pos.z);character.root.rotation.y=face;character.animate(dt,mode,speed,action?clamp(action.time/GATHER_SECONDS,0,1):0);shadow.position.set(pos.x,.023,pos.z);
  const nearest=nearestTree(world.trees,pos.x,pos.z);marker.visible=!!nearest&&!inspect;if(nearest)marker.position.set(nearest.x,.031,nearest.z);$('gather').classList.toggle('ready',!!nearest&&!action);
  const status=mode==='WALK'?'WALKING':mode==='RUN'?'RUNNING':mode==='GATHER'?'GATHERING':'IDLE';if($('state').textContent!==status)$('state').textContent=status;
  const prompt=inspect?'Character view':action?'Chopping tree…':nearest?'Tree in reach · Gather':'Find a tree';if($('prompt').textContent!==prompt)$('prompt').textContent=prompt;
  if(now>noticeUntil)$('notice').style.opacity=0;
  // camera yaw is the direction from the player toward the camera.
  const dir={x:-Math.sin(yaw),z:Math.cos(yaw)};
  const max=inspect?3.35:(camera.aspect<.8?5.85:5.1);
  const clear=cameraClearance(pos,dir,max,allObstacles);const goal=clear;
  cameraDistance=goal<cameraDistance?goal:THREE.MathUtils.lerp(cameraDistance,goal,1-Math.exp(-5*dt));
  const focusY=inspect?.94:1.0;const height=focusY+Math.sin(pitch)*cameraDistance+.38;
  desired.set(pos.x+dir.x*cameraDistance,height,pos.z+dir.z*cameraDistance);
  if(!camera.userData.initialized){camera.position.copy(desired);camera.userData.initialized=true;}else camera.position.lerp(desired,1-Math.exp(-18*dt));
  lookAt.set(pos.x,focusY,pos.z);camera.lookAt(lookAt);renderer.render(scene,camera);
  frameCount++;if(now-start>1000){fps=frameCount/((now-start)/1000);frameCount=0;start=now;}
}
window.__preview={get state(){return {x:pos.x,z:pos.z,wood,mode,face,yaw,fps,triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls};},get treeCount(){return world.trees.length;}};
requestAnimationFrame(frame);
