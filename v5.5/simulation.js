export const WALK_SPEED=2.05,RUN_SPEED=3.9,GATHER_REACH=2.0,GATHER_SECONDS=.85,PLAYER_RADIUS=.27;
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function moveRelative(x,y,yaw){return {x:x*Math.cos(yaw)-y*Math.sin(yaw),z:x*Math.sin(yaw)+y*Math.cos(yaw)};}
export function nearestTree(trees,x,z,reach=GATHER_REACH){let best=null,d=reach;for(const t of trees){if(t.hits<=0)continue;const dist=Math.hypot(t.x-x,t.z-z);if(dist<d){best=t;d=dist;}}return best;}
export function movePlayer(pos,dx,dz,obstacles,limit=49){
  let x=clamp(pos.x+dx,-limit,limit),z=clamp(pos.z+dz,-limit,limit);
  for(const o of obstacles){if(o.hits===0)continue;let vx=x-o.x,vz=z-o.z;const d=Math.hypot(vx,vz),r=o.r+PLAYER_RADIUS;if(d<r){if(d<1e-6){vx=pos.x-o.x||1;vz=pos.z-o.z;}const len=Math.hypot(vx,vz);x=o.x+vx/len*r;z=o.z+vz/len*r;}}
  return {x:clamp(x,-limit,limit),z:clamp(z,-limit,limit)};
}
export function cameraClearance(target,dir,max,obstacles){let distance=max;for(const o of obstacles){if(o.hits===0)continue;const x=o.x-target.x,z=o.z-target.z;const along=x*dir.x+z*dir.z;if(along<=0||along>=distance)continue;const perpendicular=Math.hypot(x-along*dir.x,z-along*dir.z);const radius=(o.hits!==undefined?Math.max(o.r,.75*o.s):o.r)+.24;if(perpendicular<radius)distance=Math.min(distance,Math.max(.75,along-Math.sqrt(radius*radius-perpendicular*perpendicular)-.12));}return distance;}
export function finishGather(tree){if(!tree||tree.hits<=0)return false;tree.hits--;return true;}

// No abrupt change in following distance when the camera passes an obstacle.
// Quicker on approach, gentler on exit; inspection distance follows same easing.
export function smoothCameraDistance(current,target,dt){
  const t=Math.max(0,Math.min(.10,dt)),speed=target<current?12:4;
  return current+(target-current)*(1-Math.exp(-speed*t));
}

// Game camera distance depends only on view mode and aspect, never nearby trees.
export function followDistance(aspect,inspect=false){return inspect?3.4:aspect<.8?5.85:5.3;}
// Horizontal corridor from the player toward the camera, extended by radius
// so scenery immediately around the camera is also removed from the view.
export function cameraOccluder(target,camera,o,radius){
  const dx=camera.x-target.x,dz=camera.z-target.z,len=Math.hypot(dx,dz);
  if(len<.001)return false;
  const x=o.x-target.x,z=o.z-target.z,along=(x*dx+z*dz)/len;
  if(along<=.25||along>len+radius)return false;
  const off=Math.hypot(x-dx*along/len,z-dz*along/len);
  return off<radius;
}

// World forward is (sin(yaw), -cos(yaw)); increasing heading turns right.
// The same helper drives both touchscreen and mouse look.
export const horizontalLook=(yaw,dx)=>yaw+dx*.0055;
export const SHOT_FLASH_SECONDS=.065,RECOIL_SECONDS=.16;
export function shotFeedback(age){
  return {flash:age>=0&&age<SHOT_FLASH_SECONDS,
    recoil:age>=0?Math.max(0,1-age/RECOIL_SECONDS):0};
}
export const CORPSE_SECONDS=3,FALL_SECONDS=.62;
export function fallProgress(age){return clamp(age/FALL_SECONDS,0,1);}
