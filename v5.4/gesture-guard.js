// Classic head script: must run before deferred WebGL modules and before a
// touch can land on the game. This page is a dedicated full-screen game.
(() => {
  const options={capture:true,passive:false};
  const stop=e=>{if(e.cancelable)e.preventDefault();};
  // On a failed WebGL startup the legacy fallback link must still work.
  const stopTouch=e=>{
    if(!document.documentElement?.hasAttribute('data-game-touch-ready')&&
       e.target?.closest?.('#error a')&&(e.touches?.length||0)<2)return;
    stop(e);
  };
  for(const type of ['touchstart','touchmove','touchend','touchcancel'])document.addEventListener(type,stopTouch,options);
  for(const type of ['gesturestart','gesturechange','gestureend','selectstart','contextmenu','dragstart','dblclick'])
    document.addEventListener(type,stop,options);
  document.addEventListener('wheel',e=>{if(e.ctrlKey)stop(e);},options);
  document.addEventListener('selectionchange',()=>{
    const selection=document.getSelection();
    if(selection&&!selection.isCollapsed)selection.removeAllRanges();
  });
})();
