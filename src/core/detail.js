// Far stitches need fewer triangles. Every knitted thing gets a simple twin of its stitch, and stitches too small to see are left out.
import { TubeGeometry, CatmullRomCurve3, TorusKnotGeometry, IcosahedronGeometry, Vector3, Sphere } from '../../vendor/three.module.min.js';
const V=(x,y,z)=>new Vector3(x,y,z);
function simple(kind){ // position, normal and uv of a cheap stitch, knot or pompom
  if(kind==="knot") return new TorusKnotGeometry(.55,.24,14,3,2,3); if(kind==="pom") return new IcosahedronGeometry(.5,0);
  const legs=[1,-1].map(s=>new TubeGeometry(new CatmullRomCurve3([[-.42,.68,-.08],[-.34,.34,.2],[-.18,-.08,.28],[-.07,-.48,0]].map(([x,y,z])=>V(x*s,y,z))),2,.23,3,false)), g=legs[0].clone(); let at=0;
  for(const n of ["position","normal","uv"]){ const a=legs.map(l=>l.attributes[n].array), b=new Float32Array(a[0].length*2); b.set(a[0]); b.set(a[1],a[0].length); g.attributes[n].array=b; g.attributes[n].count=b.length/g.attributes[n].itemSize; } at=legs[0].attributes.position.count; g.setIndex([...legs[0].index.array,...[...legs[1].index.array].map(i=>i+at)]); return g; }
export function makeDetail(scene){ const L=[], low={}, c=new Vector3(), s=new Vector3(), look=new Vector3();
  const kindOf=n=>n>400?"knot":n===80?"pom":n>=36&&n<=80?"v":null;
  function add(m){ const g=m.geometry, tris=(g.index?g.index.count:g.attributes.position.count)/3, kind=kindOf(tris); if(!m.isInstancedMesh||!kind||m.count<60) return; low[kind]??=simple(kind); const f=low[kind].clone(); for(const n in g.attributes) if(g.attributes[n].isInstancedBufferAttribute) f.setAttribute(n,g.attributes[n]);
    const moves=!m.frustumCulled, ball=new Sphere(); if(!m.boundingSphere) m.computeBoundingSphere(); ball.copy(m.boundingSphere); let size=0; for(let i=0,e=m.instanceMatrix.array;i<20;i++){ const o=Math.floor(i/20*m.count)*16; size=Math.max(size,s.set(e[o],e[o+1],e[o+2]).length(),s.set(e[o+4],e[o+5],e[o+6]).length()); } f.boundingSphere=g.boundingSphere; L.push({m,near:g,far:f,ball,moves,size:size||.05}); }
  scene.traverse(o=>{ if(o.isMesh) add(o); });
  /** bent: the ground is curved into a planet right now, so nothing is where its box says */
  return { list:L, update(camera,height,bent,only=-1){ const px=height/(2*Math.tan(camera.fov*Math.PI/360)); look.set(0,0,-1).applyQuaternion(camera.quaternion);
    for(const o of L){ if(!(o.m.layers.mask&only)) continue; c.copy(o.ball.center).applyMatrix4(o.m.matrixWorld); const k=o.m.matrixWorld.getMaxScaleOnAxis(), r=o.ball.radius*k+(o.moves?1.2:0), d=Math.max(.4,c.distanceTo(camera.position)-r), p=o.size*k*px/d; let on=p>(bent?1.5:.85);
      if(on&&o.moves&&!bent&&c.sub(camera.position).dot(look)<-r) on=false; o.m.visible=on; const g=p<5.5?o.far:o.near; if(o.m.geometry!==g) o.m.geometry=g; } } }; }
