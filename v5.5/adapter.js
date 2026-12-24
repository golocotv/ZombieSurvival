import * as G from './rules/game.js';
import * as C from './rules/config.js';
import {moveRelative} from './simulation.js';
export const SCALE=48;
export const toWorld=(p)=>({x:(p.x-C.MAP.center)/SCALE,z:(p.y-C.MAP.center)/SCALE});
export const toGame=(p)=>({x:p.x*SCALE+C.MAP.center,y:p.z*SCALE+C.MAP.center});
export const worldRadius=r=>r/SCALE;
export const aimPoint=(p,yaw)=>({x:p.x+Math.sin(yaw)*1000,y:p.y-Math.cos(yaw)*1000});
export function movementInput(m,yaw,run){const v=moveRelative(m.x,m.y,yaw),factor=run?1:.55;return {dx:v.x*factor,dy:v.z*factor};}
export function createSurvival(seed){return G.createGame(seed);}
export const ACTIONS={chop:G.chop,fuel:G.addFuel,build:G.build,pickup:G.pickup,chest:G.openChest,weapon:G.cycleWeapon,heal:G.heal};
export function perform(s,name){return ACTIONS[name]?.(s)??false;}
export const attack=(s,yaw)=>{const aim=aimPoint(s.p,yaw);return G.shoot(s,aim.x,aim.y);};
export function scenery(s){return {trees:s.trees.map(t=>({...toWorld(t),s:.9+worldRadius(t.r),r:worldRadius(t.r),hits:t.hp,source:t})),rocks:s.rocks.map(t=>({...toWorld(t),s:worldRadius(t.r)*1.55,r:worldRadius(t.r),source:t}))};}
