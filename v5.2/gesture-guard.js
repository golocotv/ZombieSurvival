// Scoped to the dedicated game page. CSS and viewport provide the first
// line of defense; Safari GestureEvents and browser defaults are fallbacks.
// Do not prevent individual touch starts/ends: these deliver real UI clicks.
export function installGestureGuard(root, page=document){
  const stop=e=>{if(e.cancelable)e.preventDefault();};
  const multiMove=e=>{if(e.touches?.length>1)stop(e);};
  const opts={capture:true,passive:false};
  const handlers=[];
  const add=(target,type,fn)=>{target.addEventListener(type,fn,opts);handlers.push([target,type,fn]);};
  for(const type of ['selectstart','contextmenu','dragstart','dblclick'])add(root,type,stop);
  for(const type of ['gesturestart','gesturechange','gestureend'])add(page,type,stop);
  add(page,'touchmove',multiMove);
  return ()=>{for(const [target,type,fn] of handlers)target.removeEventListener(type,fn,opts);};
}
