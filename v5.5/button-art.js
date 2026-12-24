// Pixels, not selectable DOM text. The enclosing button keeps its native
// focus, keyboard activation and accessible name.
export function drawButtonLabel(button,label,hint=''){
  button.setAttribute('aria-label',hint?label+' ('+hint+')':label);
  const art=button.ownerDocument.createElement('canvas');
  art.className='button-art';art.setAttribute('aria-hidden','true');
  const ctx=art.getContext('2d');
  if(!ctx){button.textContent=label;return;}
  const view=button.ownerDocument.defaultView;
  const utility=button.matches('[data-action]');
  const large=button.matches('#start,#upgrades button')||button.closest('#upgrades');
  const size=large?15:utility?11:button.closest('.bottom')?11:12;
  const font='750 '+size+'px system-ui, sans-serif';
  const keyFont='700 9px system-ui, sans-serif';
  ctx.font=font;const word=ctx.measureText(label).width;
  ctx.font=keyFont;const key=hint?ctx.measureText(hint).width+4:0;
  const width=Math.ceil(word+key)+4,height=size+6;
  const dpr=Math.min(3,view.devicePixelRatio||1);
  art.width=Math.ceil(width*dpr);art.height=Math.ceil(height*dpr);
  art.style.width=width+'px';art.style.height=height+'px';
  ctx.scale(dpr,dpr);ctx.font=font;ctx.textBaseline='middle';ctx.fillStyle='#f6f4e8';
  ctx.fillText(label,2,height/2);
  if(hint){ctx.font=keyFont;ctx.fillStyle='#c1d4ba';ctx.fillText(hint,6+word,height/2);}
  button.replaceChildren(art);
}
export function installButtonArt(root){
  for(const button of root.querySelectorAll('button,a[href]')){
    const key=button.querySelector('small')?.textContent.trim()||'';
    const name=button.getAttribute('aria-label');
    const label=button.textContent.trim();
    drawButtonLabel(button,key?label.slice(0,-key.length).trim():label,key);
    if(name)button.setAttribute('aria-label',name);
  }
}
