import * as THREE from './vendor/three.module.min.js';
const material=(color)=>new THREE.MeshStandardMaterial({color,flatShading:true,roughness:0.95});
const skin=material(0xd4a17a),shirt=material(0x377dc4),pants=material(0x30363b),shoe=material(0xf2f0e7),sole=material(0xbfc3ba),hair=material(0x3b271d),wood=material(0x926e46),steel=material(0x87939a);
for(const shared of [skin,shirt,pants,shoe,sole,hair,wood,steel])shared.userData.sharedCharacter=true;
const mesh=(parent,geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;};
const joint=(parent,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;};
// Closed cross sections [height, half width, half depth, optional Z center] form
// tapered body volumes instead of stacked boxes. Each face has flat normals.
function rings(rows,n=8){
  const vertices=[],indices=[];
  for(const [y,rx,rz,zc=0] of rows)for(let i=0;i<n;i++){const a=(i+.5)*Math.PI*2/n;vertices.push(Math.cos(a)*rx,y,Math.sin(a)*rz+zc);}
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=b+n,d=a+n;indices.push(a,d,b,b,d,c);}
  for(let i=1;i<n-1;i++){indices.push(0,i,i+1);const t=(rows.length-1)*n;indices.push(t,t+i+1,t+i);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);const f=g.toNonIndexed();f.computeVertexNormals();g.dispose();return f;
}
function shape(parent,rows,mat,n=8){return mesh(parent,rings(rows,n),mat);}
function ell(parent,x,y,z,rx,ry,rz,mat){const m=mesh(parent,new THREE.IcosahedronGeometry(1,1),mat,x,y,z);m.scale.set(rx,ry,rz);return m;}
const damp=(a,b,k,dt)=>THREE.MathUtils.lerp(a,b,1-Math.exp(-k*dt));
export function createCharacter(variant=null){
  const palette=variant?{normal:[0x8b9b78,0x6b5143,0x343e35],fast:[0xa2ae78,0x846b38,0x414938],tank:[0x899377,0x58654e,0x3e3b3b],boss:[0x8c9984,0x76433d,0x392e38]}[variant]:null;
  const skinMat=palette?material(palette[0]):skin,shirtMat=palette?material(palette[1]):shirt,pantsMat=palette?material(palette[2]):pants;
  const root=new THREE.Group();root.name='Survivor';const body=joint(root,0,0,0);
  const torso=joint(body,0,.98,0);
  shape(torso,[[0,.148,.103],[.11,.151,.102],[.35,.213,.112],[.43,.221,.102],[.485,.118,.085]],shirtMat);
  shape(torso,[[.44,.067,.061],[.53,.061,.057]],skinMat);
  const head=joint(torso,0,.52,0);
  shape(head,[[0,.056,.055,.015],[.033,.084,.077,.012],[.10,.102,.087],[.174,.099,.077],[.224,.070,.057],[.236,.034,.031]],skinMat,10);
  // Hair follows the skull, with a raised front hairline and a lower nape.
  const hp=[];const hi=[];const n=10;
  for(let j=0;j<3;j++)for(let i=0;i<n;i++){let a=(i+.5)*Math.PI*2/n,s=Math.sin(a);const edge=.134+.039*s;const y=j===0?edge:j===1?.218+.009*Math.sin(i*2.4):.255+.008*Math.cos(i*2.1);const r=[.108,.090,.037][j];hp.push(Math.cos(a)*r,y,Math.sin(a)*r*.86-.004);}
  for(let j=0;j<2;j++)for(let i=0;i<n;i++){let a=j*n+i,b=j*n+(i+1)%n;hi.push(a,a+n,b,b,a+n,b+n);}for(let i=1;i<n-1;i++)hi.push(2*n,2*n+i+1,2*n+i);
  const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.Float32BufferAttribute(hp,3));hg.setIndex(hi);const flat=hg.toNonIndexed();flat.computeVertexNormals();mesh(head,flat,variant?pantsMat:hair);hg.dispose();
  const pelvis=joint(body,0,.96,0);shape(pelvis,[[-.093,.139,.092],[.02,.155,.106],[.075,.147,.103]],pantsMat);
  const legs=[],arms=[];let axe;const weapons={},muzzles={};
  for(const side of [-1,1]){
    const hip=joint(body,side*.091,.91,0);
    shape(hip,[[-.42,.062,.064],[-.23,.076,.078],[.035,.086,.087]],pantsMat);
    const knee=joint(hip,0,-.42,0);
    shape(knee,[[-.37,.047,.052],[-.20,.06,.058],[.035,.063,.064]],pantsMat);
    const ankle=joint(knee,0,-.37,0);
    shape(ankle,[[-.108,.065,.132,.052],[-.08,.069,.135,.052],[-.035,.066,.119,.044],[.022,.049,.061,.006]],shoe);
    shape(ankle,[[-.119,.067,.132,.052],[-.099,.067,.132,.052]],sole);
    legs.push({hip,knee,ankle});
    const shoulder=joint(torso,side*.21,.385,0);
    shape(shoulder,[[-.17,.072,.073],[-.055,.079,.075],[.055,.066,.062]],shirtMat);
    shape(shoulder,[[-.278,.045,.045],[-.145,.054,.053]],skinMat);
    const elbow=joint(shoulder,0,-.278,0);
    shape(elbow,[[-.225,.032,.036],[-.12,.039,.043],[.023,.047,.046]],skinMat);
    const hand=joint(elbow,0,-.228,0);shape(hand,[[-.083,.023,.033],[-.057,.037,.035],[.013,.032,.034]],skinMat);
    arms.push({shoulder,elbow,hand,side});
    if(side===1&&!variant){
      axe=joint(hand,0,-.04,.037);
      const handle=mesh(axe,new THREE.CylinderGeometry(.015,.019,.49,6),wood,0,.10,.035);handle.rotation.x=Math.PI/2;
      const blade=shape(axe,[[-.055,.041,.031],[-.018,.07,.032],[.065,.09,.031],[.09,.045,.025]],steel,6);blade.position.set(.035,.10,.27);blade.rotation.z=-.6;
      axe.visible=false;weapons.Axe=axe;
      const make=(name)=>{const g=joint(hand,0,-.035,.04);g.visible=false;weapons[name]=g;return g;};
      const bladeGroup=make("Sword");mesh(bladeGroup,new THREE.BoxGeometry(.055,.065,.60),steel,0,0,.32);mesh(bladeGroup,new THREE.BoxGeometry(.21,.045,.045),wood,0,0,.045);
      for(const [name,len] of [["Pistol",.22],["Shotgun",.55],["Rifle",.48]]){
        const g=make(name);g.rotation.x=Math.PI/2;
        mesh(g,new THREE.BoxGeometry(.065,.08,len),steel,0,.02,len/2);
        mesh(g,new THREE.BoxGeometry(.065,.13,.085),pants,0,-.04,.045);
        if(name!=="Pistol")mesh(g,new THREE.BoxGeometry(.075,.095,.21),wood,0,.01,-.09);
        const tip=joint(g,0,.02,len+.055);tip.name='Muzzle flash';tip.visible=false;
        const flash=mesh(tip,new THREE.OctahedronGeometry(.10,0),new THREE.MeshBasicMaterial({color:0xffc65a}));flash.scale.set(.72,.72,1.8);
        mesh(tip,new THREE.OctahedronGeometry(.065,0),new THREE.MeshBasicMaterial({color:0xfff8d8}),0,0,.045);
        muzzles[name]=tip;
      }
    }
  }
  let phase=0,held=variant?null:"Axe";
  function setWeapon(name){held=name;for(const [key,g] of Object.entries(weapons))g.visible=key===held;for(const flash of Object.values(muzzles))flash.visible=false;}
  if(variant){root.scale.set(variant==="tank"?1.32:variant==="fast"?.82:1,1,variant==="tank"?1.16:1);const eye=new THREE.MeshBasicMaterial({color:variant==="boss"?0xfab65c:0xe6db99});for(const side of [-1,1])mesh(head,new THREE.BoxGeometry(.032,.012,.012),eye,side*.038,.126,.083);}
  function animate(dt,mode,speed,gatherProgress,{aiming=false,recoil=0,flash=false,hit=0}={}){
    const moving=mode==='WALK'||mode==='RUN';const run=mode==='RUN';const act=mode==='GATHER'||mode==='ATTACK';const fire=mode==='FIRE';const enemy=!!variant;const ready=!enemy&&!!muzzles[held]&&(aiming||fire);
    phase+=dt*(moving?Math.max(2.6,speed*4.2):2.2);const stride=moving?(run?.83:.50):0;
    const p=Math.sin(phase),bounce=moving?Math.abs(p)*(run?.049:.025):Math.sin(phase)*.004;
    body.position.y=damp(body.position.y,bounce,14,dt);
    body.rotation.x=damp(body.rotation.x,enemy?-.16*hit:0,20,dt);
    if(enemy){skinMat.emissive.setHex(0xffddaa);skinMat.emissiveIntensity=.55*hit;shirtMat.emissive.setHex(0xffb070);shirtMat.emissiveIntensity=.30*hit;}
    torso.rotation.x=damp(torso.rotation.x,act?.14:ready?-.035*recoil:run?.17:moving?.055:0,12,dt);
    torso.rotation.z=damp(torso.rotation.z,moving?Math.cos(phase)*.028:Math.sin(phase)*.009,10,dt);
    torso.rotation.y=damp(torso.rotation.y,act?Math.sin(gatherProgress*Math.PI*2)*.27:moving?p*.07:0,12,dt);
    for(let i=0;i<2;i++){
      const leg=legs[i],arm=arms[i],s=i===0?-1:1,cycle=p*s;
      leg.hip.rotation.x=damp(leg.hip.rotation.x,stride*cycle,16,dt);
      leg.knee.rotation.x=damp(leg.knee.rotation.x,moving?Math.max(0,-cycle)*(.62+(run?.38:0)):.025,16,dt);
      leg.ankle.rotation.x=damp(leg.ankle.rotation.x,moving?-.18*cycle:0,16,dt);
      const chop=act&&i===1;const reach=enemy,gun=ready&&i===1,support=ready&&i===0&&held!=='Pistol';
      arm.shoulder.rotation.z=damp(arm.shoulder.rotation.z,s*(gun?.035:support?-.16:chop?.24:.12),15,dt);
      arm.shoulder.rotation.x=damp(arm.shoulder.rotation.x,gun?-1.38-.12*recoil:support?-1.14:reach?-1.35+(act?.25*Math.sin(phase*2):.10*Math.sin(phase)):chop?-.8-1.45*Math.sin(gatherProgress*Math.PI):moving?-stride*cycle*.83:0,gun?32:16,dt);
      arm.elbow.rotation.x=damp(arm.elbow.rotation.x,gun?-.17-.08*recoil:support?-.45:reach?-.24:chop?-0.52:moving?-(run?.70:.34):-.08,gun?32:16,dt);
    }
    for(const [name,g] of Object.entries(weapons))g.visible=!enemy&&name===held;
    for(const [name,muzzle] of Object.entries(muzzles))muzzle.visible=flash&&ready&&name===held;
  }
  // Cosmetic death; the simulation has already removed the enemy.
  function fall(progress){
    const t=THREE.MathUtils.clamp(progress,0,1),drop=t*t;
    body.rotation.x=-Math.PI/2*drop;body.position.y=.16*drop;
    torso.rotation.set(-.08*(1-t),0,.025*drop);
    for(let i=0;i<2;i++){
      const arm=arms[i],leg=legs[i],sign=i===0?-1:1;
      arm.shoulder.rotation.set(-.75*(1-t),0,sign*(.12+.42*t));
      arm.elbow.rotation.x=-.20*(1-t);
      leg.hip.rotation.x=.16*Math.sin(t*Math.PI);leg.knee.rotation.x=.32*Math.sin(t*Math.PI);leg.ankle.rotation.x=0;
    }
    if(variant){skinMat.emissiveIntensity=0;shirtMat.emissiveIntensity=0;}
  }
  function resetPose(){
    body.position.y=0;body.rotation.set(0,0,0);torso.rotation.set(0,0,0);
    for(const a of arms){a.shoulder.rotation.set(0,0,0);a.elbow.rotation.set(0,0,0);}
    for(const l of legs){l.hip.rotation.set(0,0,0);l.knee.rotation.set(0,0,0);l.ankle.rotation.set(0,0,0);}
    if(variant){skinMat.emissiveIntensity=0;shirtMat.emissiveIntensity=0;}
    for(const flash of Object.values(muzzles))flash.visible=false;
  }
  return {root,animate,setWeapon,fall,resetPose,muzzles};
}
