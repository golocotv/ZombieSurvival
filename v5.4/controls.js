import {bindTouchInput} from './touch-input.js';
// Input state kept independently of rendering. IDs prevent a second finger from stealing a gesture.
export class Controls {
  constructor() { this.reset(); }
  reset() { this.keys = new Set(); this.joy = { x:0, y:0 }; this.moveId = null; this.lookId = null; this.runId = null; this.fireId = null; this.lookDelta = { x:0, y:0 }; }
  beginMove(id) { if(this.moveId!==null)return false; this.moveId=id; return true; }
  move(id,x,y) { if(this.moveId!==id)return; const m=Math.hypot(x,y);const f=m>1?1/m:1;this.joy={x:x*f,y:y*f}; }
  beginLook(id) { if(this.lookId!==null||id===this.moveId)return false;this.lookId=id;return true; }
  look(id,x,y) {if(this.lookId===id){this.lookDelta.x+=x;this.lookDelta.y+=y;}}
  release(id) {if(this.moveId===id){this.moveId=null;this.joy={x:0,y:0};}if(this.lookId===id)this.lookId=null;if(this.runId===id)this.runId=null;if(this.fireId===id)this.fireId=null;}
  readLook(){const v=this.lookDelta;this.lookDelta={x:0,y:0};return v;}
  movement(){let x=Number(this.keys.has('d')||this.keys.has('arrowright'))-Number(this.keys.has('a')||this.keys.has('arrowleft')),y=Number(this.keys.has('s')||this.keys.has('arrowdown'))-Number(this.keys.has('w')||this.keys.has('arrowup'));if(this.moveId!==null){x=this.joy.x;y=this.joy.y;}let m=Math.hypot(x,y);if(m<0.09)return {x:0,y:0};return {x:x/Math.max(1,m),y:y/Math.max(1,m)};}
  get running(){return this.runId!==null||this.keys.has('shift');}
  get firing(){return this.fireId!==null||this.keys.has(' ');}
}
export function bindControls({root,canvas,pad,stick,run,gather,onGather,onReset,fire=null,onAction=()=>{},active=()=>true,canLook=active}) {
  const c=new Controls();let lastLook=null;
  const sync=()=>{stick.style.transform='translate('+c.joy.x*37+'px,'+c.joy.y*37+'px)';run.classList.toggle('active',c.running);fire?.classList.toggle('active',c.firing);};
  const handlers={
    begin(role,id,x,y){
      if(role==='pad'){if(!c.beginMove(id))return false;this.move(role,id,x,y);}
      if(role==='scene'){if(!c.beginLook(id))return false;lastLook={x,y};}
      if(role==='run'){if(c.runId!==null)return false;c.runId=id;}
      if(role==='fire'){if(c.fireId!==null)return false;c.fireId=id;}
      sync();return true;
    },
    move(role,id,x,y){
      if(role==='pad'&&c.moveId===id){const r=pad.getBoundingClientRect(),scale=r.width/(pad.offsetWidth||r.width)||1;c.move(id,(x-r.left-r.width/2)/(37*scale),(y-r.top-r.height/2)/(37*scale));sync();}
      if(role==='scene'&&c.lookId===id&&lastLook){const scale=root.getBoundingClientRect().width/(root.clientWidth||1)||1;c.look(id,(x-lastLook.x)/scale,(y-lastLook.y)/scale);lastLook={x,y};}
    },
    release(id){if(c.lookId===id)lastLook=null;c.release(id);sync();}
  };
  const touch=bindTouchInput({page:document,root,handlers,active,canLook});
  const reset=()=>{touch.clear();c.reset();lastLook=null;sync();onReset?.();};
  for(const [role,element] of [['pad',pad],['scene',canvas],['run',run],['fire',fire]]){
    if(!element)continue;
    element.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch'||e.button!==0)return;
      e.preventDefault();
      if((role==='scene'?canLook():active())&&handlers.begin(role,e.pointerId,e.clientX,e.clientY)){
        try{element.setPointerCapture(e.pointerId);}catch{/* window release still applies */}
      }
    });
    element.addEventListener('pointermove',e=>{
      if(e.pointerType!=='touch')handlers.move(role,e.pointerId,e.clientX,e.clientY);
    });
  }
  gather.addEventListener('click',onGather);
  const release=e=>{if(e.pointerType!=='touch')handlers.release(e.pointerId);};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,release,true);
  window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons)release(e);},true);
  window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(!active())return;const actions={e:'chop',f:'fuel',b:'build',g:'pickup',c:'chest',q:'weapon',h:'heal'};if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift',' ',...Object.keys(actions)].includes(k)){e.preventDefault();c.keys.add(k);if(actions[k]&&!e.repeat){if(k==='e')onGather();else onAction(actions[k]);}sync();}});
  window.addEventListener('keyup',e=>{c.keys.delete(e.key.toLowerCase());sync();});
  for(const event of ['blur','pagehide','resize','orientationchange'])window.addEventListener(event,reset);
  document.addEventListener('visibilitychange',reset);
  return {state:c,reset};
}
