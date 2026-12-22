import * as THREE from './vendor/three.module.min.js';
import * as C from './rules/config.js';
import * as G from './rules/game.js';
import {toWorld,worldRadius,scenery} from './adapter.js';
import {createWorld} from './world.js';
import {createCharacter} from './character.js';
const m=(color)=>new THREE.MeshStandardMaterial({color,roughness:1,flatShading:true});
const stone=m(0x747b77),wood=m(0x80502f),trim=m(0xc69a59),dark=m(0x373c3d),meat=m(0xc8847e),ammo=m(0xd8b45b);
const flameMat=new THREE.MeshBasicMaterial({color:0xffa330}),flameCore=new THREE.MeshBasicMaterial({color:0xffed7d}),shotMat=new THREE.MeshBasicMaterial({color:0xffe9a4});
const boxGeo=new THREE.BoxGeometry(1,1,1),rockGeo=new THREE.DodecahedronGeometry(1,0),cylGeo=new THREE.CylinderGeometry(.75,1,1,6),coneGeo=new THREE.ConeGeometry(1,1,6);
function piece(g,geo,material,x,y,z,sx=1,sy=1,sz=1){const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o;}
function chest(){const root=new THREE.Group();piece(root,boxGeo,wood,0,.18,0,.57,.35,.36);const lid=new THREE.Group();lid.position.set(0,.36,-.18);root.add(lid);piece(lid,boxGeo,trim,0,.045,.18,.61,.09,.39);piece(root,boxGeo,trim,0,.19,.19,.09,.15,.025);return {root,lid};}
function loot(){const root=new THREE.Group();piece(root,rockGeo,meat,0,.18,0,.15,.09,.13);const a=piece(root,boxGeo,ammo,.17,.15,0,.13,.16,.12);const w=piece(root,boxGeo,dark,-.18,.15,0,.09,.08,.32);return {root,a,w};}
function projectile(){const root=new THREE.Group();piece(root,boxGeo,shotMat,0,.95,0,.025,.025,.23);return {root};}
function pooled(parent,make){
  const active=new Map(),free=[];
  function sync(items,update){const set=new Set(items);for(const [key,v] of active)if(!set.has(key)){v.root.visible=false;active.delete(key);free.push(v);}
    for(const item of items){let v=active.get(item);if(!v){v=free.pop()||make();if(!v.root.parent)parent.add(v.root);v.root.visible=true;active.set(item,v);}update(v,item);}
  }
  return {sync,active,clear(){sync([],()=>{});}};
}
export function createSurvivalScene(scene,s){
  const forest=createWorld(scene,scenery(s)),root=new THREE.Group();scene.add(root);
  const fire=new THREE.Group();root.add(fire);
  for(let i=0;i<10;i++){const a=i*Math.PI/5;piece(fire,rockGeo,stone,Math.cos(a)*.48,.10,Math.sin(a)*.48,.20,.14,.19);}
  for(let i=0;i<3;i++){const a=i*Math.PI/3;const log=piece(fire,cylGeo,wood,0,.13,0,.085,.71,.085);log.rotation.set(Math.PI/2,0,a);log.rotation.order='YXZ';log.rotation.set(Math.PI/2,a,0);}
  const flames=[];for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const f=piece(fire,coneGeo,i===0?flameCore:flameMat,Math.cos(a)*.13,.44,Math.sin(a)*.13,.20,.66,.20);flames.push(f);}
  const fireLight=new THREE.PointLight(0xffa14b,0,10,1.4);fireLight.position.set(0,1.0,0);fire.add(fireLight);
  const fireGlow=piece(fire,new THREE.CircleGeometry(1,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffbe68,transparent:true,opacity:.08,depthWrite:false}),0,.019,0,2.9,1,2.9);
  const walls=[];
  for(let j=0;j<C.WALLS.slots;j++){
    const group=new THREE.Group(),material=m(0x9c7149);root.add(group);
    const r=worldRadius(C.WALLS.radius),angle=j*Math.PI*2/C.WALLS.slots,span=Math.PI*2/C.WALLS.slots;
    for(let k=0;k<7;k++){const a=angle-span/2+(k+.5)*span/7;const x=r*Math.cos(a),z=r*Math.sin(a);piece(group,cylGeo,material,x,.47,z,.17,.94,.17);piece(group,coneGeo,material,x,1.03,z,.17,.23,.17);}
    group.visible=false;walls.push({group,material});
  }
  const pickup=new THREE.Group();root.add(pickup);piece(pickup,boxGeo,dark,0,.14,0,.12,.10,.34);piece(pickup,boxGeo,dark,0,.06,-.08,.12,.14,.1);piece(pickup,new THREE.RingGeometry(.22,.28,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xf5d478,side:THREE.DoubleSide}),0,.025,0);pickup.position.set(.69,0,-.12);
  const chestViews=pooled(root,chest),lootViews=pooled(root,loot),shotViews=pooled(root,projectile);
  const zombieViews={};for(const type of Object.keys(C.ZOMBIES)){zombieViews[type]=pooled(root,()=>{const actor=createCharacter(type);const base=actor.root.scale.clone();actor.root.scale.copy(base.multiplyScalar(C.ZOMBIES[type].scale));const bar=new THREE.Group();bar.position.y=1.91;actor.root.add(bar);piece(bar,boxGeo,dark,0,0,0,.47,.054,.025);const hp=piece(bar,boxGeo,new THREE.MeshBasicMaterial({color:type==='boss'?0xf6aa4d:0xd8e3ad}),0,0,.016,.43,.032,.02);return {root:actor.root,actor,hp,bar,last:null};});}
  let liveTreeSet=new Set(s.trees);
  function sync(state,dt,time,camera){
    if(state.trees.length!==liveTreeSet.size){liveTreeSet=new Set(state.trees);for(const t of forest.trees)if(t.hits>0&&!liveTreeSet.has(t.source)){t.hits=0;forest.updateTree(t);}}
    const lit=state.fuel>0&&state.fireHp>0;const f=Math.max(0,state.fuel/C.FIRE.maxFuel);
    flames.forEach((x,i)=>{x.visible=lit;x.scale.y=(.30+.48*f)*(1+.14*Math.sin(time*9+i*2));x.position.y=.20+x.scale.y*.4;x.rotation.z=.10*Math.sin(time*5+i);});
    fireLight.intensity=lit?(state.phase==='night'?17:3)*(.55+.45*f)*(1+.055*Math.sin(time*10)):0;fireGlow.visible=lit&&state.phase==='night';
    walls.forEach((w,i)=>{const a=state.walls[i];w.group.visible=!!a;if(a)w.material.color.setHex(a.hp<C.WALLS.hp*.35?0x574632:a.hp<C.WALLS.hp*.7?0x876849:0x9c7149);});
    pickup.visible=state.phase==='night'&&!state.nightWeaponTaken;pickup.rotation.y=time*.6;
    chestViews.sync(state.chests,(v,c)=>{const p=toWorld(c);v.root.position.set(p.x,0,p.z);v.lid.rotation.x=c.open?-1.05:0;});
    lootViews.sync(state.loot,(v,l)=>{const p=toWorld(l);v.root.position.set(p.x,.04+.035*Math.sin(time*4),p.z);v.root.rotation.y=time*.65;v.a.visible=l.ammo;v.w.visible=l.weapon;});
    shotViews.sync(state.shots,(v,b)=>{const p=toWorld(b);v.root.position.set(p.x,0,p.z);v.root.rotation.y=Math.atan2(b.vx,b.vy);});
    for(const [type,pool] of Object.entries(zombieViews))pool.sync(state.zombies.filter(z=>z.type===type),(v,z)=>{const p=toWorld(z);const previous=v.last;const dx=previous&&previous.key===z?p.x-previous.x:0,dz=previous&&previous.key===z?p.z-previous.z:0;v.root.position.set(p.x,0,p.z);if(Math.hypot(dx,dz)>.00001)v.root.rotation.y=Math.atan2(dx,dz);else if(z.attacking){const target=G.dist(z,state.p)<C.ZOMBIE_AGGRO_RADIUS?toWorld(state.p):{x:0,z:0};v.root.rotation.y=Math.atan2(target.x-p.x,target.z-p.z);}v.last={key:z,x:p.x,z:p.z};v.actor.animate(dt,z.attacking?'ATTACK':'WALK',worldRadius(C.ZOMBIES[type].speed),.5);const pct=Math.max(0,z.hp/z.maxHp);v.hp.scale.x=.43*pct;v.hp.position.x=-.215+.215*pct;if(camera)v.bar.rotation.y=Math.atan2(camera.position.x-p.x,camera.position.z-p.z)-v.root.rotation.y;});
  }
  function dispose(){forest.dispose();scene.remove(root);root.traverse(o=>{if(o.isMesh){if(![boxGeo,rockGeo,cylGeo,coneGeo].includes(o.geometry))o.geometry.dispose();if(![stone,wood,trim,dark,meat,ammo,flameMat,flameCore,shotMat].includes(o.material)&&!o.material.userData?.sharedCharacter)o.material.dispose();}});}
  return {forest,root,sync,dispose,zombieViews,walls,pickup,fireLight};
}
