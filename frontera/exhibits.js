import * as T from 'three'

// All dimensions in metres. A single vertex-coloured mesh holds the joinery,
// inlay and nails. Each miniature has its own silhouette and motion.
const tau = 2 * Math.PI
const gold = 0xffc05b, ivory = 0xfff4bd, amber = 0xe88839, copper = 0xa04b25
const dark = 0x3c2117, oak = 0x774124, edge = 0xb4773c, brass = 0xe8a643
const point = (r,a,y) => [r*Math.cos(a), y, r*Math.sin(a)]
const box = new T.BoxGeometry()
const disc = new T.CylinderGeometry(1,1,1,16)
const spike = new T.ConeGeometry(1,1,8)
const gem = new T.OctahedronGeometry()
const sphere = new T.IcosahedronGeometry(1,0)

function workshop() {
  const vertices=[], colors=[], wires=[], dyes=[]
  const v = new T.Vector3(), tint = new T.Color()
  const transform = new T.Object3D()
  function stamp(shape, color, xyz, size, turn=[0,0,0]) {
    transform.position.set(...xyz)
    transform.scale.set(...size)
    transform.rotation.set(...turn)
    transform.updateMatrix()
    const source=shape.attributes.position, indices=shape.index
    tint.set(color)
    for(let i=0;i<(indices?.count ?? source.count);i++){
      v.fromBufferAttribute(source,indices ? indices.getX(i) : i).applyMatrix4(transform.matrix)
      vertices.push(v.x,v.y,v.z)
      colors.push(tint.r,tint.g,tint.b)
    }
  }
  function fold(color,a,b,c){
    vertices.push(...a,...b,...c)
    tint.set(color)
    for(let i=0;i<3;i++) colors.push(tint.r,tint.g,tint.b)
  }
  function thread(color,...path){
    tint.set(color)
    for(let i=1;i<path.length;i++){
      wires.push(...path[i-1],...path[i])
      for(let j=0;j<2;j++) dyes.push(tint.r,tint.g,tint.b)
    }
  }
  function circle(r,y,color,tilt=0){
    const path=[]
    for(let i=0;i<=64;i++){
      const [x,,z]=point(r,tau*i/64,0)
      path.push([x,y+z*Math.sin(tilt),z*Math.cos(tilt)])
    }
    thread(color,...path)
  }
  function geometry(points,shades){
    const result=new T.BufferGeometry()
    result.setAttribute('position',new T.Float32BufferAttribute(points,3))
    result.setAttribute('color',new T.Float32BufferAttribute(shades,3))
    result.computeBoundingSphere()
    return result
  }
  function finish(physical=false){
    const group=new T.Group()
    if(vertices.length){
      const surface=geometry(vertices,colors)
      surface.computeVertexNormals()
      const material=physical
        ? new T.MeshStandardMaterial({vertexColors:true,roughness:.8,flatShading:true})
        : new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
      const object=new T.Mesh(surface,material)
      object.castShadow=object.receiveShadow=physical
      group.add(object)
    }
    if(wires.length)group.add(new T.LineSegments(geometry(wires,dyes),
      new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.92,depthWrite:false})))
    return group
  }
  return {stamp,fold,thread,circle,finish}
}

function trestle(){
  const {stamp,finish}=workshop()
  for(let i=-1;i<=1;i++){
    stamp(box,[0x925027,0x864320,0xa25e30][i+1],[0,.85,i*.275],[1.56,.10,.267])
    for(let j=0;j<4;j++){
      const x=.18*Math.cos(3*j+i), z=i*.275+.05*Math.sin(j*3.81)
      stamp(box,j%2?oak:edge,[x,.901,z],[.67+.09*j,.002,.004],[0,.018*j,0])
    }
  }
  stamp(box,dark,[0,.34,0],[1.33,.115,.12])
  stamp(box,edge,[0,.396,0],[1.3,.012,.125])
  for(const side of [-1,1]){
    const x=.535*side
    stamp(box,dark,[x,.746,0],[.18,.11,.775])
    stamp(box,oak,[x,.105,0],[.18,.15,.745])
    stamp(box,edge,[x,.185,0],[.19,.026,.72])
    stamp(box,oak,[x,.46,0],[.14,.58,.14])
    stamp(box,oak,[.355*side,.56,0],[.078,.565,.082],[0,0,-side*.67])
    stamp(box,dark,[0,.755,.333*side],[1.32,.115,.086])
    stamp(box,brass,[0,.797,.378*side],[1.35,.009,.012])
    for(let i=-4;i<=4;i++){
      stamp(box,i%2?edge:brass,[i*.135,.75,.38*side],[.046,.046,.012],[0,0,Math.PI/4])
    }
    for(const sign of [-1,1]){
      stamp(box,oak,[x,.445,.19*sign],[.125,.585,.107],[sign*-.255,0,0])
      stamp(box,brass,[x,.237,.245*sign],[.138,.031,.123],[sign*-.255,0,0])
      stamp(box,dark,[x,.024,.25*sign],[.2,.104,.17])
      stamp(box,brass,[side*.73,.858,sign*.345],[.104,.104,.14])
      stamp(gem,ivory,[side*.732,.911,sign*.345],[.023,.01,.023])
    }
    stamp(box,copper,[side*.727,.903,0],[.048,.009,.795])
    stamp(box,brass,[side*.727,.908,0],[.009,.004,.762])
  }
  // Recessed brass instrument with a dark enamel field.
  for(const [r,y,c] of [[.39,.908,brass],[.37,.915,dark],[.314,.922,edge],[.3,.928,0x352525]])
    stamp(disc,c,[0,y,0],[r,.012,r])
  return finish(true)
}

function dial(){
  const {stamp,thread,circle,finish}=workshop()
  circle(.35,.95,gold)
  circle(.285,.955,ivory)
  circle(.18,.974,amber)
  for(let i=0;i<24;i++){
    const a=i*tau/24
    thread(gold,point(.304,a,.955),point(.34,a,.955))
    if(i%3===0){
      stamp(gem,ivory,point(.35,a,.956),[.017,.024,.017])
      thread(ivory,point(.238,a-.12,.963),point(.205,a,.965),point(.25,a+.11,.963))
      thread(gold,point(.19,a,.966),point(.268,a,.965))
    }
  }
  return finish()
}

// The upper run carries the brief out. The lower one brings evidence home.
// These six stations match the readable circuit in the project detail.
const circuit=[[-.4,.193],[0,.193],[.4,.193],[.4,-.193],[0,-.193],[-.4,-.193]]
function logicBoard(){
  const {stamp,thread,finish}=workshop()
  circuit.forEach(([x,y],i)=>{
    const [nx,ny]=circuit[(i+1)%circuit.length]
    const c=i<3?gold:ivory
    const turn=i===2||i===5?Math.PI/4:0
    stamp(box,copper,[x,y,0],[.219,.182,.058],[0,0,turn])
    stamp(box,c,[x,y,0],[.204,.167,.075],[0,0,turn])
    stamp(box,dark,[x,y,0],[.17,.139,.084],[0,0,turn])
    stamp(gem,c,[x,y,0],[.046,.054,.102])
    // The tracks have actual thickness so they survive at street distance.
    const vertical=x===nx
    const mid=[(x+nx)/2,(y+ny)/2,0]
    stamp(box,c,mid,vertical?[.018,.28,.014]:[.27,.018,.014])
    for(const k of [-1,1]){
      const dx=vertical?k*.043:0,dy=vertical?0:k*.043
      thread(amber,[x+dx,y+dy,0],[nx+dx,ny+dy,0])
    }
  })
  for(const k of [-1,1]){
    thread(gold,[-.527,.16*k,0],[-.585,.16*k,0],[-.585,.31*k,0],[-.52,.372*k,0],[.52,.372*k,0],[.585,.31*k,0],[.585,.16*k,0],[.527,.16*k,0])
    stamp(gem,ivory,[0,.372*k,0],[.052,.03,.025])
  }
  return finish()
}

function signals(figure){
  const packets=new T.InstancedMesh(gem,new T.MeshBasicMaterial({color:0xfffad4}),3)
  packets.frustumCulled=false
  figure.add(packets)
  const pose=new T.Matrix4()
  return t=>{
    for(let i=0;i<3;i++){
      const phase=(t*.93+2*i)%6, j=Math.floor(phase), f=phase-j
      const [x,y]=circuit[j], [nx,ny]=circuit[(j+1)%6]
      pose.makeScale(.041,.041,.065).setPosition(x+(nx-x)*f,y+(ny-y)*f,.024)
      packets.setMatrixAt(i,pose)
    }
    packets.instanceMatrix.needsUpdate=true
  }
}

function citadel(){
  const {stamp,circle,thread,fold,finish}=workshop()
  stamp(spike,copper,[0,-.195,0],[.35,.31,.35],[Math.PI,0,0])
  stamp(disc,gold,[0,-.044,0],[.358,.043,.358])
  for(let i=0;i<9;i++)stamp(sphere,i%2?amber:gold,point(.21,i*tau/9,-.115),[.112,.085,.11])
  for(const [x,z,h,r] of [[0,-.075,.36,.119],[-.197,.077,.21,.078],[.193,.073,.24,.083]]){
    stamp(disc,ivory,[x,h/2-.025,z],[r,h,r])
    stamp(disc,gold,[x,h-.054,z],[r*1.12,.033,r*1.12])
    stamp(spike,copper,[x,h+.035,z],[r*1.3,.15,r*1.3])
    for(const f of [-1,1])stamp(box,copper,[x,h*.66-.018,z+r*f],[.031,.062,.009])
    thread(ivory,[x,h+.03,z],[x,h+.17,z])
    fold(amber,[x,h+.18,z],[x+.126,h+.143,z],[x,h+.112,z])
  }
  stamp(box,gold,[0,.053,.1],[.392,.153,.115])
  stamp(box,copper,[0,.034,.163],[.068,.108,.009])
  circle(.385,-.068,gold)
  circle(.22,-.223,amber)
  return finish()
}

function folio(){
  const {stamp,thread,finish}=workshop()
  stamp(box,amber,[0,0,0],[.877,.63,.042])
  stamp(box,ivory,[0,0,0],[.848,.6,.046])
  for(const f of [-1,1]){
    const bar=(color,x,y,w,h)=>stamp(box,color,[x*f,y,.026*f],[w,h,.006])
    bar(copper,0,.22,.77,.09)
    for(let i=0;i<3;i++)stamp(gem,gold,[(i*.045-.325)*f,.22,.033*f],[.014,.014,.014])
    for(let i=0;i<5;i++){
      const y=.1-.078*i, x=(-.205+.032*(i%2))*f
      thread(copper,[x-.14*f,y+.018,.032*f],[x-.118*f,y,.032*f],[x-.14*f,y-.018,.032*f])
      bar(i%2?copper:amber,x*f,y,.138+.046*(i%3),.026)
    }
    for(let i=0;i<4;i++)bar(i%2?amber:copper,.073+i*.08,-.215+.036*(i+1),.054,.072*(i+1))
    thread(copper,[.045*f,.009,.034*f],[.138*f,.09,.034*f],[.211*f,.066,.034*f],[.341*f,.146,.034*f])
  }
  return finish()
}

function atlas(){
  const {stamp,thread,circle,finish}=workshop()
  circle(.417,0,amber,Math.PI*.5)
  circle(.375,0,gold,-.64)
  circle(.346,0,gold,.7)
  stamp(gem,ivory,[0,0,0],[.088,.144,.088])
  for(let i=0;i<5;i++){
    const a=i*tau/5+.32
    const branch=(r,t,z)=>[r*Math.cos(t),r*Math.sin(t),z]
    const fork=branch(.224,a,i%2?.102:-.117)
    stamp(sphere,gold,fork,[.049,.049,.049])
    thread(ivory,[0,0,0],fork)
    for(const sign of [-1,1]){
      const tip=branch(.39,a+.31*sign,.07*sign)
      const bend=branch(.292,a+.28*sign,.02*sign)
      thread(gold,fork,bend,tip)
      stamp(gem,sign>0?ivory:amber,tip,[.04,.056,.04])
    }
  }
  return finish()
}

// Local u runs from the binding to the fore-edge of either page.
// A raised shoulder and a shallow gutter keep the spread legible in profile.
const pageDepth=u=>.023+.086*u+.067*Math.sin(Math.PI*u)
function memoir(){
  const {stamp,thread,fold,finish}=workshop()
  const leather=0x782d18, ribbon=0xb13321
  stamp(disc,leather,[0,0,-.044],[.062,.773,.061])
  for(const y of [-.346,-.286,.286,.346])stamp(disc,gold,[0,y,-.044],[.067,.022,.067])
  for(const side of [-1,1]){
    const p=(u,y,d=0)=>[side*(.009+.542*u),y,pageDepth(u)+d]
    const bound=(u,y)=>[side*(.009+.542*u),y,-.055+.087*u]
    const quad=(color,a,b,c,d)=>{fold(color,a,b,c);fold(color,c,d,a)}
    // Leather boards and brass fillets, visible from the street behind the lectern.
    const tilt=[0,-side*.16,0]
    stamp(box,leather,[side*.29,0,-.032],[.596,.753,.057],tilt)
    stamp(box,amber,[side*.29,0,-.032],[.598,.756,.014],tilt)
    for(const y of [-.322,.322]){
      stamp(box,gold,[side*.519,y,.008],[.097,.094,.071],tilt)
      stamp(gem,ivory,[side*.532,y,.008],[.022,.022,.058])
    }
    thread(gold,[side*.077,.32,-.103],[side*.514,.32,-.032],
      [side*.514,-.32,-.032],[side*.077,-.32,-.103],[side*.077,.32,-.103])
    // Each leaf follows the same bend, with gilt lines across the cut edges.
    for(let n=0;n<24;n++){
      const a=n/24, b=(n+1)/24
      const color=new T.Color(0xffedb3).lerp(new T.Color(0xc57732),.44*Math.exp(-n*.32)).getHex()
      quad(color,p(a,-.34),p(a,.34),p(b,.34),p(b,-.34))
      for(const y of [-.34,.34]){
        quad(amber,p(a,y),p(b,y),bound(b,y),bound(a,y))
        for(const d of [-.018,-.043,-.066])thread(ivory,p(a,y,d),p(b,y,d))
      }
    }
    quad(gold,p(1,-.34),p(1,.34),bound(1,.34),bound(1,-.34))
    for(const d of [-.018,-.043,-.066])thread(copper,p(1,-.34,d),p(1,.34,d))
    // Written lines follow the curved paper instead of crossing the gutter.
    const ink=(y,start,end,h,color)=>{
      for(let n=0;n<10;n++){
        const a=start+(end-start)*n/10, b=start+(end-start)*(n+1)/10
        quad(color,p(a,y,.004),p(a,y+h,.004),p(b,y+h,.004),p(b,y,.004))
      }
    }
    for(const y of [-.291,.286])ink(y,.092,.919,.006,amber)
    for(let n=0;n<3;n++)ink(-.136-.048*n,.15,n===2?.65:.848,.016,copper)
    if(side>0){
      ink(.194,.154,.73,.034,leather)
      for(let n=0;n<5;n++)ink(.127-.047*n,.15,[.84,.73,.874,.815,.51][n],.015,copper)
      stamp(gem,amber,p(.819,.213,.008),[.027,.037,.018])
    }else{
      // Illuminated M on the left leaf.
      const mark=(u,y)=>p(u,y,.016)
      for(const [u,v] of [[.72,.658],[.342,.28]])
        quad(leather,mark(u,.205),mark(v,.205),mark(v,-.049),mark(u,-.049))
      for(const u of [.66,.34]){
        const s=u>.5?1:-1
        quad(leather,mark(u+.029*s,.205),mark(u-.03*s,.205),mark(.5,.071),mark(.5,.011))
      }
      for(const y of [.238,-.083])stamp(gem,amber,mark(.5,y),[.046,.023,.018])
    }
  }
  // Forked silk bookmark below the page block.
  const a=[-.455,-.329,.116], b=[-.373,-.329,.137], c=[-.425,-.419,.168]
  fold(ribbon,a,b,c)
  fold(ribbon,a,c,[-.474,-.47,.17])
  fold(ribbon,b,c,[-.391,-.472,.171])
  thread(gold,[-.444,-.347,.141],[-.457,-.44,.175])
  return finish()
}

// Curl the loose sheet around the spine. The outer edge trails the root
// slightly during a turn, and settles into the curvature of the facing page.
function leafTurn(figure){
  const page=new T.PlaneGeometry(1,1,22,32)
  const pos=page.attributes.position, uv=page.attributes.uv
  const colors=[]
  for(let i=0;i<pos.count;i++){
    const u=uv.getX(i),row=Math.round(uv.getY(i)*32)
    const ink=row>3&&row<29&&row%3===0&&u>.13&&u<.77+.08*Math.sin(row)
    colors.push(...new T.Color(ink?0xd29343:0xffeda8).toArray())
  }
  page.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  pos.setUsage(T.DynamicDrawUsage)
  page.boundingSphere=new T.Sphere(new T.Vector3(),.75)
  const sheet=new T.Mesh(page,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  sheet.name='Turning page'
  figure.add(sheet)
  return time=>{
    const f=(time%5.6)/1.95
    sheet.visible=f<1
    if(!sheet.visible)return
    const phase=Math.PI*f*f*(3-2*f)
    const lift=Math.sin(phase)
    for(let i=0;i<pos.count;i++){
      const u=uv.getX(i),v=uv.getY(i)
      const angle=phase+lift*(.42*(.5-u)+.29*(v-.5))
      const radius=.009+.542*u
      pos.setXYZ(i,radius*Math.cos(angle),.678*(v-.5)+.038*lift*u*u,
        pageDepth(u)-.008+.03*Math.min(1,lift*6)+radius*Math.sin(angle)*.85)
    }
    pos.needsUpdate=true
  }
}

function glowMap(){
  const pixels=new Uint8Array(64*64*4)
  for(let i=0;i<4096;i++){
    const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
    pixels.set([255,255,255,Math.round(255*Math.max(0,1-r)**2)],4*i)
  }
  const texture=new T.DataTexture(pixels,64,64)
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

export function makeExhibits(scene,sites){
  const wood=trestle(), ring=dial(), texture=glowMap()
  const starChart=atlas()
  const figures={bio:memoir(),hermes:logicBoard(),frontera:citadel(),'software-factory':folio(),
    'bastion-one':starChart,epicatlas:starChart}
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  const tables=[]
  const pieces=sites.map(({x,y,z,yaw,project},index)=>{
    const group=new T.Group()
    group.name='Exhibit '+project
    group.position.set(x,y,z)
    group.rotation.y=yaw
    const dial=ring.clone()
    const figure=figures[project].clone()
    const transmit=project==='hermes'?signals(figure):null
    const turn=project==='bio'?leafTurn(figure):null
    const aura=new T.Sprite(new T.SpriteMaterial({
      map:texture,color:gold,transparent:true,depthWrite:false,opacity:.41,
    }))
    aura.scale.set(1.74,1.72,1)
    const sparks=new T.BufferGeometry()
    const positions=new T.BufferAttribute(new Float32Array(36*3),3)
    positions.setUsage(T.DynamicDrawUsage)
    sparks.setAttribute('position',positions)
    sparks.boundingSphere=new T.Sphere(new T.Vector3(0,1.43,0),.96)
    const motes=new T.Points(sparks,new T.PointsMaterial({
      size:.08,color:ivory,transparent:true,map:texture,depthWrite:false,
    }))
    const scan=project==='software-factory'
      ? new T.Mesh(new T.BoxGeometry(.81,.017,.078),new T.MeshBasicMaterial({color:gold}))
      : null
    if(scan)figure.add(scan)
    group.add(wood.clone(),dial,figure,aura,motes)
    tables.push(group)
    scene.add(group)
    let focus=0
    return (dt,seconds,active)=>{
      const t=seconds+index*1.47
      focus=reduced?.matches?Number(active):T.MathUtils.damp(focus,Number(active),6,dt)
      const lift=1.45+.037*Math.sin(1.64*t)+.048*focus
      dial.rotation.y=t*.28
      figure.position.y=lift
      figure.scale.setScalar(.92+.118*focus)
      figure.rotation.y=project==='frontera'?t*.46:.38*Math.sin(t*.86)
      if(transmit)transmit(t)
      if(turn){
        figure.rotation.x=-.31
        turn(reduced?.matches?3:seconds+3.5)
      }
      figure.rotation.z=.047*Math.sin(t*.95)
      if(scan)scan.position.y=.225*Math.sin(t*1.95)
      aura.position.y=lift
      aura.material.opacity=.39+.19*focus+.025*Math.sin(t*3)
      motes.material.size=.078+.044*focus
      for(let i=0;i<positions.count;i++){
        const f=(i*.618+t*(.129+.013*(i%6)))%1
        const angle=i*2.4+t*.58
        const r=.113+.31*Math.sin(f*Math.PI)+.04*Math.sin(i)
        positions.setXYZ(i,r*Math.cos(angle),.94+1.025*f,r*Math.sin(angle))
      }
      positions.needsUpdate=true
    }
  })
  let elapsed=0
  function update(dt,activeIndex){
    if(!reduced?.matches)elapsed+=dt
    pieces.forEach((animate,i)=>animate(dt,elapsed,i===activeIndex))
  }
  update(0,-1)
  function hit(index,camera,pointer){
    const ray=new T.Raycaster()
    ray.setFromCamera(pointer,camera)
    return ray.intersectObject(tables[index]).some(({object})=>object.isMesh && object.visible)
  }
  return {update,hit}
}
