import * as T from 'three'

// Tileable multi-scale noise drives albedo, microrelief and roughness.
export function material(kind){
  const n=256, pixels=n*n
  let seed=57
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const layers=[4,8,16,32,64,128,256].map(size=>{
    const values=Float32Array.from({length:size*size},random)
    const at=(x,y)=>values[(x%size)+(y%size)*size]
    return (u,v)=>{
      const x=Math.floor(u*size),y=Math.floor(v*size),a=u*size-x,b=v*size-y
      return (at(x,y)*(1-a)+at(x+1,y)*a)*(1-b)+(at(x,y+1)*(1-a)+at(x+1,y+1)*a)*b
    }
  })
  const wood=kind==='wood', sand=kind==='sand'
  const data=new Uint8Array(pixels*4), rough=new Uint8Array(pixels*4)
  for(let i=0;i<pixels;i++){
    const u=i%n/n,v=Math.floor(i/n)/n
    const f=layers.reduce((sum,l,j)=>sum+(l(u,v)-.5)/(1+j*.21),0)
    const grain=wood?.14*Math.sin(u*99+layers[0](u,v)*7+f):0
    const wet=sand?T.MathUtils.smoothstep(layers[0](u,v)*.6+layers[2](u,v)*.4+f*.05,.65,.78):0
    const c=T.MathUtils.clamp(.81+f*.23+grain-wet*.34,.15,1)*255
    data.set([c,c,c,255],4*i)
    rough.set([0,T.MathUtils.clamp((wood?.68:.86)+f*.16-wet*.76,.09,1)*255,0,255],4*i)
  }
  function texture(bytes){
    const map=new T.DataTexture(bytes,n,n)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.repeat.setScalar(sand?5:1)
    map.generateMipmaps=true
    map.minFilter=T.LinearMipMapLinearFilter
    map.magFilter=T.LinearFilter
    map.anisotropy=4
    map.needsUpdate=true
    return map
  }
  const map=texture(data)
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:sand?.012:.035,roughnessMap:texture(rough),envMapIntensity:.42})
}

export function lighting(scene,camera,renderer){
  const probe=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType})
  const capture=new T.CubeCamera(.2,90,probe)
  capture.position.set(0,2,0)
  capture.update(renderer,scene)
  scene.environment=probe.texture
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1)})
  const pass=new T.Scene(), ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const size=new T.Vector2()
  const shader=new T.ShaderMaterial({
    uniforms:{frame:{value:target.texture},depth:{value:target.depthTexture},inv:{value:camera.projectionMatrixInverse},world:{value:camera.matrixWorld}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
    varying vec2 v;
    uniform sampler2D frame,depth;
    uniform mat4 inv,world;
    void main(){
      vec4 p=inv*vec4(v*2.-1.,texture2D(depth,v).r*2.-1.,1.);
      vec3 ray=mat3(world)*(p.xyz/p.w);
      float reach=min(length(ray),38.);
      vec3 dir=normalize(ray);
      vec3 col=texture2D(frame,v).rgb;
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      float haze=0.;
      // Integrate sunlight through gaps in the canopy, stopping at scene depth.
      for(int i=0;i<16;i++){
        vec3 q=world[3].xyz+dir*reach*(float(i)+jitter)/16.;
        vec2 s=q.xz-q.y*vec2(.625,-.375);
        float holes=sin(s.x*1.4+s.y*.6)+sin(s.y*1.7)+.38*sin(s.x*4.+s.y*3.);
        haze+=smoothstep(1.1,2.2,holes)*smoothstep(0.,4.,q.y);
      }
      col+=vec3(1.,.84,.45)*haze*reach*.00115;
      vec3 sun=normalize(vec3(15.,24.,-9.));
      col+=vec3(1.,.8,.44)*pow(max(dot(dir,sun),0.),65.)*smoothstep(15.,37.,reach)*2.;
      for(int i=0;i<2;i++){
        vec3 lamp=vec3(i==0?-3.:3.,4.2,-5.63)-world[3].xyz;
        float t=clamp(dot(dir,lamp),0.,reach);
        float d=length(dir*t-lamp);
        col+=vec3(1.,.47,.09)*exp(-d*5.)*.85;
      }
      col=max(vec3(0.),(col-.09)*1.12+.083);
      col*=vec3(1.04,1.03,.96)*(1.-.39*dot(v-.5,v-.5));
      col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  })
  pass.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
  return ()=>{
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x,size.y)
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(pass,ortho)
  }
}

