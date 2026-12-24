import * as THREE from './vendor/three.module.min.js';
import {cameraOccluder} from './simulation.js';
export const WORLD_LIMIT=49;
const mat=(color)=>new THREE.MeshStandardMaterial({color,flatShading:true,roughness:1});
function rand(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
export function createWorld(scene, layout=null){
  const rng=rand(7392),group=new THREE.Group();scene.add(group);
  let trees=[{x:1.7,z:-3.2,s:1.03},{x:-3.4,z:-3.8,s:1.14},{x:4.1,z:-5.4,s:.94}];
  let rocks=[{x:-4.5,z:1.7,s:.83},{x:5.4,z:-2.6,s:.72}];
  for(let i=0;i<220;i++){let x=(rng()-.5)*95,z=(rng()-.5)*95;if(Math.hypot(x,z)<(layout?3.3:7)||trees.some(t=>Math.hypot(t.x-x,t.z-z)<1.8))continue;trees.push({x,z,s:.75+rng()*.65});}
  for(let i=0;i<60;i++){let x=(rng()-.5)*94,z=(rng()-.5)*94;if(Math.hypot(x,z)<6||trees.some(t=>Math.hypot(t.x-x,t.z-z)<.9))continue;rocks.push({x,z,s:.30+rng()*.9});}
  if(layout){trees=layout.trees;rocks=layout.rocks;}else{trees.forEach(t=>{t.hits=3;t.r=.25*t.s;});rocks.forEach(r=>r.r=.57*r.s);}
  // Flat triangulated ground with a subtle patchwork of natural tones.
  const size=layout?49:104;const plane=new THREE.PlaneGeometry(size,size,36,36);plane.rotateX(-Math.PI/2);
  const ground=plane.toNonIndexed();plane.dispose();const pos=ground.attributes.position;const colors=[];const color=new THREE.Color();
  for(let i=0;i<pos.count;i+=3){const x=(pos.getX(i)+pos.getX(i+1)+pos.getX(i+2))/3,z=(pos.getZ(i)+pos.getZ(i+1)+pos.getZ(i+2))/3;const path=Math.abs(x-1.4*Math.sin(z*.12))<1.3&&z<2;const clearing=Math.hypot(x,z)<(layout?3.3:7);const hue=path?.105:clearing?.20:.25;const light=(path?.36:clearing?.36:.32)+(rng()-.5)*.055;color.setHSL(hue,path?.29:.28,light);for(let j=0;j<3;j++)colors.push(color.r,color.g,color.b);}
  ground.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));group.add(new THREE.Mesh(ground,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1})));
  const temp=new THREE.Object3D();const dummy=new THREE.Matrix4();const branches=[];
  function instances(geo,material,items,transform){const m=new THREE.InstancedMesh(geo,material,items.length);items.forEach((t,i)=>{temp.position.set(0,0,0);temp.rotation.set(0,0,0);temp.scale.set(1,1,1);transform(t,i,temp);temp.updateMatrix();m.setMatrixAt(i,temp.matrix);});m.computeBoundingSphere();group.add(m);return m;}
  const trunk=instances(new THREE.CylinderGeometry(.11,.20,2.55,6),mat(0x79563c),trees,(t,i,o)=>{o.position.set(t.x,1.275*t.s,t.z);o.scale.setScalar(t.s);o.rotation.y=i*1.35;});
  branches.push(trunk);
  for(let k=0;k<3;k++){const tier=instances(new THREE.ConeGeometry(1.10-k*.22,2.1-k*.19,7,1),mat([0x345841,0x416c49,0x547a4d][k]),trees,(t,i,o)=>{o.position.set(t.x,(1.79+k*.72)*t.s,t.z);o.scale.setScalar(t.s);o.rotation.y=i*.9+k*.4;});branches.push(tier);}
  const stumps=instances(new THREE.CylinderGeometry(.18,.23,.24,7),mat(0x996b46),trees,(t,i,o)=>{o.position.set(t.x,-5,t.z);o.scale.setScalar(t.s);});
  const stone=instances(new THREE.DodecahedronGeometry(.72,0),mat(0x81847b),rocks,(r,i,o)=>{o.position.set(r.x,.27*r.s,r.z);o.scale.set(r.s,.72*r.s,r.s*.82);o.rotation.set(.2,i*.8,.14);});
  // Grass is clustered in instanced triangular tufts, leaving the clearing readable.
  const tuftGeo=new THREE.BufferGeometry();tuftGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.13,0,0,.12,0,0,-.035,.38,.015,0,0,-.11,0,0,.14,.03,.28,-.03,-.12,0,-.08,.09,0,.12,.16,.30,.12],3));tuftGeo.computeVertexNormals();
  const grass=[];for(let i=0;i<1750;i++){let x=(rng()-.5)*(layout?47:90),z=(rng()-.5)*(layout?47:90);if(Math.hypot(x,z)<3.3||Math.abs(x-1.4*Math.sin(z*.12))<1.5&&z<2)continue;grass.push({x,z,s:.40+rng()*.64,a:rng()*6.28});}
  instances(tuftGeo,new THREE.MeshStandardMaterial({color:0x6b8d4f,flatShading:true,side:THREE.DoubleSide}),grass,(g,i,o)=>{o.position.set(g.x,.01,g.z);o.scale.setScalar(g.s);o.rotation.y=g.a;});
  const shadowMat=new THREE.MeshBasicMaterial({color:0x293c2a,transparent:true,opacity:.14,depthWrite:false});
  const shadows=instances(new THREE.CircleGeometry(1,12).rotateX(-Math.PI/2),shadowMat,trees,(t,i,o)=>{o.position.set(t.x+.36*t.s,.012,t.z+.15*t.s);o.scale.set(1.1*t.s,1,.83*t.s);});
  const rockShadows=instances(new THREE.CircleGeometry(1,10).rotateX(-Math.PI/2),shadowMat,rocks,(r,i,o)=>{o.position.set(r.x+.1,.015,r.z);o.scale.set(.61*r.s,1,.45*r.s);});
  // Preserve the original instance matrices; hide only visual occluders.
  // Trees remain in the rules/collision data and depleted trunks stay gone.
  const hiddenTrees=new Set(),hiddenRocks=new Set(),treeMatrices=branches.map(mesh=>trees.map((_,i)=>{const m=new THREE.Matrix4();mesh.getMatrixAt(i,m);return m;}));
  const rockMatrices=rocks.map((_,i)=>{const m=new THREE.Matrix4();stone.getMatrixAt(i,m);return m;});
  const invisible=new THREE.Matrix4().makeTranslation(0,-50,0);
  function hideOccluders(target,camera){
    trees.forEach((t,i)=>{
      if(t.hits<=0){hiddenTrees.delete(i);return;}
      const hide=cameraOccluder(target,camera,t,1.15*t.s+.18);
      if(hide===hiddenTrees.has(i))return;
      if(hide)hiddenTrees.add(i);else hiddenTrees.delete(i);
      branches.forEach((mesh,k)=>{mesh.setMatrixAt(i,hide?invisible:treeMatrices[k][i]);mesh.instanceMatrix.needsUpdate=true;});
    });
    rocks.forEach((r,i)=>{
      const hide=cameraOccluder(target,camera,r,r.r+.12);
      if(hide===hiddenRocks.has(i))return;
      if(hide)hiddenRocks.add(i);else hiddenRocks.delete(i);
      stone.setMatrixAt(i,hide?invisible:rockMatrices[i]);stone.instanceMatrix.needsUpdate=true;
    });
  }
  function updateTree(t){
    const i=trees.indexOf(t);if(t.hits>0)return;
    dummy.makeTranslation(t.x,-20,t.z);for(const mesh of [...branches,shadows]){mesh.setMatrixAt(i,dummy);mesh.instanceMatrix.needsUpdate=true;}
    temp.position.set(t.x,.12*t.s,t.z);temp.scale.setScalar(t.s);temp.rotation.set(0,0,0);temp.updateMatrix();stumps.setMatrixAt(i,temp.matrix);stumps.instanceMatrix.needsUpdate=true;stumps.computeBoundingSphere();
  }
  function reset(){for(const i of hiddenTrees)branches.forEach((mesh,k)=>{mesh.setMatrixAt(i,treeMatrices[k][i]);mesh.instanceMatrix.needsUpdate=true;});for(const i of hiddenRocks){stone.setMatrixAt(i,rockMatrices[i]);stone.instanceMatrix.needsUpdate=true;}hiddenTrees.clear();hiddenRocks.clear();trees.forEach((t,i)=>{if(t.hits===0){for(let k=0;k<branches.length;k++){temp.position.set(t.x,(k===0?1.275:1.79+(k-1)*.72)*t.s,t.z);temp.scale.setScalar(t.s);temp.rotation.set(0,k===0?i*1.35:i*.9+(k-1)*.4,0);temp.updateMatrix();branches[k].setMatrixAt(i,temp.matrix);branches[k].instanceMatrix.needsUpdate=true;}temp.position.set(t.x+.36*t.s,.012,t.z+.15*t.s);temp.scale.set(1.1*t.s,1,.83*t.s);temp.rotation.set(0,0,0);temp.updateMatrix();shadows.setMatrixAt(i,temp.matrix);shadows.instanceMatrix.needsUpdate=true;dummy.makeTranslation(t.x,-5,t.z);stumps.setMatrixAt(i,dummy);stumps.instanceMatrix.needsUpdate=true;}t.hits=3;});}
  function dispose(){scene.remove(group);group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}return {trees,rocks,updateTree,reset,dispose,hideOccluders};
}
