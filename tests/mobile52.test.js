import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installGestureGuard} from '../v5.2/gesture-guard.js';
import {smoothCameraDistance} from '../v5.2/simulation.js';
import {Controls} from '../v5.2/controls.js';
class Target{
  handlers=new Map();
  addEventListener(type,fn,opts){assert.equal(opts.passive,false);assert.equal(opts.capture,true);this.handlers.set(type,fn);}
  removeEventListener(type,fn){assert.equal(this.handlers.get(type),fn);this.handlers.delete(type);}
  send(type,touches=[],cancelable=true){let stopped=false;this.handlers.get(type)?.({touches,cancelable,preventDefault(){stopped=true;}});return stopped;}
}
test('native selection, context menu, dragging, double-click and Safari gestures are canceled, normal taps are not',()=>{
 const root=new Target(),page=new Target(),remove=installGestureGuard(root,page);
 for(const e of ['selectstart','contextmenu','dragstart','dblclick'])assert(root.send(e),e);
 for(const e of ['gesturestart','gesturechange','gestureend'])assert(page.send(e),e);
 assert(page.send('touchmove',[{},{}]));assert(!page.send('touchmove',[{}]));assert(!page.send('touchstart',[{}]));assert(!page.send('touchend',[{}]));assert(!root.send('click'));assert(!page.send('gesturestart',[],false));remove();assert.equal(root.handlers.size,0);assert.equal(page.handlers.size,0);
});
test('camera distance moves smoothly in both directions without jumps or overshoot',()=>{
 let current=5.3;for(let i=0;i<120;i++){let next=smoothCameraDistance(current,2,1/60);assert(next<current&&next>2);current=next;}assert(Math.abs(current-2)<.001);
 for(let i=0;i<120;i++){let next=smoothCameraDistance(current,5.3,1/60);assert(next>current&&next<5.3);current=next;}assert(Math.abs(current-5.3)<.01);assert.equal(smoothCameraDistance(current,1,0),current);
});
test('5.2 version uses pinned viewport and semantic buttons, all legacy rules unchanged',()=>{
 const html=fs.readFileSync(new URL('../v5.2/index.html',import.meta.url),'utf8'),css=fs.readFileSync(new URL('../v5.2/style.css',import.meta.url),'utf8');
 assert.match(html,/maximum-scale=1, user-scalable=no/);assert.match(html,/5\.2 · 3D PREVIEW/);assert.match(html,/<button id="fire"/);assert.match(css,/-webkit-touch-callout:none/);assert.match(css,/user-select:none/);
 for(const f of ['game.js','config.js','rng.js'])assert.deepEqual(fs.readFileSync(new URL('../v5.2/rules/'+f,import.meta.url)),fs.readFileSync(new URL('../js/'+f,import.meta.url)));
 assert.match(fs.readFileSync(new URL('../preview-3d/index.html',import.meta.url),'utf8'),/5\.1 · 3D PREVIEW/);
});
test('independent touch controls retain movement when look/fire contacts release',()=>{
 const c=new Controls();c.beginMove(1);c.move(1,1,0);c.beginLook(2);c.fireId=3;c.release(2);assert(c.firing);assert.equal(c.movement().x,1);c.release(3);assert(!c.firing);assert.equal(c.movement().x,1);c.reset();assert.equal(c.movement().x,0);
});
