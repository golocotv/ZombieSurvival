import {drawButtonLabel,installButtonArt} from './button-art.js';
import * as THREE from './vendor/three.module.min.js';
import {createCharacter} from './character.js';
import {createSurvivalScene} from './survival-scene.js';
import {bindControls} from './controls.js';
import {clamp,followDistance,smoothCameraDistance,horizontalLook,shotFeedback,FALL_SECONDS} from './simulation.js';
import {SCALE,toWorld,movementInput,createSurvival,perform,attack,worldRadius} from './adapter.js';
import * as C from './rules/config.js';
import * as G from './rules/game.js';
import {installViewportFit} from './viewport.js';
const $=id=>document.getElementById(id),canvas=$('scene');let renderer;
installViewportFit($('game'));
installButtonArt($('game'));
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('error').hidden=false;throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new THREE.Scene(),dayColor=new THREE.Color(0xaec9c9),nightColor=new THREE.Color(0x273e55);
scene.background=dayColor.clone();scene.fog=new THREE.FogExp2(dayColor,.035);
const hemi=new THREE.HemisphereLight(0xe4f2ff,0x78845e,2.0);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe4b9,2.15);sun.position.set(-10,18,7);scene.add(sun);
const character=createCharacter();scene.add(character.root);
const shadow=new THREE.Mesh(new THREE.CircleGeometry(.31,18).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x172719,opacity:.24,transparent:true,depthWrite:false}));scene.add(shadow);
const marker=new THREE.Mesh(new THREE.RingGeometry(.48,.52,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xd3f0a2,transparent:true,opacity:.85,side:THREE.DoubleSide}));marker.visible=false;scene.add(marker);
const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,0),new THREE.Vector3(0,0,1)]),new THREE.LineBasicMaterial({color:0xffe4a2,transparent:true,opacity:.42}));scene.add(line);
const camera=new THREE.PerspectiveCamera(52,1,.08,100),lookAt=new THREE.Vector3(),desired=new THREE.Vector3(),reticlePos=new THREE.Vector3();
let game=createSurvival(),visual=createSurvivalScene(scene,game),started=false,shownStatus='initial',yaw=-Math.PI/2,targetYaw=yaw,pitch=.30,cameraDistance=5.3,face=-Math.PI/2,inspect=false,last=performance.now(),poseTime=0,pose='IDLE',shotAge=Infinity,light=0,lookGrace=0,wasMoving=false,frameCount=0,startTime=performance.now(),fps=0,contextLost=false;
const active=()=>started&&game.status==='playing'&&!inspect&&!contextLost;
const angle=(a,b,k,dt)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*(1-Math.exp(-k*dt));
function say(msg){game.notice=msg;game.noticeTime=2;}
function doAction(name){if(!active())return;if(name==='chop'){if(game.phase!=='day'){say('Gather wood during daylight');return;}const t=game.trees.find(t=>G.dist(t,game.p)<C.TREE.reach);if(perform(game,name)){if(t)face=Math.atan2(t.x-game.p.x,t.y-game.p.y);pose='GATHER';poseTime=.45;} }else if(!perform(game,name)){if(name==='build'&&game.phase!=='day')say('Build walls during daylight');if(name==='pickup'&&game.phase!=='night')say('Pistol appears at night');if(name==='heal'&&game.food===0)say('Collect meat to heal');}}
const input=bindControls({root:$('game'),canvas,pad:$('pad'),stick:$('stick'),run:$('run'),gather:$('gather'),fire:$('fire'),onGather:()=>doAction('chop'),onAction:doAction,active,canLook:()=>active()||inspect,onReset:()=>{poseTime=0;shotAge=Infinity;}});
document.documentElement.setAttribute('data-game-touch-ready','');
for(const button of document.querySelectorAll('[data-action]'))if(button.id!=='gather')button.addEventListener('click',()=>doAction(button.dataset.action));
$('fire').addEventListener('click',e=>{if(e.detail===0&&active())fireAttack();});
function fireAttack(){if(!active()||game.phase!=='night')return;const ok=attack(game,yaw);if(ok){face=Math.PI-yaw;pose=C.WEAPONS[game.weapon][0]?'FIRE':'ATTACK';poseTime=.24;if(pose==='FIRE')shotAge=0;}}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.fov=w<h?57:51;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);new ResizeObserver(resize).observe($('game'));resize();
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;input.reset();$('error').hidden=false;});canvas.addEventListener('webglcontextrestored',()=>location.reload());
function resetGame(){input.reset();visual.dispose();game=createSurvival();visual=createSurvivalScene(scene,game);started=true;shownStatus=null;yaw=targetYaw=-Math.PI/2;pitch=.30;face=-Math.PI/2;poseTime=0;shotAge=Infinity;character.resetPose();inspect=false;drawButtonLabel($('inspect'),'Character');cameraDistance=5.3;camera.userData.initialized=false;last=performance.now();say('Day 1 — gather wood and prepare');}
$('start').addEventListener('click',resetGame);$('reset').addEventListener('click',()=>{if(!started||game.status!=='playing'||confirm('Restart from Day 1?'))resetGame();});
$('inspect').addEventListener('click',()=>{if(!started||game.status!=='playing')return;inspect=!inspect;input.reset();drawButtonLabel($('inspect'),inspect?'Resume':'Character');if(inspect){targetYaw=-face;pitch=.13;say('Character view — game paused');}else{targetYaw=Math.PI-face;pitch=.30;}});
function overlay(){
 if(!started)return;
 if(game.status===shownStatus)return;
 if((game.status==='upgrade'||game.status==='won')&&Object.values(visual.zombieViews).some(p=>p.retired.some(d=>d.age<FALL_SECONDS)))return;
 shownStatus=game.status;input.reset();
 $('overlay').hidden=game.status==='playing';if(game.status==='playing')return;
 $('upgrades').replaceChildren();$('start').hidden=game.status==='upgrade';
 if(game.status==='upgrade'){
  $('title').textContent='Night survived!';$('message').textContent='Choose an upgrade for Day '+game.night+'.';
  for(const name of game.upgradeChoices){const b=document.createElement('button');$('upgrades').append(b);drawButtonLabel(b,name);b.onclick=()=>{G.applyUpgrade(game,name);last=performance.now();};}
 }else{
  $('title').textContent=game.status==='won'?'You survived!':'Game over';$('message').textContent=game.status==='won'?'All ten nights completed.':({fuel:'The campfire ran out of fuel.',fire:'Zombies destroyed the campfire.',player:'You were overrun.'}[game.endReason]||'The campfire was lost.');
  drawButtonLabel($('start'),'Play again');
 }
}
function set(id,value){const e=$(id);const str=String(value);if(e.textContent!==str)e.textContent=str;}
function meter(name,v,max,text){set(name+'Value',text);const pct=clamp(Math.ceil(v/max*100),0,100)+'%';const e=$(name+'Bar');if(e.style.width!==pct)e.style.width=pct;}
function hud(){
 const night=game.phase==='night',pos=game.p;document.getElementById('game').classList.toggle('night',night);
 set('phase',(night?'Night ':'Day ')+game.night+' / '+C.NIGHTS);set('timer',night?(game.zombies.length+game.queue.length)+' zombies left':Math.max(0,Math.ceil(game.time))+'s until dark');
 meter('fuel',game.fuel,C.FIRE.maxFuel,Math.max(0,Math.ceil(game.fuel))+'%');meter('fire',game.fireHp,C.FIRE.hp,Math.max(0,Math.ceil(game.fireHp))+'%');meter('hp',game.hp,game.maxHp,Math.max(0,Math.ceil(game.hp))+'/'+game.maxHp);
 for(const id of ['wood','food','ammo','weapon'])set(id,game[id]);
 set('notice',game.noticeTime>0?game.notice:'');$('notice').style.opacity=game.noticeTime>0?'1':'0';
 const nearTree=game.trees.find(t=>G.dist(t,pos)<C.TREE.reach),nearFire=G.dist(pos,G.fire)<C.FIRE.reach,nearChest=game.chests.some(t=>!t.open&&G.dist(t,pos)<C.CHEST.reach),d=G.dist(pos,G.fire);
 const nearLoot=game.loot.some(l=>G.dist(l,pos)<130);
 const ready={gather:!night&&!!nearTree,fuel:nearFire&&game.wood>0&&game.fuel<C.FIRE.maxFuel,wall:!night&&d>=C.WALLS.minBuildDistance&&d<=C.WALLS.maxBuildDistance,pickup:night&&!game.nightWeaponTaken&&nearFire,chest:nearChest,switch:game.inventory.length>1,heal:game.food>0&&game.hp<game.maxHp};
 for(const [id,v] of Object.entries(ready)){$(id).classList.toggle('ready',!!v);$(id).disabled=!active()||id==='pickup'&&!night||id==='gather'&&night||id==='wall'&&night;}
 $('fire').disabled=!active()||!night;$('run').disabled=!active();
 set('state',inspect?'PAUSED':night?'NIGHT':'DAY');set('prompt',inspect?'Drag to inspect · Resume to play':night?(!game.nightWeaponTaken?'Collect the pistol by the fire':nearLoot?'Walk over glowing loot to collect':'Drag to aim · Hold Attack'):nearLoot?'Walk over glowing loot to collect':nearTree?'Tree in reach · Chop':nearChest?'Chest in reach · Open':'Gather wood · Keep the fire alive');
 marker.visible=!!nearTree&&!night&&!inspect;if(marker.visible){const p=toWorld(nearTree);marker.position.set(p.x,.025,p.z);}
}
function frame(now){
 requestAnimationFrame(frame);if(contextLost)return;const dt=Math.min(.10,Math.max(0,(now-last)/1000));last=now;
 const c=input.state,look=c.readLook();if(look.x||look.y){targetYaw=horizontalLook(targetYaw,look.x);pitch=clamp(pitch+look.y*.0035,.09,.70);lookGrace=1.6;}lookGrace=Math.max(0,lookGrace-dt);yaw=angle(yaw,targetYaw,15,dt);
 shotAge+=dt;
 const m=c.movement(),mag=Math.hypot(m.x,m.y),before=toWorld(game.p);let speed=0,mode='IDLE';
 if(active()){
  const move=movementInput(m,yaw,c.running);
  let remaining=dt;while(remaining>0&&game.status==='playing'){const step=Math.min(.03,remaining);G.update(game,step,move);remaining-=step;}
  const pos=toWorld(game.p);speed=dt>0?Math.hypot(pos.x-before.x,pos.z-before.z)/dt:0;
  if(mag>.1){face=angle(face,Math.atan2(move.dx,move.dy),17,dt);mode=c.running?'RUN':'WALK';}
  if(wasMoving&&mag<=.1&&game.phase==='day'&&lookGrace===0&&c.lookId===null)targetYaw=Math.PI-face;
  wasMoving=mag>.1;
  if(c.firing)fireAttack();
 }
 if(game.status!=='playing'){poseTime=0;shotAge=Infinity;}
 if(poseTime>0){poseTime=Math.max(0,poseTime-dt);mode=pose;if(pose==='FIRE'||pose==='ATTACK')face=Math.PI-yaw;}
 const armedAim=active()&&game.phase==='night'&&C.WEAPONS[game.weapon][0]>0;
 if(armedAim){face=Math.PI-yaw;if(mode==='FIRE')mode=mag>.1?(c.running?'RUN':'WALK'):'IDLE';}
 const feedback=shotFeedback(shotAge);
 const pos=toWorld(game.p);character.root.position.set(pos.x,0,pos.z);character.root.rotation.y=face;character.setWeapon(game.weapon);character.animate(dt,mode,speed,1-poseTime/.45,{aiming:armedAim,recoil:armedAim?feedback.recoil:0,flash:armedAim&&feedback.flash});shadow.position.set(pos.x,.021,pos.z);
 const dark=game.phase==='night'?1:clamp((12-game.time)/12,0,1)*.75;light=THREE.MathUtils.lerp(light,dark,1-Math.exp(-1.8*dt));scene.background.copy(dayColor).lerp(nightColor,light);scene.fog.color.copy(scene.background);hemi.intensity=2.0-1.25*light;sun.intensity=2.15-1.94*light;
 const dir={x:-Math.sin(yaw),z:Math.cos(yaw)};
 cameraDistance=smoothCameraDistance(cameraDistance,followDistance(camera.aspect,inspect),dt);
 const focusY=inspect?.95:1.0,height=focusY+Math.sin(pitch)*cameraDistance+.38;
 desired.set(pos.x+dir.x*cameraDistance,height,pos.z+dir.z*cameraDistance);
 camera.position.copy(desired);visual.forest.hideOccluders(pos,camera.position);
 const lead=inspect?0:game.phase==='night'?1.4:.45;lookAt.set(pos.x-dir.x*lead,focusY,pos.z-dir.z*lead);camera.lookAt(lookAt);
 visual.sync(game,dt,now/1000,camera);
 const aiming=active()&&game.phase==='night';line.visible=aiming;const range=worldRadius(C.WEAPONS[game.weapon][4]);
 if(aiming){line.position.set(pos.x,.045,pos.z);line.rotation.y=Math.PI-yaw;line.scale.z=Math.min(range,6);reticlePos.set(pos.x-dir.x*Math.min(range,4),1.18,pos.z-dir.z*Math.min(range,4)).project(camera);$('reticle').hidden=reticlePos.z>1||Math.abs(reticlePos.x)>1||Math.abs(reticlePos.y)>1;$('reticle').style.left=(reticlePos.x*.5+.5)*100+'%';$('reticle').style.top=(-reticlePos.y*.5+.5)*100+'%';}else $('reticle').hidden=true;
 hud();overlay();renderer.render(scene,camera);
 frameCount++;if(now-startTime>1000){fps=frameCount/((now-startTime)/1000);frameCount=0;startTime=now;}
}
window.__preview={get state(){return {x:toWorld(game.p).x,z:toWorld(game.p).z,wood:game.wood,ammo:game.ammo,food:game.food,phase:game.phase,night:game.night,time:game.time,status:game.status,weapon:game.weapon,zombies:game.zombies.length,queue:game.queue.length,fuel:game.fuel,fireHp:game.fireHp,hp:game.hp,walls:game.walls.filter(Boolean).length,face,yaw,cameraDistance,loot:game.loot.length,corpses:Object.values(visual.zombieViews).reduce((sum,p)=>sum+p.retired.length,0),viewportScale:window.visualViewport?.scale??1,fps,triangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls};},get treeCount(){return game.trees.length;}};
requestAnimationFrame(frame);
