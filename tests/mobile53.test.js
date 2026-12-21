import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Controls} from '../v5.3/controls.js';
import {bindTouchInput} from '../v5.3/touch-input.js';

function fixture(){
  const c=new Controls(), listeners={}, els={};
  let clicks=0, active=true;
  for(const id of ['pad','scene','run','fire','fuel','start']){
    els[id]={id,disabled:false,closest(sel){return sel==='a'?null:this;},contains(el){return el===this;},click(){clicks++;}};
  }
  const root={contains:t=>Object.values(els).includes(t)};
  const page={addEventListener(type,cb,opts){assert.equal(opts.capture,true);assert.equal(opts.passive,false);listeners[type]=cb;},elementFromPoint(x){return x<30?els.fuel:els.start;}};
  const handlers={
    begin(role,id,x,y){
      if(role==='pad'){if(!c.beginMove(id))return false;c.move(id,x,y);}
      else if(role==='scene')return c.beginLook(id);
      else {const key=role+'Id';if(c[key]!==null)return false;c[key]=id;}
      return true;
    },
    move(role,id,x,y){if(role==='pad')c.move(id,x,y);},
    release(id){c.release(id);}
  };
  const binding=bindTouchInput({page,root,handlers,active:()=>active});
  const touch=(identifier,role,clientX=1,clientY=0)=>({identifier,target:els[role],clientX,clientY});
  function send(type,changedTouches,touches,timeStamp=100){
    const event={target:changedTouches[0]?.target,changedTouches,touches,timeStamp,cancelable:true,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;}};
    listeners[type](event);return event.defaultPrevented;
  }
  return {c,touch,send,binding,els,clicks:()=>clicks,inactive:()=>{active=false;}};
}
test('releasing joystick outside while fire stays held clears only movement',()=>{
  const {c,touch,send}=fixture();
  const move=touch(1,'pad'),fire=touch(2,'fire'),out=touch(1,'pad',85);
  assert(send('touchstart',[move],[move]));
  send('touchstart',[fire],[move,fire]); assert.equal(c.movement().x,1);assert(c.firing);
  send('touchend',[out],[fire]);assert.equal(c.movement().x,0);assert(c.firing);
  send('touchcancel',[fire],[]);assert(!c.firing);
});
test('ending another finger leaves joystick active; a missing contact is reconciled',()=>{
  const {c,touch,send}=fixture();
  const move=touch(1,'pad'),look=touch(2,'scene');
  send('touchstart',[move,look],[move,look]);send('touchend',[look],[move]);
  assert.equal(c.movement().x,1);
  send('touchstart',[look],[look]);assert.equal(c.movement().x,0);
  const fresh=touch(3,'pad');send('touchstart',[fresh],[look,fresh]);assert.equal(c.movement().x,1);
});
test('cancel/reset stops joystick and run; held touches cannot reactivate after reset',()=>{
  const {c,touch,send,binding}=fixture();
  const move=touch(1,'pad'),run=touch(2,'run');
  send('touchstart',[move,run],[move,run]); assert(c.running);
  binding.clear();send('touchmove',[move,run],[move,run]);assert.equal(c.movement().x,0);assert(!c.running);
  send('touchcancel',[move,run],[]);
  const next=touch(3,'pad');send('touchstart',[next],[next]);assert.equal(c.movement().x,1);
});
test('in-game taps block native default and fire once, but not on long press, drag or cancel',()=>{
  const {touch,send,els,clicks,inactive}=fixture();
  const tap=touch(7,'fuel');
  assert(send('touchstart',[tap],[tap],100));send('touchend',[tap],[],200);assert.equal(clicks(),1);
  send('touchstart',[tap],[tap],300);send('touchend',[tap],[],1200);assert.equal(clicks(),1);
  send('touchstart',[tap],[tap]);send('touchmove',[touch(7,'fuel',40)],[tap]);send('touchend',[tap],[]);assert.equal(clicks(),1);
  send('touchstart',[tap],[tap]);send('touchcancel',[tap],[]);assert.equal(clicks(),1);
  els.fuel.disabled=true;send('touchstart',[tap],[tap]);send('touchend',[tap],[]);assert.equal(clicks(),1);
  inactive();const start=touch(9,'start',50);send('touchstart',[start],[start]);send('touchend',[start],[]);assert.equal(clicks(),2);
});
test('the isolated release keeps identical rules and preserves earlier version paths',()=>{
  const html=fs.readFileSync(new URL('../v5.3/index.html',import.meta.url),'utf8');
  assert.match(html,/5\.3 · 3D PREVIEW/);assert.match(html,/\.\.\/v5\.2\//);assert.match(html,/\.\.\/preview-3d\//);
  for(const f of ['config.js','game.js','rng.js'])assert.deepEqual(fs.readFileSync(new URL('../v5.3/rules/'+f,import.meta.url)),fs.readFileSync(new URL('../v5.2/rules/'+f,import.meta.url)));
});

test('button lettering is painted without leaving a selectable text node',async()=>{
 const {drawButtonLabel}=await import('../v5.3/button-art.js');
 const painted=[],attrs={};
 const art={style:{},setAttribute(k,v){attrs['art:'+k]=v;},getContext(){return {measureText:s=>({width:s.length*8}),scale(){},fillText(s){painted.push(s);}};}};
 const button={ownerDocument:{defaultView:{devicePixelRatio:2},createElement:tag=>{assert.equal(tag,'canvas');return art;}},matches:()=>true,setAttribute(k,v){attrs[k]=v;},replaceChildren(child){assert.equal(child,art);}};
 drawButtonLabel(button,'Chop','E');
 assert.deepEqual(painted,['Chop','E']);assert.equal(attrs['aria-label'],'Chop (E)');assert.equal(attrs['art:aria-hidden'],'true');
});
