// Touch identifiers stay independent of mouse/pen Pointer Events. Reconcile
// from the browser's entire live TouchList even if a release was not delivered.
export function bindTouchInput({page,root,handlers,active,canLook=active}) {
  const contacts=new Map();
  const options={capture:true,passive:false};
  const stop=e=>{if(e.cancelable)e.preventDefault();};
  const idOf=t=>'touch:'+t.identifier;
  function release(id){contacts.delete(id);handlers.release(id);}
  function reconcile(e){
    if(!e.touches)return;
    const live=new Set(Array.from(e.touches,idOf));
    for(const id of contacts.keys())if(!live.has(id))release(id);
  }
  page.addEventListener('touchstart',e=>{
    reconcile(e);
    for(const t of Array.from(e.changedTouches)){
      const target=t.target;
      if(!root.contains(target)||target.closest('a'))continue;
      stop(e);
      const control=target.closest('#pad,#scene,button');
      if(!control||control.disabled)continue;
      const id=idOf(t);
      if(contacts.has(id))continue;
      const role=control.id;
      const x=t.clientX,y=t.clientY;
      if(role==='pad'||role==='scene'||role==='run'||role==='fire'){
        if(!(role==='scene'?canLook():active()))continue;
        if(handlers.begin(role,id,x,y))contacts.set(id,{role});
      }else{
        contacts.set(id,{role:'tap',control,x,y,moved:false,time:e.timeStamp,blocked:e.defaultPrevented});
      }
    }
  },options);
  page.addEventListener('touchmove',e=>{
    reconcile(e);
    if(contacts.size||root.contains(e.target)&&!e.target.closest('a'))stop(e);
    for(const t of Array.from(e.changedTouches)){
      const id=idOf(t),data=contacts.get(id);
      if(!data)continue;
      if(data.role==='tap')data.moved ||= Math.hypot(t.clientX-data.x,t.clientY-data.y)>12;
      else handlers.move(data.role,id,t.clientX,t.clientY);
    }
  },options);
  for(const type of ['touchend','touchcancel'])page.addEventListener(type,e=>{
    const taps=[];
    for(const t of Array.from(e.changedTouches)){
      const id=idOf(t),data=contacts.get(id);
      if(!data)continue;
      stop(e);release(id);
      if(type==='touchend'&&data.role==='tap'&&(data.blocked||e.defaultPrevented)&&!data.moved&&
         e.timeStamp-data.time<650&&Math.hypot(t.clientX-data.x,t.clientY-data.y)<=12&&
         !data.control.disabled&&data.control.contains(page.elementFromPoint(t.clientX,t.clientY)))taps.push(data.control);
    }
    reconcile(e);
    for(const control of taps)control.click();
  },options);
  return {clear(){for(const id of contacts.keys())release(id);}};
}
