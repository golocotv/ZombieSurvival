import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {viewportFit} from '../v5.4/viewport.js';
import {bindTouchInput} from '../v5.4/touch-input.js';
import {followDistance,cameraOccluder} from '../v5.4/simulation.js';
import {createWorld} from '../v5.4/world.js';
import * as THREE from '../v5.4/vendor/three.module.min.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('early full-page gesture guard blocks native touch zoom and selections',()=>{
  const listeners={};let cleared=0;
  const document={addEventListener(t,fn,o){listeners[t]=fn;if(t!=='selectionchange')assert.deepEqual([o.capture,o.passive],[true,false]);},getSelection:()=>({isCollapsed:false,removeAllRanges(){cleared++;}})};
  vm.runInNewContext(read('v5.4/gesture-guard.js'),{document});
  for(const t of ['touchstart','touchmove','touchend','gesturestart','gesturechange','gestureend','dblclick','selectstart','contextmenu','dragstart']){
    let blocked=false;listeners[t]({cancelable:true,preventDefault(){blocked=true;}});assert(blocked,t);
  }
  listeners.selectionchange();assert.equal(cleared,1);
});
test('forced browser magnification keeps the entire game in the visible viewport',()=>{
  const v={width:195,height:420,scale:2,offsetLeft:110,offsetTop:35};
  const fit=viewportFit(v,390,840);assert.deepEqual(fit,{width:390,height:840,left:110,top:35,scale:.5});
  assert.equal(fit.width*fit.scale,v.width);assert.equal(fit.height*fit.scale,v.height);
  assert.deepEqual(viewportFit(null,1024,768),{width:1024,height:768,left:0,top:0,scale:1});
});
test('touch navigation taps work with native defaults suppressed and drags are not clicks',()=>{
  let clicks=0;const listeners={};
  const link={id:'',closest(){return this;},contains(t){return t===this;},click(){clicks++;}};
  const root={contains:t=>t===link};
  const page={addEventListener(t,fn){listeners[t]=fn;},elementFromPoint(){return link;}};
  bindTouchInput({page,root,handlers:{release(){}},active:()=>true});
  const t=x=>({identifier:7,target:link,clientX:x,clientY:15});
  function send(type,changed,touches,timeStamp){let blocked=false;listeners[type]({target:link,changedTouches:changed,touches,timeStamp,cancelable:true,get defaultPrevented(){return blocked;},preventDefault(){blocked=true;}});return blocked;}
  assert(send('touchstart',[t(15)],[t(15)],10));send('touchend',[t(15)],[],100);assert.equal(clicks,1);
  send('touchstart',[t(15)],[t(15)],200);send('touchmove',[t(60)],[t(60)],220);send('touchend',[t(60)],[],240);assert.equal(clicks,1);
});
test('game camera has constant play distance; only obstacles in camera corridor hide',()=>{
  assert.equal(followDistance(1.2),5.3);assert.equal(followDistance(.6),5.85);assert.equal(followDistance(1,true),3.4);
  const target={x:0,z:0},cam={x:0,z:5.3};
  assert(cameraOccluder(target,cam,{x:.4,z:3},1));
  assert(!cameraOccluder(target,cam,{x:2,z:3},1));
  assert(!cameraOccluder(target,cam,{x:0,z:-3},1));
});
test('hidden forest instances reappear, but harvested trees stay harvested',()=>{
  const scene=new THREE.Scene(),tree={x:0,z:2,s:1,r:.25,hits:3},rock={x:0,z:4,s:1,r:.5};
  const world=createWorld(scene,{trees:[tree],rocks:[rock]});
  const trunk=scene.children[0].children.find(x=>x.isInstancedMesh);
  const m=new THREE.Matrix4(),original=new THREE.Matrix4();trunk.getMatrixAt(0,original);
  world.hideOccluders({x:0,z:0},{x:0,z:5});trunk.getMatrixAt(0,m);assert(m.elements[13]<-10);
  world.hideOccluders({x:0,z:0},{x:5,z:0});trunk.getMatrixAt(0,m);assert(m.equals(original));
  world.hideOccluders({x:0,z:0},{x:0,z:5});tree.hits=0;world.updateTree(tree);
  world.hideOccluders({x:0,z:0},{x:5,z:0});trunk.getMatrixAt(0,m);assert(m.elements[13]<-10);assert.equal(tree.hits,0);
  world.dispose();
});
test('root and fixed version use 5.4, the archived 4.1 and isolated legacy rules remain',()=>{
  const root=read('index.html'),version=read('v5.4/index.html');
  assert.match(root,/5\.4 · 3D EDITION/);assert.match(root,/src="v5\.4\/main\.js"/);assert.match(root,/src="v5\.4\/gesture-guard\.js"/);
  assert.match(version,/5\.4 · 3D EDITION/);assert.match(read('v4.1/index.html'),/Version 4\.1/);
  for(const name of ['game.js','rng.js','config.js']){assert.equal(read('v5.4/rules/'+name),read('v5.3/rules/'+name));assert.equal(read('v4.1/js/'+name),read('js/'+name));}
});
