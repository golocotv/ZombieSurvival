import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../v5.5/vendor/three.module.min.js';
import * as G from '../v5.5/rules/game.js';
import * as C from '../v5.5/rules/config.js';
import {horizontalLook,shotFeedback,fallProgress,CORPSE_SECONDS} from '../v5.5/simulation.js';
import {aimPoint,attack,toWorld} from '../v5.5/adapter.js';
import {createCharacter} from '../v5.5/character.js';
import {createSurvivalScene} from '../v5.5/survival-scene.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
function night(seed=21){
  const state=G.createGame(seed);state.phase='night';state.queue=['normal'];state.spawnTimer=999;return state;
}
const enemy=(state,hp=2)=>({type:'normal',x:state.p.x+52,y:state.p.y,hp,maxHp:hp,radius:C.ZOMBIES.normal.radius,attacking:false});
test('right look delta turns camera and attack heading right at all starting yaws',()=>{
  const p={x:1100,y:1100};
  for(const yaw of [-2,-1,0,1,2]){
    const before=aimPoint(p,yaw),r=aimPoint(p,horizontalLook(yaw,40)),l=aimPoint(p,horizontalLook(yaw,-40));
    const right={x:Math.cos(yaw),y:Math.sin(yaw)};
    const projection=(v)=>(v.x-before.x)*right.x+(v.y-before.y)*right.y;
    assert(projection(r)>0);assert(projection(l)<0);assert.equal(horizontalLook(yaw,0),yaw);
  }
  assert.match(read('v5.5/main.js'),/targetYaw=horizontalLook\(targetYaw,look.x\)/);
  assert.match(read('v5.5/main.js'),/pitch=clamp\(pitch\+look.y\*\.0035/);
});
test('firearm ready posture points the muzzle forward, flash is brief and dry fire cannot shoot',()=>{
  const state=night();state.weapon='Pistol';state.ammo=0;
  assert.equal(attack(state,0),false);assert.equal(state.shots.length,0);
  assert.deepEqual(shotFeedback(Infinity),{flash:false,recoil:0});
  state.ammo=2;assert.equal(attack(state,0),true);assert.equal(state.ammo,1);assert.equal(state.shots.length,1);
  assert.equal(shotFeedback(0).flash,true);assert(shotFeedback(.04).recoil>0);
  assert.deepEqual(shotFeedback(.2),{flash:false,recoil:0});
  const actor=createCharacter();actor.setWeapon('Rifle');
  for(let i=0;i<60;i++)actor.animate(1/60,'IDLE',0,0,{aiming:true});
  actor.root.updateMatrixWorld(true);
  const dir=actor.muzzles.Rifle.parent.getWorldDirection(new THREE.Vector3());
  assert(dir.z>.91,JSON.stringify(dir));assert(!actor.muzzles.Rifle.visible);
  actor.animate(.01,'IDLE',0,0,{aiming:true,...shotFeedback(0)});
  assert(actor.muzzles.Rifle.visible);assert(!actor.muzzles.Pistol.visible);
  actor.animate(.01,'WALK',1,0,{aiming:true,...shotFeedback(.2)});assert(!actor.muzzles.Rifle.visible);
});
test('real kill leaves meat plus independent optional loot and does not keep dead zombie in wave',()=>{
  for(const [r1,r2,ammo,weapon] of [[.1,.01,true,true],[.1,.9,true,false],[.9,.01,false,true],[.9,.9,false,false]]){
    const s=night();s.zombies=[enemy(s)];let seq=[r1,r2,0];s.rng=()=>seq.shift()??.9;
    assert(G.shoot(s,s.p.x+100,s.p.y));assert(s.zombies[0].hp<=0);
    assert.equal(s.loot.length,1);assert.equal(s.loot[0].ammo,ammo);assert.equal(s.loot[0].weapon,weapon);
    G.update(s,.01,{});assert.equal(s.zombies.length,0);
    assert.equal(s.food,0);const drop=s.loot[0];s.p.x=drop.x;s.p.y=drop.y;
    G.update(s,.01,{});assert.equal(s.food,1);assert.equal(s.loot.length,0);
    assert.equal(s.ammo,ammo?C.LOOT.ammoAmount:0);assert.equal(s.inventory.length,weapon?2:1);
  }
  assert.equal(C.LOOT.ammoChance,.30);assert.equal(C.LOOT.weaponChance,.05);
});
test('zombie actual damage flashes, actual death falls, loot remains and zombie pool safely reuses body',()=>{
  const s=night();const z=enemy(s,4);s.zombies=[z];s.rng=()=>.01;
  const scene=new THREE.Scene(),visual=createSurvivalScene(scene,s),pool=visual.zombieViews.normal;
  const sync=(dt=.016)=>visual.sync(s,dt,0,null);
  sync();const view=pool.active.get(z);assert(view&&view.root.visible);assert(view.bar.visible);
  assert(G.shoot(s,s.p.x+100,s.p.y));assert.equal(z.hp,2);sync();assert(view.hit>0);
  s.cooldown=0;assert(G.shoot(s,s.p.x+100,s.p.y));assert.equal(z.hp,0);sync();
  assert.equal(pool.active.size,0);assert.equal(pool.retired.length,1);assert(!view.bar.visible);
  assert(view.root.visible);assert.equal(visual.lootViews.active.size,1);
  const drop=visual.lootViews.active.get(s.loot[0]);assert(drop.a.visible&&drop.w.visible&&drop.rare.visible&&!drop.common.visible);
  const position=toWorld(s.loot[0]);assert.equal(drop.root.position.x,position.x);assert.equal(drop.root.position.z,position.z);
  for(let i=0;i<8;i++)sync(.1);
  assert(Math.abs(view.root.children[0].rotation.x+Math.PI/2)<.01);
  for(let i=0;i<Math.ceil(CORPSE_SECONDS/.1)+1;i++)sync(.1);
  assert.equal(pool.retired.length,0);assert(!view.root.visible);assert.equal(visual.lootViews.active.size,1);
  const next=enemy(s,4);s.zombies=[next];sync();assert.equal(pool.active.get(next),view);assert(view.bar.visible);assert(Math.abs(view.root.children[0].rotation.x)<.01);
  s.zombies=[];sync();assert.equal(pool.retired.length,0,'removing a live actor cannot create a corpse');
  const chest=s.chests[0],chestView=visual.chestViews.active.get(chest);assert(chestView.marker.visible);
  chest.open=true;sync();assert(!chestView.marker.visible);
  visual.dispose();assert.equal(scene.children.length,0);
});
test('only version metadata changed in the gameplay rule config; legacy files and gesture guard unchanged',()=>{
  assert.equal(read('v5.5/rules/game.js'),read('v5.4/rules/game.js'));assert.equal(read('v5.5/rules/rng.js'),read('v5.4/rules/rng.js'));
  assert.equal(read('v5.5/rules/config.js').replace("VERSION = '5.5'","VERSION = '4.1'"),read('v5.4/rules/config.js'));
  for(const p of ['controls.js','gesture-guard.js','touch-input.js','viewport.js','world.js'])assert.equal(read('v5.5/'+p),read('v5.4/'+p));
  assert.match(read('index.html'),/5\.5 · 3D EDITION/);assert.match(read('index.html'),/src="v5.5\/main.js"/);
  assert.match(read('v5.5/index.html'),/5\.5 · 3D EDITION/);assert.match(read('v5.4/index.html'),/5\.4 · 3D EDITION/);
});
test('fall progress is monotonic and stops at the grounded pose',()=>{
  assert.equal(fallProgress(-1),0);assert(fallProgress(.2)>0&&fallProgress(.2)<1);assert.equal(fallProgress(3),1);
});
