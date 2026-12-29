import * as T from 'three'
import { makeExhibits } from './exhibits.js'
import { makeGuide } from './guide.js'

// Offsets from each native front door, keeping clear of resident entrances.
// The biography stands just inside the village gate, independent of the ten doors.
const welcome={x:-4.1,z:11.05,yaw:.71,slug:'bio',project:'bio'}
const doors=[
  ['hermes-worker',-.76,-1.29], ['factory-app',.46,-1.55],
  ['dependencies',.96,.99], ['hermes-review',-.94,1.30],
  ['frontera',-.72,-1.12], ['frontera',1.54,1.04],
  ['software-factory',.48,1.51], ['bastion-one',-.75,1.36],
  ['factory-plan',.72,1.19], ['hermes',-.9,-1.22]
]
const route=[
  {house:doors.length, eye:[-1.39,13.62], host:[-2.69,10.65], via:[[-.32,15.6]], hostVia:[[-.32,15.6],[-1,14.24]], left:true},
  {house:9, eye:[-.88,10.73], host:[1.04,8.35], via:[[-.28,12.35]], hostVia:[[-.08,9.83]]},
  {house:6, eye:[-2.25,4.23], host:[-4.04,2.21], via:[[-.35,7.62],[-1.02,5.58]], left:true},
  {house:7, eye:[.58,.42], host:[2.51,-1.48], via:[[-1.43,3.35],[-.12,1.96]], hostVia:[[-2.2,1.28],[0,-.27]]},
  {house:5, eye:[.81,-9.86], host:[.04,-12.5], via:[[.15,-3.67],[.06,-7.8]]}
]
const point=([x,z])=>new T.Vector3(x,0,z)
const mix=T.MathUtils.lerp
const mixAngle=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k
const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')

export function createVisit(scene,game,houses,ui){
  const sites=houses.map((h,i)=>{
    const [slug,dx,dz]=doors[i]
    const x=h.doorX+dx,z=h.doorZ+dz
    const project=slug.startsWith('hermes')?'hermes':slug.startsWith('factory')?'software-factory':slug==='dependencies'?'bastion-one':slug
    return {x,z,y:game._height(x,z),yaw:h.yaw,slug,project}
  })
  sites.push({...welcome,y:game._height(welcome.x,welcome.z)})
  const art=makeExhibits(scene,sites)
  const guide=makeGuide()
  const man=guide.model
  scene.add(man)
  const contact=new T.Mesh(new T.CircleGeometry(.36,24),new T.MeshBasicMaterial({color:0x271a0e,transparent:true,opacity:.32,depthWrite:false}))
  contact.rotation.x=-Math.PI/2
  scene.add(contact)
  const pose={x:0,z:19.35,pitch:-.13,yaw:0}
  let framing=0
  const start=[0,13.38],hello=[0,17.43]
  let phase='approach',index=0,progress=0,clock=0,near=-1,model=false,panning=false,quiet=false
  let path,hostPath,initialYaw=0,previous='',greetingTime=0
  function publish(){
    const state={phase,index,near:sites[near]?.project,model,panning,quiet}
    const key=JSON.stringify(state)
    if(key!==previous){previous=key;ui.publish(state)}
  }
  function place(x,z,yaw){
    const y=game._height(x,z)
    man.position.set(x,y+.012,z)
    man.rotation.y=yaw
    contact.position.set(x,y+.025,z)
  }
  function greet(){
    phase='greeting';greetingTime=0
    Object.assign(pose,{x:0,z:19.35,yaw:0,pitch:-.142})
    place(...hello,0)
  }
  function begin(n){
    if(n===route.length){index=n;phase='free';return}
    index=n
    const leg=route[n]
    const from=n?route[n-1].eye:[0,19.35]
    const origin=n?route[n-1].host:hello
    const waypoints=leg.via.map(point)
    path=new T.CatmullRomCurve3([point(from),...waypoints,point(leg.eye)])
    const lead=leg.hostVia?.map(point)??waypoints.slice(0,-1)
    hostPath=new T.CatmullRomCurve3([point(origin),...lead,point(leg.host)])
    initialYaw=pose.yaw
    progress=0
    phase='walking'
    if(reduced.matches)arrive()
  }
  function arrive(){
    const {eye,host,house}=route[index]
    const table=sites[house]
    const [x,z]=eye
    const cx=mix(table.x,host[0],.34),cz=mix(table.z,host[1],.34)
    Object.assign(pose,{x,z,yaw:Math.atan2(x-cx,z-cz),pitch:-.14})
    place(...host,Math.atan2(x-host[0],z-host[1]))
    phase='stop';near=house
  }
  function walkPath(dt){
    const length=path.getLength()
    const span=Math.max(.56+length/2.32,hostPath.getLength()/2.5)
    progress=Math.min(1,progress+dt/span)
    const p=progress
    // Start the guide first. Ease the visitor in and turn toward the display on arrival.
    const u=Math.max(0,(p-.09)/.91)
    const visitor=path.getPointAt(mix(u,smooth(u,0,1),.53))
    const t=Math.min(1,p*1.1)
    const guideAt=hostPath.getPointAt(t)
    const ahead=hostPath.getTangentAt(t)
    const speed=guideAt.distanceTo(new T.Vector3(man.position.x,0,man.position.z))/Math.max(dt,.001)
    const {host,eye,house}=route[index],table=sites[house]
    const face=Math.atan2(eye[0]-host[0],eye[1]-host[1])
    const direction=mixAngle(Math.atan2(ahead.x,ahead.z),face,smooth(p,.78,1))
    place(guideAt.x,guideAt.z,mixAngle(man.rotation.y,direction,1-Math.exp(-12*dt)))
    const focus=smooth(p,.64,1)*.66
    const cx=mix(guideAt.x,table.x,focus),cz=mix(guideAt.z,table.z,focus)
    pose.x=visitor.x;pose.z=visitor.z
    pose.yaw=mixAngle(initialYaw,Math.atan2(visitor.x-cx,visitor.z-cz),smooth(p,0,.26))
    pose.pitch=-.14
    if(p>=1)arrive()
    return Math.min(3,speed)
  }
  function nearby(x,z){
    let best=3.54,hit=-1
    sites.forEach((s,i)=>{
      const d=Math.hypot(s.x-x,s.z-z)
      if(d<best){best=d;hit=i}
    })
    return hit
  }
  function manual(){
    if(model||phase==='free')return
    phase='free';near=-1;publish()
  }
  function action(name){
    if(name==='quiet')quiet=!quiet
    else if(name==='free')manual()
    else if(name==='resume'){
      if(index===route.length){index=0;greet()}
      else arrive()
    }else if(name==='restart'){index=0;near=-1;greet()}
    else if(name==='skip'&&phase==='walking')arrive()
    else if(name==='next'){
      if(phase==='approach')greet()
      if(phase==='greeting')begin(0)
      else if(phase==='stop')begin(index+1)
    }else if(name==='interact'){
      if(phase==='stop')ui.open(sites[route[index].house].slug)
      else if(phase==='free'&&near>=0)ui.open(sites[near].slug)
      else if(phase==='walking')arrive()
      else if(phase==='greeting'||phase==='approach')action('next')
    }
    publish()
  }
  function update(dt,x,z){
    clock+=dt
    let speed=0,gesture='idle'
    if(!model){
      if(phase==='approach'){
        const duration=2.42
        const t=Math.min(1,clock/duration)
        const z0=mix(start[1],hello[1],1-(1-t)**1.24)
        speed=Math.abs(z0-man.position.z)/Math.max(.001,dt)
        place(0,z0,0)
        gesture='walk'
        if(t===1)greet()
      }else if(phase==='greeting'){
        greetingTime+=dt
        gesture=greetingTime<2.24?'wave':'talk'
        if(!reduced.matches&&greetingTime>5.25)begin(0)
      }else if(phase==='walking'){
        speed=walkPath(dt);gesture='walk'
      }else if(phase==='stop'){
        gesture=route[index].left?'point-left':'point'
      }else{
        near=nearby(x,z)
        const dx=x-man.position.x,dz=z-man.position.z
        man.rotation.y=mixAngle(man.rotation.y,Math.atan2(dx,dz),1-Math.exp(-3*dt))
        man.visible=contact.visible=Math.hypot(dx,dz)>.63
      }
    }
    if(phase!=='free'||model)man.visible=contact.visible=true
    guide.animate(dt,speed,gesture)
    art.update(dt,model?-1:phase==='stop'?route[index].house:phase==='free'?near:-1)
    publish()
    if(phase==='free')return null
    // Move down the approach path on portrait screens to fit the guide and exhibit.
    // Ease the extra distance in at each stop without changing the desktop route.
    const prior=index===0?0:1
    const goal=phase==='stop'?1:phase==='walking'?
      prior*(1-smooth(progress,0,.24))+smooth(progress,.62,1):0
    framing=reduced.matches?goal:T.MathUtils.damp(framing,goal,10,dt)
    const portrait=1-smooth(innerWidth/innerHeight,.5,1.32)
    const offset=portrait*framing*1.77
    return {...pose,x:pose.x+Math.sin(pose.yaw)*offset,z:pose.z+Math.cos(pose.yaw)*offset,
      pitch:pose.pitch-.065*portrait}
  }
  function collide(x,z){
    for(const s of sites){
      const c=Math.cos(s.yaw),d=Math.sin(s.yaw)
      const u=(x-s.x)*c-(z-s.z)*d,v=(x-s.x)*d+(z-s.z)*c
      const a=1.04-Math.abs(u),b=.69-Math.abs(v)
      if(a<=0||b<=0)continue
      if(a<b){x+=c*a*Math.sign(u||1);z-=d*a*Math.sign(u||1)}
      else{x+=d*b*Math.sign(v||1);z+=c*b*Math.sign(v||1)}
    }
    return {x,z}
  }
  place(...start,0)
  if(reduced.matches)greet()
  function tap(camera,pointer){
    if(!model&&!quiet&&near>=0&&(phase==='stop'||phase==='free')&&art.hit(near,camera,pointer)){
      action('interact')
    }
  }
  return {action,update,manual,collide,tap,paused:ui.paused,
    mode(m,p){model=m;panning=p;publish()}}
}
