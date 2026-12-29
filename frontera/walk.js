import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { landscape } from './landscape.js'

const find = id => document.getElementById(id)
const canvas = find('island')
const assets = new URL('/frontera/', document.baseURI)
const loader = new GLTFLoader().setPath(new URL('models/', assets).href)
const pack = ['croft', 'weaver', 'inn', 'smithy', 'watch', 'chapel', 'hovel']
const cast = [
  ['Shepherd',.92,.97,.945], ['Courier',.88,.96,.92], ['Miller',1.1,.96,1.03],
  ['Herbalist',.91,.91,.91], ['Farmer',1.08,1.01,1.045],
]
const touch = matchMedia('(pointer:coarse)').matches
const clamp = T.MathUtils.clamp
const setProgress = text => { find('progress').textContent = text }

function prepare(model) {
  model.traverse(child => {
    if (!child.isMesh) return
    child.castShadow = child.receiveShadow = true
    if (child.material.map) child.material.map.anisotropy = 4
  })
  return model
}

function settlement(scene, game, buildings, gate) {
  const houses = []
  for (let i=0;i<10;i++) {
    const [x,y,z,yaw,width,depth,id,doorX,doorZ] = Array.from({length:9},(_,j) => game._house(i,j))
    const mesh = prepare(buildings[id].scene.clone())
    const bounds = new T.Box3().setFromObject(mesh)
    const center = bounds.getCenter(new T.Vector3())
    const group = new T.Group()
    mesh.position.set(-center.x,-bounds.min.y,-center.z)
    group.add(mesh)
    group.position.set(x,y-.05,z)
    group.scale.setScalar(6)
    group.rotation.y = yaw
    scene.add(group)
    houses.push({x,y,z,yaw,width,depth,doorX,doorZ})
  }
  const arch = prepare(gate.scene)
  arch.position.set(0,game._height(0,15.5),15.5)
  scene.add(arch)
  return houses
}

function residents(scene, game, gltf) {
  const shadowShape=new T.CircleGeometry(.38,18)
  const shadowMaterial=new T.MeshBasicMaterial({color:0x382e18,transparent:true,opacity:.26,depthWrite:false})
  const people=cast.map(([name,x,y,z]) => {
    const model = prepare(clone(gltf.scene))
    model.traverse(child=>{
      if(child.isSkinnedMesh)child.visible=child.name===name
    })
    if (!model.getObjectByName(name)) throw Error('Missing villager '+name)
    model.scale.set(x,y,z)
    const shadow=new T.Mesh(shadowShape,shadowMaterial)
    shadow.rotation.x=-Math.PI/2
    scene.add(model,shadow)
    const mixer=new T.AnimationMixer(model)
    const action=name=>mixer.clipAction(T.AnimationClip.findByName(gltf.animations,name)).play()
    return { model, shadow, mixer, idle:action('Idle_Loop'), walk:action('Walk_Loop') }
  })
  let time=19
  return dt=>{
    // Fast-forward the sleeping hours. All positions come from the game's routes.
    time=(time+dt*(time>47||time<5?4:.72))%60
    game._sample(time)
    people.forEach(({model,shadow,mixer,idle,walk},i)=>{
      const value=j=>game._resident(i,j)
      model.position.set(value(0),value(1)+.024*model.scale.y,value(2))
      shadow.position.set(value(0),value(1)+.018,value(2))
      model.rotation.y=value(3)
      shadow.visible=model.visible=value(7)<.85
      const walking=clamp(value(5),0,1)
      idle.weight=1-walking
      walk.weight=walking
      walk.time=value(4)/1.55*walk.getClip().duration
      walk.paused=true
      mixer.update(dt)
    })
  }
}

const embedded=document.documentElement.classList.contains('embed')
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
const surface=find('interaction')
// Conservative radial section through the cliff, treetops and tallest roofs.
// Fit both projected edges to the space left between the title and controls.
const profile=[[33.6,2],[33.6,-5],[24,-10],[12,-14],[1,-16],[31,10],[21,14]]

function frameModel(camera,world,angle,elevation,zoom,float,panX,panY){
  const W=innerWidth, H=innerHeight
  const top=embedded?4:Math.min(78,H*.16)
  const bottom=embedded?62:Math.min(130,H*.21)
  const focus=H/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)))
  const c=Math.cos(elevation), s=Math.sin(elevation)
  const halfWidth=.46*W
  let minD=38
  for(const [r,y] of profile)
    minD=Math.max(minD,y*s+r*Math.hypot(c,focus/halfWidth))
  function edges(d) {
    let high=0,low=0
    for(const [r,y] of profile){
      for(const z of [-r,r]){
        const h=(y*c-z*s)*focus/(d-z*c-y*s)
        high=Math.max(high,h)
        low=Math.min(low,h)
      }
    }
    return {high,low}
  }
  let lo=minD, hi=Math.max(lo,40+80*focus/Math.max(1,H-top-bottom))
  for(let i=0;i<12;i++){
    const mid=(lo+hi)/2, {high,low}=edges(mid)
    if(high-low>(H-top-bottom)*.95)lo=mid
    else hi=mid
  }
  const d=Math.max(38,hi*zoom)
  const {high,low}=edges(hi)
  const shift=(bottom-top-high-low)/2+float
  camera.far=Math.max(260,d+60)
  camera.setViewOffset(W,H,-panX,shift-panY,W,H)
  camera.position.set(d*c*Math.sin(angle),world.base+d*s,d*c*Math.cos(angle))
  // Keep rotating smoothly even through the poles and under the island.
  camera.rotation.set(-elevation,angle,0,'YXZ')
  if(embedded){
    // Outside the island, vertical swipes go straight through to the page.
    const rx=Math.min(W,35*focus/Math.sqrt(d*d-34*34)+16)
    const ry=Math.min(H,(high-low)*.56/zoom+12)
    const cy=(H+top-bottom)/2
    surface.style.clipPath='ellipse('+Math.round(rx)+'px '+Math.round(ry)+'px at 50% '+cy+'px)'
  }
}

function controls(camera,game,world,scene,tour) {
  const held=new Set(),contacts=new Map(),pointers=new Map()
  const fog=scene.fog
  let x,z,yaw,pitch,angle,elevation,zoom,targetZoom
  let model=!tour&&new URLSearchParams(location.search).get('view')!=='walk'
  let panX=0,panY=0,panning=false
  function pan(dx,dy){
    panX=clamp(panX+dx,-innerWidth*.43,innerWidth*.43)
    panY=clamp(panY+dy,-innerHeight*.4,innerHeight*.4)
  }
  let spin=0,tilt=0,last=0,intro=0,elapsed=0
  const key=code=>Number(held.has(code)||Array.from(contacts.values()).includes(code))
  function stop(){
    held.clear();contacts.clear();pointers.clear()
    spin=tilt=0
  }
  function home(){
    panX=panY=0;panning=false
    angle=.35
    elevation=.45+.24*clamp((1.68-camera.aspect)/.84,0,1)
    zoom=targetZoom=1
  }
  function street(){x=0;z=21.7;yaw=0;pitch=.025}
  function updateMode(){
    stop()
    world.atmosphere.visible=!(embedded&&model)
    // Street-level clouds can cross the orbit camera as the island turns.
    world.clouds.visible=!model
    scene.fog=model?null:fog
    camera.clearViewOffset()
    camera.fov=model?36:tour?streetFov(camera.aspect):63
    camera.far=260
    camera.updateProjectionMatrix()
    surface.style.clipPath=''
    if(tour){
      tour.mode(model,panning)
      surface.setAttribute('aria-label',model?'Drag the island to rotate. Use Pan or Shift and drag to move it. V returns to the tour.':'Follow Matt or move with WASD. Press E at a table to interact. V shows the island.')
      return
    }
    find('walk').classList.toggle('overhead',model)
    if(embedded)window.parent.postMessage({type:'frontera-view',model},location.origin)
    find('view').textContent=model?'Walk the village':'Back to model'
    find('help').textContent=model?'Drag to rotate  ·  Scroll to zoom':'WASD to walk  ·  Drag to look'
    find('caption').textContent=model?(touch?'Drag to rotate  ·  Pinch to zoom':'The floating village'):(touch?'Drag to look around':'An island walk  /  Five villagers')
    surface.setAttribute('aria-label',model?
      'Village model. Drag or use the arrow keys to rotate. Pinch, scroll or use plus and minus to zoom. V to walk.':
      'Village walk. Use WASD or the arrow keys to walk, drag to look around. V to return to the model.')
  }
  function reset(){
    stop();intro=0
    if(model){home();tour?.mode(true,false)}
    else if(tour)tour.action('restart')
    else street()
  }
  function toggle(){model=!model;intro=0;updateMode()}
  function quiet(){
    if(tour){tour.action('quiet');return}
    if(!embedded)find('reveal').hidden=!find('walk').classList.toggle('quiet')
  }
  function changeZoom(factor){
    intro=0
    targetZoom=clamp(targetZoom*factor,.2,1.8)
  }
  if(!tour){
    find('reset').onclick=reset
    find('view').onclick=toggle
    find('reveal').onclick=quiet
  }
  const act=name=>{
    stop()
    if(name==='view')toggle()
    else if(name==='reset')reset()
    else if(name==='pan'){panning=!panning;tour?.mode(model,panning)}
    else if(name==='out')changeZoom(1.26)
    else if(name==='in')changeZoom(1/1.26)
    else if(name!=='pause')tour?.action(name)
  }
  window.addEventListener('keydown',e=>{
    if(tour?.paused())return
    surface.classList.remove('pointer')
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(e.code==='Escape'){stop();surface.blur();return}
    if(!e.repeat&&e.code==='KeyV')toggle()
    if(!e.repeat&&e.code==='KeyH')quiet()
    if(!e.repeat&&e.code==='KeyR')reset()
    if(!e.repeat&&e.code==='KeyE'&&!model)tour?.action('interact')
    if(!model&&/^(Key[WASD]|Arrow)/.test(e.code))tour?.manual()
    if(model&&(e.key==='+'||e.key==='='||e.key==='-')){
      e.preventDefault()
      changeZoom(e.key==='-'?1.14:1/1.14)
    }
    if(e.code.startsWith('Arrow'))e.preventDefault()
    held.add(e.code)
  })
  window.addEventListener('keyup',e=>held.delete(e.code))
  window.addEventListener('blur',stop)
  for(const btn of document.querySelectorAll('[data-code]')){
    btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);contacts.set(e.pointerId,btn.dataset.code)}
    btn.onlostpointercapture=btn.onpointercancel=btn.onpointerup=e=>contacts.delete(e.pointerId)
  }
  surface.oncontextmenu=e=>{if(model)e.preventDefault()}
  surface.addEventListener('wheel',e=>{
    if(!model||(embedded&&document.activeElement!==surface&&!e.ctrlKey))return
    const factor=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1
    const previous=targetZoom
    changeZoom(Math.exp(clamp(e.deltaY*factor*(e.ctrlKey?.009:.0013),-.4,.4)))
    if(!embedded||previous!==targetZoom)e.preventDefault()
  },{passive:false})
  surface.onpointerdown=e=>{
    if((e.button!==0&&!(model&&e.button===2))||pointers.size>=2)return
    surface.classList.add('pointer')
    surface.focus({preventScroll:true})
    surface.setPointerCapture(e.pointerId)
    const tap=!!tour&&!model&&pointers.size===0
    for(const p of pointers.values())p.tap=false
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey||panning,tap})
    spin=tilt=intro=0
    last=e.timeStamp
  }
  surface.onpointermove=e=>{
    const p=pointers.get(e.pointerId)
    if(!p)return
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    const other=Array.from(pointers.values()).find(v=>v!==p)
    if(other&&model){
      pan(dx/2,dy/2)
      const before=Math.hypot(other.x-p.x,other.y-p.y)
      const after=Math.hypot(other.x-e.clientX,other.y-e.clientY)
      if(before>4&&after>4){changeZoom(before/after);zoom=targetZoom}
    }else if(model&&p.pan){
      pan(dx,dy)
    }else if(model){
      const k=3.3/Math.max(240,Math.min(innerHeight,innerWidth))
      const da=-dx*k,de=dy*k
      angle+=da;elevation+=de
      const dt=clamp((e.timeStamp-last)/1000,.008,.075)
      spin=T.MathUtils.lerp(spin,clamp(da/dt,-4,4),.48)
      tilt=T.MathUtils.lerp(tilt,clamp(de/dt,-4,4),.48)
    }else{
      if(!dx&&!dy)return
      // Filter small touch movements before breaking away from the guide.
      if(p.tap && Math.hypot(dx,dy)<6)return
      p.tap=false
      tour?.manual()
      yaw-=dx*.005;pitch=clamp(pitch-dy*.005,-1.27,1.23)
    }
    p.x=e.clientX;p.y=e.clientY;last=e.timeStamp
  }
  surface.onlostpointercapture=surface.onpointercancel=surface.onpointerup=e=>{
    const p=pointers.get(e.pointerId)
    if(!pointers.delete(e.pointerId))return
    if(p.tap && e.type==='pointerup' && Math.hypot(e.clientX-p.x,e.clientY-p.y)<6){
      tour.tap(camera,new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight))
    }
    if(e.timeStamp-last>80||e.type==='pointercancel'||pointers.size)spin=tilt=0
  }
  home();street();updateMode()
  if(model&&!reduceMotion.matches)intro=1
  function move(dt){
    const guided=tour?.update(dt,x,z)
    const rotate=key('ArrowLeft')-key('ArrowRight')
    const forward=key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')
    const across=key('KeyD')-key('KeyA')
    if(model){
      if(rotate||across||forward||pointers.size)find('rotate-hint')?.classList.add('used')
      if(rotate||across||forward)intro=spin=tilt=0
      angle+=(rotate+across)*dt*1.6
      elevation+=forward*dt*1.35
      let float=0
      if(!reduceMotion.matches){
        if(!pointers.size){
          angle+=(spin+.056*intro)*dt
          elevation+=tilt*dt
          spin*=Math.exp(-6.8*dt);tilt*=Math.exp(-6.8*dt)
          intro=Math.max(0,intro-dt/8)
        }
        elapsed+=dt
        float=2.1*Math.sin(elapsed*1.16)
      }
      zoom=reduceMotion.matches?targetZoom:T.MathUtils.damp(zoom,targetZoom,14,dt)
      frameModel(camera,world,angle,elevation,zoom,float,panX,panY)
      return
    }
    if(guided){
      x=guided.x;z=guided.z;yaw=guided.yaw;pitch=guided.pitch
      camera.position.set(x,game._height(x,z)+1.62,z)
      camera.rotation.set(pitch,yaw,0,'YXZ')
      return
    }
    yaw+=rotate*dt*1.9
    const speed=(key('ShiftLeft')||key('ShiftRight')?5.2:2.85)*dt/Math.max(1,Math.hypot(across,forward))
    x+=speed*(across*Math.cos(yaw)-forward*Math.sin(yaw))
    z-=speed*(across*Math.sin(yaw)+forward*Math.cos(yaw))
    const limit=Math.max(1,Math.hypot(x,z)/26.8)
    x/=limit;z/=limit
    for(const tree of world.trees){
      const dx=x-tree.x,dz=z-tree.z,d=Math.hypot(dx,dz)
      if(d<.56&&d>0){x=tree.x+.56*dx/d;z=tree.z+.56*dz/d}
    }
    // The monumental gate is outside the ten native building colliders.
    for(const pier of [-2.91,2.91]){
      const dx=x-pier,dz=z-15.5,px=1.56-Math.abs(dx),pz=1.36-Math.abs(dz)
      if(px<=0||pz<=0)continue
      if(px<pz)x+=Math.sign(dx||1)*px
      else z+=Math.sign(dz||1)*pz
    }
    if(tour){const result=tour.collide(x,z);x=result.x;z=result.z}
    game._resolve(x,z)
    x=game._resolved(0);z=game._resolved(1)
    camera.position.set(x,game._height(x,z)+(tour?1.62:1.7),z)
    camera.rotation.set(pitch,yaw,0,'YXZ')
  }
  return {move,act}
}

const streetFov=aspect=>Math.min(107,Math.max(57,T.MathUtils.radToDeg(2*Math.atan(.455/aspect))))

export async function start(ui){
  if(!window.WebAssembly||!canvas.getContext('webgl2',{antialias:true,alpha:true}))
    throw Error('A browser with WebGL 2 and WebAssembly is required for this walk.')
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const camera=new T.PerspectiveCamera(63,1,.055,260)
  function resize(){
    camera.aspect=innerWidth/innerHeight
    if(ui&&camera.fov!==36)camera.fov=streetFov(camera.aspect)
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2400000/(innerWidth*innerHeight))))
    renderer.setSize(innerWidth,innerHeight,false)
  }
  resize();addEventListener('resize',resize)
  const scene=new T.Scene()
  const script=new URL('island.js',assets).href
  const {default:createIsland}=await import(/* @vite-ignore */ script)
  const game=await createIsland({locateFile:path=>new URL(path,assets).href})
  if(!game._island_init())throw Error('The island could not be generated.')
  let loaded=0
  const models=await Promise.all([...pack,'frontera_entrance','villagers'].map(async name=>{
    const model=await loader.loadAsync(name+'.glb')
    setProgress('Unpacking the village  ·  '+(++loaded)+' / 9')
    return model
  }))
  const houses=settlement(scene,game,models,models[7])
  const world=landscape(scene,game,houses)
  const people=residents(scene,game,models[8])
  const tour=ui?.create(scene,game,houses,ui)
  const control=controls(camera,game,world,scene,tour)
  let then=performance.now(),painted=false,ambient=0
  function frame(now){
    const dt=clamp((now-then)/1000,0,.16)
    then=now
    if(!document.hidden){
      // Keep the street alive around the dialog without advancing the tour.
      // Paint once even if a direct project link opened before loading finished.
      const reading=ui?.paused()
      ambient+=dt
      if(reading&&painted&&ambient<1/15){requestAnimationFrame(frame);return}
      if(!reading||!reduceMotion.matches||!painted)people(ambient)
      ambient=0
      if(!reading||!painted)control.move(reading?0:dt)
      renderer.render(scene,camera)
      painted=true
    }
    requestAnimationFrame(frame)
  }
  frame(then)
  if(!ui)find('cover').hidden=true
  return control
}
if(!find('portfolio'))start().catch(error=>{
  console.error(error)
  setProgress(error.message.includes('WebGL 2')?error.message:'The island couldn’t load. Check your connection and try again.')
  find('retry').hidden=false
  find('retry').onclick=()=>location.reload()
})
