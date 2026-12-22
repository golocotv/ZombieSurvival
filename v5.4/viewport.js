// Fit the entire game into the visible area, even if an accessibility or
// browser zoom has overridden the viewport meta tag. No reload or lost game.
export function viewportFit(viewport,w,h){
  const scale=Number.isFinite(viewport?.scale)&&viewport.scale>0?viewport.scale:1;
  return {width:Math.max(1,(viewport?.width||w)*scale),
    height:Math.max(1,(viewport?.height||h)*scale),
    left:viewport?.offsetLeft||0,top:viewport?.offsetTop||0,scale:1/scale};
}
export function installViewportFit(root, view=window){
  const update=()=>{
    const f=viewportFit(view.visualViewport,view.innerWidth,view.innerHeight);
    Object.assign(root.style,{width:f.width+'px',height:f.height+'px',left:f.left+'px',
      top:f.top+'px',transform:'scale('+f.scale+')'});
  };
  for(const event of ['resize','orientationchange','pageshow'])view.addEventListener(event,update);
  for(const event of ['resize','scroll'])view.visualViewport?.addEventListener(event,update);
  update();
}
