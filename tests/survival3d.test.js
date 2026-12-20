import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../preview-3d/vendor/three.module.min.js';
import * as G from '../js/game.js';
import * as C from '../js/config.js';
import {toWorld,toGame,aimPoint,createSurvival,perform,attack,movementInput,scenery} from '../preview-3d/adapter.js';
import {createSurvivalScene} from '../preview-3d/survival-scene.js';
import {createCharacter} from '../preview-3d/character.js';
import {Controls} from '../preview-3d/controls.js';
test('3D adapter uses actual game state, exact coordinates, normalized movement and manual aim',()=>{
 const s=createSurvival(7);assert.deepEqual(toGame(toWorld(s.p)),{x:s.p.x,y:s.p.y});assert.equal(scenery(s).trees.length,s.trees.length);assert.deepEqual(toWorld(G.fire),{x:0,z:0});const v=movementInput({x:0,y:-1},0,true);assert.equal(v.dy,-1);assert.equal(movementInput({x:0,y:-1},0,false).dy,-.55);const a=aimPoint(s.p,Math.PI/2);assert(Math.abs(a.x-s.p.x-1000)<1e-6);assert(Math.abs(a.y-s.p.y)<1e-6);
});
test('all 4.1 actions callable through adapter including manual ranged attack',()=>{
 const s=createSurvival(7),tree=s.trees[0];s.p.x=tree.x;s.p.y=tree.y;assert(perform(s,'chop'));assert.equal(s.wood,C.TREE.startWood+1);s.p.x=G.fire.x+70;s.p.y=G.fire.y;s.fuel=50;assert(perform(s,'fuel'));assert(perform(s,'build'));const chest=s.chests[0];s.p.x=chest.x;s.p.y=chest.y;assert(perform(s,'chest'));s.food=1;s.hp=40;assert(perform(s,'heal'));s.p.x=G.fire.x+70;s.p.y=G.fire.y;s.phase='night';assert(perform(s,'pickup'));assert(attack(s,0));assert.equal(s.shots.length,1);assert(Math.abs(s.shots[0].vx)<1e-6);assert(s.shots[0].vy<0);perform(s,'weapon');assert.notEqual(s.weapon,'Pistol');
});
test('all survival entities synchronize without mutating game rules; cleanup and reuse',()=>{
 const s=createSurvival(42),scene=new THREE.Scene(),v=createSurvivalScene(scene,s),cam=new THREE.PerspectiveCamera();
 s.walls[0]={hp:25};s.phase='night';s.chests[0].open=true;s.loot.push({x:1100,y:1100,ammo:true,weapon:true});s.shots.push({x:1110,y:1110,vx:50,vy:0,life:1,power:1});
 for(const type of Object.keys(C.ZOMBIES))s.zombies.push({type,x:1120,y:1125,hp:1,maxHp:2,radius:C.ZOMBIES[type].radius,attacking:true});
 const snapshot=JSON.stringify(s);v.sync(s,.016,1,cam);assert.equal(JSON.stringify(s),snapshot);assert(v.walls[0].group.visible);assert(v.pickup.visible);for(const p of Object.values(v.zombieViews))assert.equal(p.active.size,1);
 const first=s.trees.shift();v.sync(s,.016,2,cam);assert.equal(v.forest.trees.find(t=>t.source===first).hits,0);
 s.zombies=[];s.nightWeaponTaken=true;s.walls[0]=null;v.sync(s,.016,3,cam);assert(!v.pickup.visible);assert(!v.walls[0].group.visible);for(const p of Object.values(v.zombieViews))assert.equal(p.active.size,0);v.dispose();assert.equal(scene.children.length,0);
});
test('all five held weapons and enemy types animate; fire control releases independently',()=>{
 const c=createCharacter();for(const w of Object.keys(C.WEAPONS)){c.setWeapon(w);c.animate(.016,'ATTACK',0,.5);c.root.updateMatrixWorld(true);c.root.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));}
 const input=new Controls();input.beginMove(1);input.move(1,1,0);input.fireId=2;assert(input.firing);input.release(2);assert(!input.firing);assert(input.movement().x>0);input.reset();assert(!input.firing);
});
