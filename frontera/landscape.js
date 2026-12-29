import * as T from 'three'

// The browser island is a crop of the game's village, in native metres.
// Only the rock underside, scatter, sky and worn paths are web scenery.
const tau = Math.PI * 2
const limit = (x) => Math.min(1, Math.max(0, x))
function distance(x, z, [a, b, u, v]) {
  const t = limit(((x - a) * (u - a) + (z - b) * (v - b)) / ((u - a) ** 2 + (v - b) ** 2 || 1))
  return Math.hypot(a + (u - a) * t - x, b + (v - b) * t - z)
}

export function landscape(scene, game, houses) {
  let seed = 2459
  const rnd = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const height = (x, z) => game._height(x, z)
  const base = height(0, 0)
  const sky = new T.Mesh(new T.SphereGeometry(165, 42, 32), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    vertexShader: `varying vec3 p;
      void main(){
        p=position;
        // Keep the sky centered on the viewer even on a tall screen.
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
    fragmentShader: `varying vec3 p;
      void main(){
        vec3 d=normalize(p); float ht=clamp(d.y*1.8+.06,0.,1.);
        vec3 sky=mix(vec3(.88,.83,.73),vec3(.19,.46,.73),sqrt(ht));
        sky=mix(sky,vec3(.34,.58,.76),smoothstep(.0,.56,-d.y));
        sky+=vec3(.42,.29,.12)*pow(max(0.,dot(d,normalize(vec3(.5,.45,-1.)))),12.);
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  }))
  sky.renderOrder = -10
  sky.frustumCulled = false
  const atmosphere = new T.Group()
  const clouds = new T.Group()
  atmosphere.add(sky, clouds)
  scene.add(atmosphere)
  scene.fog = new T.Fog(0xf0eddc, 20, 130)
  scene.add(new T.HemisphereLight(0xfff8ee, 0xa79883, 1.68))
  const sun = new T.DirectionalLight(0xffe1b5, 2.15)
  sun.position.set(-19, 38, 18)
  sun.target.position.set(0, base, 0)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left:-34, right:34, top:34, bottom:-34, near:1, far:94 })
  sun.shadow.normalBias = .028
  sun.shadow.bias = -.00014
  scene.add(sun, sun.target)

  const paths = [[0,23,0,-15],[-9,5,10,5],[-7,-6,11,-6]]
  for (const {doorX:x,doorZ:z} of houses)
    paths.push([x,z,0,Math.max(-12,Math.min(11,z*.62))])
  const road = (x, z) => {
    let d = Math.hypot(x,z)-3.6
    paths.forEach((r,i) => { d = Math.min(d,distance(x,z,r)-(i===0?1.55:.82)) })
    return d + Math.cos(x*3.65+z*.7)*.086 + Math.sin(z*2.4+x*1.5)*.145
  }
  const grass = new T.Color('#8b9a4e'), soil = new T.Color('#bb9463')
  const vertices=[], colors=[], triangles=[], uv=[]
  const rings = 90, sides = 272
  function ring(r, drop, cliff) {
    const start = vertices.length / 3
    for (let j=0;j<sides;j++){
      const a = tau*j/sides
      const radius = r + Math.max(0,Math.min(1,(r-25)/5))*(1.22*Math.sin(a*5)+.72*Math.cos(9*a)+.35*Math.sin(a*21))
      const x = Math.cos(a)*radius, z = Math.sin(a)*radius
      const ground = height(x,z)
      const color = new T.Color()
      if(cliff) {
        color.set('#7a6653').multiplyScalar(.65+rnd()*.48)
      } else {
        const wear = limit(.55-road(x,z)*2.5)
        color.copy(grass).lerp(soil,wear)
        // Curving cart tracks converge toward the chapel.
        const rut = Math.abs(Math.abs(x-.19*Math.sin(z*.55))-.73)
        const track = limit(1-rut*4)*limit((z+11)/4)*limit((24-z)/3)
        let light=1.16+.075*Math.sin(4*x+z)*Math.cos(z*3)+.06*Math.cos(z*2-x)-track*.32
        for(const h of houses){
          const u=x-h.x, v=z-h.z
          const a=Math.abs(u*Math.cos(h.yaw)-v*Math.sin(h.yaw))-h.width*.5
          const b=Math.abs(u*Math.sin(h.yaw)+v*Math.cos(h.yaw))-h.depth*.5
          light*=.46+.54*limit(Math.max(a,b)/1.08)
        }
        color.multiplyScalar(light)
      }
      vertices.push(x,ground-drop,z)
      uv.push(x/5,z/5)
      colors.push(color.r,color.g,color.b)
      if(start){
        const p = start+j, q = start+(j+1)%sides
        triangles.push(p-sides,q,p,p-sides,q-sides,q)
      }
    }
  }
  for(let i=0;i<=rings;i++)ring(31*i/rings,0,false)
  ring(31.3,.9,true);ring(29.9,4,true);ring(22,9,true);ring(11,13,true);ring(0,16,true)
  const ground = new T.BufferGeometry()
  ground.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  ground.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  ground.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  ground.setIndex(triangles);ground.computeVertexNormals()
  const grain=document.createElement('canvas')
  grain.width=grain.height=512
  const ink=grain.getContext('2d')
  ink.fillStyle='#efefef'
  ink.fillRect(0,0,512,512)
  for(let i=0;i<41000;i++){
    const s=rnd()**5*5+.55
    ink.fillStyle=i%3?'rgba(100,85,73,.23)':'rgba(255,250,231,.64)'
    ink.fillRect(rnd()*512,rnd()*512,s,s*.68)
  }
  const grainMap=new T.CanvasTexture(grain)
  grainMap.wrapS=grainMap.wrapT=T.RepeatWrapping
  grainMap.anisotropy=8
  const land = new T.Mesh(ground,new T.MeshStandardMaterial({vertexColors:true,map:grainMap,roughness:1}))
  land.receiveShadow = true
  scene.add(land)

  // Batch the vegetation and stones so the walk does not need thousands of draw calls.
  const batches = new Map()
  const obj=new T.Object3D()
  function place(shape,x,y,z,sx,sy,sz,color,turn=0,lean=0) {
    if (!batches.has(shape)) batches.set(shape,[])
    obj.position.set(x,y,z);obj.rotation.set(0,turn,lean);obj.scale.set(sx,sy,sz);obj.updateMatrix()
    batches.get(shape).push([obj.matrix.clone(),new T.Color(color)])
  }
  const cone=new T.ConeGeometry(1,1,8),boulder=new T.DodecahedronGeometry(1,0)
  const trunk=new T.CylinderGeometry(.65,1,1,7),blade=new T.ConeGeometry(1,1,3)
  const stones=['#827462','#746b60','#726254','#9c886b']
  const greens=['#435836','#435334','#505e32','#586d37','#314c35']
  const choose=arr=>arr[Math.floor(rnd()*arr.length)]
  const trees=[]
  for(let i=0;i<116;i++){
    const a=rnd()*tau,r=20+rnd()*9.4
    const x=Math.cos(a)*r,z=Math.sin(a)*r
    if(road(x,z)<1.8 || (z>12&&Math.abs(x)<7) || trees.some(b=>Math.hypot(b.x-x,b.z-z)<2.3))continue
    trees.push({x,z})
    const y=height(x,z),s=.65+rnd()*.7
    place(trunk,x,y+s*1.45,z,s*.18,s*3,s*.18,'#60412a')
    if(i%4!==0){
      const tone=choose(greens)
      for(let n=0;n<4;n++){
        const d=1.68-n*.29
        place(cone,x,y+s*(2.35+n*1.03),z,d*s,s*2.93,d*s,tone,rnd())
      }
    }else{
      for(let n=0;n<7;n++){
        const a=n*2.398
        place(boulder,x+Math.cos(a)*s,y+s*(3.2+rnd()*1.65),z+Math.sin(a)*s,1.65*s,1.4*s,1.65*s,choose(['#727e30','#8a8a32','#617438','#a4792f']),a)
      }
    }
  }
  for(let i=0;i<155;i++){
    const a=tau*i/155,r=29+Math.sin(a*5)*1.1
    const x=r*Math.cos(a),z=r*Math.sin(a)
    place(boulder,x,height(x,z)-2.6,z,2+rnd()*1.2,2.6+rnd()*1.4,2.4,choose(stones),a,rnd()*.48)
  }
  for(let i=0;i<15200;i++){
    const x=rnd()*57-28.5,z=rnd()*57-28.5
    if(x*x+z*z>805)continue
    const d=road(x,z),y=height(x,z)
    if(d<.04){
      if(rnd()<.23){
        const s=.024+rnd()*.093
        place(boulder,x,y+.004,z,s,s*.19,s*.68,choose(['#987b52','#b28e68','#c09b6e']),x)
      }
      continue
    }
    const s=Math.min(d*1.5,1)*(.05+rnd()*.21)
    const color=choose(['#788238','#758443','#908d3e','#a39f45'])
    place(blade,x,y+s*.42,z,s*.17,s,s*.17,color,x,.33)
    place(blade,x+s*.2,y+s*.33,z,s*.18,s*.82,s*.19,color,z,-.42)
    if(rnd()<.035)place(boulder,x,y+s*.95,z,.035,.03,.035,choose(['#e4ac2a','#f2dfbc','#9d5141']))
  }
  const haze=document.createElement('canvas')
  haze.width=512;haze.height=192
  const ctx=haze.getContext('2d')
  for(let i=0;i<92;i++){
    const x=rnd()*390+60, y=113+(rnd()-.5)*28-29*Math.sin((x-60)/390*Math.PI)
    const r=22+rnd()*43
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'rgba(255,253,246,.72)')
    g.addColorStop(.6,'rgba(255,254,249,.39)')
    g.addColorStop(1,'rgba(255,255,255,0)')
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  const vapour=new T.SpriteMaterial({map:new T.CanvasTexture(haze),opacity:.83,depthWrite:false,fog:false})
  for(let i=0;i<33;i++){
    const a=i*2.4, r=54+rnd()*37
    const cloud=new T.Sprite(vapour)
    cloud.position.set(Math.cos(a)*r,i%3===0?17+rnd()*20:-13-rnd()*27,Math.sin(a)*r)
    cloud.scale.set(29+rnd()*19,8+rnd()*10,1)
    clouds.add(cloud)
  }
  for(const [shape,data] of batches){
    const material=new T.MeshStandardMaterial({roughness:1,flatShading:true})
    const mesh=new T.InstancedMesh(shape,material,data.length)
    data.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    mesh.receiveShadow=true
    mesh.castShadow=shape!==blade
    scene.add(mesh)
  }
  return {base,trees,atmosphere,clouds}
}
