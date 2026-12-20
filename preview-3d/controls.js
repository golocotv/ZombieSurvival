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
export function bindControls({canvas,pad,stick,run,gather,onGather,onReset,fire=null,onAction=()=>{},active=()=>true}) {
  const c=new Controls();let lastLook=null;
  const sync=()=>{stick.style.transform='translate('+c.joy.x*37+'px,'+c.joy.y*37+'px)';run.classList.toggle('active',c.running);fire?.classList.toggle('active',c.firing);};
  const reset=()=>{c.reset();lastLook=null;sync();onReset?.();};
  const joystick=e=>{const r=pad.getBoundingClientRect();c.move(e.pointerId,(e.clientX-r.left-r.width/2)/37,(e.clientY-r.top-r.height/2)/37);sync();};
  pad.addEventListener('pointerdown',e=>{e.preventDefault();if(active()&&c.beginMove(e.pointerId)){pad.setPointerCapture(e.pointerId);joystick(e);}});
  pad.addEventListener('pointermove',joystick);
  canvas.addEventListener('pointerdown',e=>{e.preventDefault();if(active()&&c.beginLook(e.pointerId)){lastLook={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}});
  canvas.addEventListener('pointermove',e=>{if(c.lookId===e.pointerId&&lastLook){c.look(e.pointerId,e.clientX-lastLook.x,e.clientY-lastLook.y);lastLook={x:e.clientX,y:e.clientY};}});
  run.addEventListener('pointerdown',e=>{e.preventDefault();if(active()&&c.runId===null){c.runId=e.pointerId;run.setPointerCapture(e.pointerId);sync();}});
  fire?.addEventListener('pointerdown',e=>{e.preventDefault();if(active()&&c.fireId===null){c.fireId=e.pointerId;fire.setPointerCapture(e.pointerId);sync();}});
  gather.addEventListener('pointerdown',e=>{e.preventDefault();onGather();});
  gather.addEventListener('click',e=>{if(e.detail===0)onGather();});
  const release=e=>{if(c.lookId===e.pointerId)lastLook=null;c.release(e.pointerId);sync();};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,release,true);
  window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons)release(e);},true);
  window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(!active())return;const actions={e:'chop',f:'fuel',b:'build',g:'pickup',c:'chest',q:'weapon',h:'heal'};if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift',' ',...Object.keys(actions)].includes(k)){e.preventDefault();c.keys.add(k);if(actions[k]&&!e.repeat){if(k==='e')onGather();else onAction(actions[k]);}sync();}});
  window.addEventListener('keyup',e=>{c.keys.delete(e.key.toLowerCase());sync();});
  for(const event of ['blur','pagehide','resize','orientationchange'])window.addEventListener(event,reset);
  document.addEventListener('visibilitychange',reset);
  return {state:c,reset};
}
