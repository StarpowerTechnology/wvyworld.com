// The night side. One star lights every planet; a clear shell round each one darkens whatever faces away from it.
export const NIGHTFALL = 0.075; // how much light is left on the dark side
export function makeDusk({ Mesh, SphereGeometry, ShaderMaterial, Vector3 }, R, reach=1.36){
  const u={ uC:{value:new Vector3()}, uL:{value:new Vector3(1,0,0)}, uR:{value:R}, uO:{value:R*reach}, uK:{value:0} };
  const m=new Mesh(new SphereGeometry(R*reach,40,24),new ShaderMaterial({ uniforms:u, transparent:true, depthWrite:false, blending:5, blendEquation:100, blendSrc:200, blendDst:202, blendSrcAlpha:200, blendDstAlpha:201,
    vertexShader:"varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
    fragmentShader:`varying vec3 w; uniform vec3 uC,uL; uniform float uR,uO,uK;
    void main(){ vec3 d=normalize(w-cameraPosition), c=uC-cameraPosition; float b=dot(c,d); vec3 q=d*b-c; float m=length(q); vec3 n=m<uR?(q-d*sqrt(uR*uR-m*m))/uR:q/m;
      float l=dot(n,uL), day=smoothstep(-.06,.5,l); vec3 k=mix(vec3(.85,.80,1.35)*${NIGHTFALL.toFixed(3)},vec3(1.12,1.08,1.02),day); k=mix(k,k*vec3(1.05,.78,.72),(1.-abs(day*2.-1.))*.35);
      gl_FragColor=vec4(mix(vec3(1.),k,uK*(1.-smoothstep(uR*1.14,uO,m))),1.); }` }));
  m.frustumCulled=false; m.renderOrder=50; m.visible=false; m.castShadow=m.receiveShadow=false;
  /** c: middle of the planet, l: direction to the star, k: 0 none, 1 full */
  m.set=(c,l,k)=>{ m.position.copy(c); u.uC.value.copy(c); u.uL.value.copy(l); u.uK.value=k; m.visible=k>.003; }; return m; }
