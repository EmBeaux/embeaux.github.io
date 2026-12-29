import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Local +Z is the direction of travel. Distance units are metres.
export function makeGuide() {
  const { PI, sin, cos, sqrt, abs, exp, max, min, floor } = Math
  const tau = PI * 2
  const clamp = (v, a, b) => max(a, min(b, v))
  const V = (x, y, z) => new T.Vector3(x, y, z)
  const skin = 0xe7a177, ear = 0xbb6f55, lips = 0xba6353
  const hair = 0x271c1c, strand = 0x3c2a25, beard = 0x4b332b, brow = 0x372621
  const shirt = 0x62756e, trim = 0x82918a, moss = 0x425954, deep = 0x32423f
  const hide = 0x79422b, russet = 0xa9633b, dark = 0x442b24, gold = 0xe5b260
  const steel = 0xa9b4b5, ink = 0x37413e
  const model = new T.Group()
  model.name = 'Matthew'
  // One merged draw per rigid piece. Leave eyelids, jaw and limbs independent.
  const bins = new Map()
  const matte = new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide})
  const metal = new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.34,side:T.DoubleSide})
  const enamel = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const group = (parent,x=0,y=0,z=0) => {
    const obj = new T.Group()
    parent.add(obj)
    obj.position.set(x,y,z)
    return obj
  }
  function add(parent,geom,color,mat=matte) {
    if (!bins.has(parent)) bins.set(parent,new Map())
    const meshes = bins.get(parent)
    if (!meshes.has(mat)) meshes.set(mat,[])
    const g = geom.index ? geom.toNonIndexed() : geom
    g.deleteAttribute('uv')
    if (!g.attributes.normal) g.computeVertexNormals()
    const col = new T.Color(color), n = g.attributes.position.count
    const rgb = new Float32Array(n*3)
    for(let i=0;i<n;i++)col.toArray(rgb,i*3)
    g.setAttribute('color',new T.BufferAttribute(rgb,3))
    meshes.get(mat).push(g)
  }
  function oval(parent,color,x,y,z,a,b,c,angle=0,mat=matte) {
    add(parent,new T.SphereGeometry(1,16,10).scale(a,b,c).rotateZ(angle).translate(x,y,z),color,mat)
  }
  function strip(parent,color,points,radius,mat=matte,closed=false){
    const path = new T.CatmullRomCurve3(points.map(p=>V(...p)),closed)
    add(parent,new T.TubeGeometry(path,max(8,points.length*3),radius,6,closed),color,mat)
  }
  function surface(parent,color,n,m,fn) {
    const pts=[],idx=[]
    for(let row=0;row<=m;row++) for(let col=0;col<=n;col++){
      const i=pts.length/3
      pts.push(...fn(col/n,row/m))
      if(row<m&&col<n)idx.push(i,i+1,i+n+1,i+1,i+n+2,i+n+1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    g.setIndex(idx)
    g.computeVertexNormals()
    add(parent,g,color)
  }
  function loft(parent,color,rows,n=16) {
    surface(parent,color,n,rows.length-1,(u,v)=>{
      const [y,a,b,z=0,x=0]=rows[Math.round(v*(rows.length-1))]
      return [x+a*sin(tau*u),y,z+b*cos(tau*u)]
    })
  }
  function panel(parent,color,points){
    const g = new T.BufferGeometry(), idx=[]
    for(let i=2;i<points.length;i++)idx.push(0,i-1,i)
    g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setIndex(idx)
    g.computeVertexNormals()
    add(parent,g,color)
  }
  const body=group(model,0,.852,0), head=group(body,0,.778,.018)
  const blink=[],legs=[],arms=[]
  const plane = y=>sqrt(max(.00001,1-((y-.006)/.181)**2))
  const rx = y=>.154*plane(y)*(1+.064*exp(-((y+.12)**2)/.0014))
  const rz = y=>.153*plane(y)
  const chin = y=>.04*clamp(-y/.153,0,1)
  function front(x,y) {
    const base=chin(y)+rz(y)*sqrt(max(0,1-(x/rx(y))**2))
    const bridge=.021*exp(-((x/.018)**2+((y+.013)/.049)**2))
    const tip=.027*exp(-((x/.025)**2+((y+.043)/.017)**2))
    const cheek=.007*exp(-(((abs(x)-.082)/.035)**2+((y+.044)/.036)**2))
    return base+bridge+tip+cheek
  }
  surface(head,skin,84,59,(u,v)=>{
    const a=(u-.5)*tau,y=.006-.181*cos(PI*v),x=sin(a)*rx(y)
    return [x,y,cos(a)>0?front(x,y):chin(y)+rz(y)*cos(a)]
  })
  // A tapered beard follows the jaw rather than hiding its silhouette.
  surface(head,beard,52,10,(u,v)=>{
    const a=(u-.5)*3.85,edge=-.144+.139*(abs(a)/1.925)**3+.004*sin(5*a)**2
    const y=-.1749+(edge+.1749)*v
    return [(rx(y)+.004)*sin(a),y-.003,chin(y)+(rz(y)+.005)*cos(a)]
  })
  for(const s of [-1,1]){
    oval(head,skin,s*.153,-.027,-.001,.027,.044,.02,-s*.19)
    oval(head,ear,s*.162,-.027,.013,.013,.028,.009,-s*.2)
    oval(head,skin,s*.15,-.036,.019,.01,.017,.007)
    oval(head,skin,s*.016,-.045,.177,.014,.011,.013)
    oval(head,0x925541,s*.015,-.051,.184,.006,.003,.005)
    // Raised eyes and lids rotate onto the curvature of the face.
    const eye=group(head,s*.057,.002,.142)
    eye.rotation.y=s*.36
    eye.rotation.z=s*.065
    blink.push(eye)
    oval(eye,0xfff4da,0,0,0,.035,.0185,.012)
    oval(eye,0x203336,-s*.002,0,.010,.015,.016,.005)
    oval(eye,0x4e828a,-s*.002,0,.013,.0129,.014,.005)
    oval(eye,0x19242b,-s*.002,.001,.016,.0087,.011,.004)
    oval(eye,0xfffcf3,-.006,.007,.020,.004,.004,.001,0,enamel)
    strip(eye,brow,[[-.035,0,.002],[-.023,.014,.006],[0,.018,.007],[.024,.013,.006],[.035,.001,.002]],.0023)
    const browPts=[[.021,.038],[.046,.048],[.071,.051],[.096,.041]]
    strip(head,brow,browPts.map(([x,y])=>[s*x,y,front(x,y)+.003]),.0057)
    strip(head,brow,[[s*.069,.049,front(.069,.049)+.003],[s*.096,.041,front(.096,.041)+.003],[s*.109,.032,front(.109,.032)+.001]],.003)
    // Smoke-grey acetate frames with separate metal bridge and pin rivets.
    const rim=[[.017,.023],[.03,.035],[.084,.037],[.115,.029],[.115,-.007],[.106,-.029],[.074,-.035],[.037,-.028],[.019,-.005]]
    const specs=rim.map(([x,y])=>[s*x,y,.186-.293*x])
    strip(head,0x776f66,specs,.00315,metal,true)
    strip(head,0xbcb9ad,specs.slice(0,4).map(([x,y,z])=>[x,y+.001,z+.003]),.0014,metal)
    strip(head,0x5a5551,[[s*.111,.023,.153],[s*.136,.022,.142],[s*.153,.01,.064],[s*.155,.005,.007],[s*.156,-.011,-.018]],.0047,metal)
    oval(head,steel,s*.122,.022,.153,.003,.003,.002,0,metal)
    const lens=new T.BufferGeometry(),indices=[]
    for(let j=2;j<specs.length;j++)indices.push(0,j-1,j)
    lens.setAttribute('position',new T.Float32BufferAttribute(specs.flat(),3))
    lens.setIndex(indices)
    head.add(new T.Mesh(lens,new T.MeshBasicMaterial({color:0xb2ccca,transparent:true,opacity:.077,depthWrite:false,side:T.DoubleSide})))
  }
  strip(head,0x898780,[[-.017,.015,.181],[0,.021,.19],[.017,.015,.181]],.0032,metal)
  // Taper the smile at each corner. Teeth form a single soft ivory arc.
  const smile=group(head,0,-.087,0)
  const mouth=(colour,top,bottom,offset)=>surface(smile,colour,26,3,(u,v)=>{
    const n=u*2-1,x=.06*n,curve=1-n*n
    const y=.014*n*n+curve*(top+(bottom-top)*v)
    return [x,y,front(x,y-.087)+offset]
  })
  mouth(lips,.012,-.017,.0025)
  mouth(0x512826,.011,-.010,.004)
  mouth(0xffedd5,.009,-.003,.005)
  for(const s of [-1,1]){
    surface(head,beard,19,5,(u,v)=>{
      const x=s*(.0004+.069*u),y=-.059-.016*u**3-(.014+.004*sin(PI*u))*(1-u**3)*v
      return [x,y,front(x,y)+.004+.006*sin(v*PI)]
    })
    for(let j=0;j<36;j++){
      const a=.25+j*.033,y=-.14+.132*(a/1.9)**3+.004*sin(j*23)
      const x=rx(y)*sin(a)
      strip(head,beard,[[s*x,y,front(x,y)+.001],[s*x,y-.004,front(x,y-.004)+.002]],.00078)
    }
  }
  oval(head,beard,0,-.114,front(0,-.114),.012,.009,.004)
  // Scalp cut and layered forelock swept from the part over the temples.
  surface(head,hair,48,14,(u,v)=>{
    const a=(u-.5)*tau,r=.016+.185*max(0,cos(a))**.82-.076
    const y=r+(.197-r)*v,radius=sqrt(max(0,1-((y-.013)/.184)**2))
    return [.16*sin(a)*radius,y,-.007+.165*cos(a)*radius]
  })
  function lock(points,thickness,color){
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)))
    surface(head,color,10,18,(u,v)=>{
      const p=curve.getPoint(v),t=curve.getTangent(v)
      const lateral=t.clone().cross(V(0,0,1)).normalize(),normal=t.clone().cross(lateral).normalize()
      const w=thickness*(.07+sin(v*PI)**.58)
      return p.addScaledVector(lateral,cos(tau*u)*w).addScaledVector(normal,sin(tau*u)*w*.78).toArray()
    })
  }
  for(let i=0;i<8;i++){
    const d=i*.009
    lock([[-.103,.106,.07-d],[-.059,.134+d*.46,.104-d],[.006,.135+d*.65,.119-d],[.078,.113+d*.64,.103-d],[.125,.072+d*.68,.056-d]],.024,i%3===1?0x342621:hair)
  }
  for(const s of [-1,1]){
    lock([[s*.096,.141,.047],[s*.136,.096,.055],[s*.145,.036,.05],[s*.14,-.028,.053]],.018,hair)
  }
  for(let i=0;i<5;i++){
    const d=i*.006
    strip(head,strand,[[-.09,.123+d,.096-d],[-.041,.141+d,.131-d],[.02,.134+d,.14-d],[.109,.093+d,.096-d]],.0012)
  }
  // Camp collar, ribbed woven shirt and a small chain visible at the neck.
  loft(body,skin,[[.37,.099,.093,.045],[.51,.089,.094,.041],[.648,.074,.071,.008],[.695,.062,.06]])
  loft(body,shirt,[[-.105,.243,.181],[-.09,.243,.179],[.071,.218,.162],[.091,.19,.139],[.19,.184,.13],[.39,.232,.146],[.49,.239,.123],[.545,.182,.102],[.565,.09,.078]],24)
  loft(body,moss,[[-.105,.244,.182],[-.09,.245,.181]],24)
  panel(body,skin,[[-.083,.54,.112],[0,.384,.151],[.083,.54,.112],[.067,.59,.078],[-.067,.59,.078]])
  strip(body,steel,[[-.075,.539,.12],[-.046,.46,.14],[0,.442,.149],[.046,.46,.14],[.074,.539,.12]],.004,metal)
  for(const s of [-1,1]){
    panel(body,trim,[[0,.38,.152],[s*.104,.477,.145],[s*.076,.584,.08],[s*.057,.509,.129]])
    panel(body,moss,[[s*.101,.478,.147],[s*.173,.504,.104],[s*.077,.587,.077]])
    strip(body,shirt,[[s*.083,.587,.071],[s*.14,.543,.104],[s*.173,.504,.105]],.005)
  }
  for(let i=0;i<3;i++)oval(body,0xe1c399,0,.337-i*.074,.149-i*.004,.011,.011,.004)
  loft(body,dark,[[.085,.199,.146],[.154,.199,.146]])
  loft(body,hide,[[.096,.201,.148],[.146,.201,.148]])
  strip(body,gold,[[-.044,.092,.154],[.044,.092,.154],[.044,.15,.154],[-.044,.15,.154]],.006,metal,true)
  for(let i=-1;i<=1;i++)
    strip(body,i===0?hide:russet,[[-.166+i*.017,.551,.019],[-.147+i*.017,.493,.119],[-.042+i*.017,.364,.154],[.101+i*.017,.195,.127],[.2+i*.011,.069,.081]],i===0?.019:.007)
  const bag=group(body,.206,.05,.071)
  bag.rotation.y=.84
  oval(bag,dark,0,0,0,.136,.136,.063)
  loft(bag,hide,[[-.111,.09,.047],[-.077,.13,.076],[.067,.127,.068],[.11,.11,.049]])
  oval(bag,russet,0,.055,.035,.13,.08,.05)
  strip(bag,dark,[[0,.077,.084],[0,.028,.087],[0,-.056,.075]],.014)
  oval(bag,gold,0,-.015,.094,.012,.012,.005,0,metal)
  for(const side of [-1,1]){
    const shoulder=group(body,.239*side,.469,0)
    const elbow=group(shoulder,0,-.283),hand=group(elbow,0,-.254)
    oval(shoulder,shirt,0,-.022,0,.09,.105,.101)
    loft(shoulder,shirt,[[-.205,.08,.082],[-.17,.087,.089],[-.016,.092,.1],[.039,.075,.078]])
    loft(shoulder,moss,[[-.212,.085,.086],[-.178,.088,.09]])
    loft(shoulder,skin,[[-.29,.054,.058],[-.21,.066,.071],[-.16,.067,.072]])
    oval(elbow,skin,0,0,0,.057,.054,.058)
    loft(elbow,skin,[[-.26,.039,.041],[-.19,.043,.046],[-.068,.063,.063],[0,.055,.058]])
    // Stylized leaves and petals wrap the exposed areas of the sleeves.
    for(let i=0;i<10;i++){
      const a=(i%5-2)*.61+.52*side
      const mid=-.072-.083*floor(i/5)
      const surfacePoint=(angle,y)=>{
        const r=y>-.068?.064+(y+.068)*-.11:.064+(y+.068)*.156
        return [sin(angle)*r,y,cos(angle)*r]
      }
      const points=[surfacePoint(a,mid+.049),surfacePoint(a+.26,mid),surfacePoint(a+.07,mid-.044),surfacePoint(a-.19,mid)]
      panel(elbow,i%3?0x446157:0x995348,points)
      strip(elbow,ink,points,.0025,matte,true)
    }
    loft(elbow,dark,[[-.243,.045,.046],[-.217,.048,.05]])
    oval(hand,skin,0,-.041,.005,.041,.064,.048)
    oval(hand,skin,-side*.032,-.048,.047,.019,.039,.019,-side*.44)
    const finger=group(hand,0,-.075,.034)
    oval(finger,skin,0,-.034,0,.013,.046,.013)
    for(let i=0;i<3;i++)oval(hand,skin,-side*.005,-.102,.009-i*.019,.019,.045-.004*i,.014)
    arms.push({side,shoulder,elbow,hand,finger})
    const thigh=group(model,side*.102,.852,0),knee=group(thigh,0,-.4),foot=group(knee,0,-.4)
    loft(thigh,deep,[[-.41,.071,.077],[-.365,.082,.09],[-.24,.092,.099],[-.061,.103,.121],[.07,.097,.105]])
    oval(knee,deep,0,.007,0,.073,.081,.08)
    loft(knee,deep,[[-.165,.069,.071],[0,.072,.079]])
    loft(knee,dark,[[-.41,.062,.077],[-.34,.067,.071],[-.21,.076,.078],[-.115,.081,.085]])
    loft(knee,hide,[[-.173,.081,.087],[-.112,.086,.089]])
    loft(foot,dark,[[-.065,.084,.15,.052],[-.032,.083,.149,.052],[.001,.078,.137,.045],[.026,.069,.096,.012],[.055,.061,.067]])
    loft(foot,0x32241e,[[-.086,0,0,.052],[-.086,.077,.144,.052],[-.062,.084,.151,.052]])
    legs.push({side,thigh,knee,foot})
  }
  for(const [parent,byMaterial] of bins)for(const [mat,pieces] of byMaterial){
    const mesh=new T.Mesh(mergeGeometries(pieces),mat)
    mesh.castShadow=true
    mesh.receiveShadow=false
    parent.add(mesh)
    for(const geometry of pieces)geometry.dispose()
  }
  let time=0,phase=0,motion=0,wave=0,point=0,talk=0
  function animate(dt,speed=0,gesture='idle'){
    dt=clamp(dt,0,.1)
    time+=dt
    const ease=1-exp(-dt*10), blend=(a,b)=>a+(b-a)*ease
    motion=blend(motion,clamp(speed/.65,0,1))
    wave=blend(wave,gesture==='wave'?1:0)
    point=blend(point,gesture.startsWith('point')?1:0)
    const sideOfTable=gesture==='point-left'?-1:1
    talk=blend(talk,gesture==='talk'||gesture==='wave'?1:0)
    const length=clamp(.93+.19*speed,1,1.5)
    phase=(phase+dt*speed/length)%1
    const sway=sin(phase*tau),breathe=.004*sin(time*2.55)
    const hip=.854+motion*(-.028-.022*cos(phase*tau*2))
    body.position.y=hip+breathe
    body.rotation.y=.074*sway*motion+.23*point*sideOfTable
    body.rotation.z=.024*sway*motion+.012*sin(time*1.7)
    bag.rotation.x=motion*.086*sway
    head.rotation.y=-body.rotation.y+.072*sin(time*1.35)
    head.rotation.x=.019*sin(time*2.4)+.035*talk*sin(time*9.2)
    head.rotation.z=-.09*wave+.017*cos(time*1.53)
    smile.scale.y=1+talk*(.12+.12*sin(19*time))
    const lid=clamp(abs((time%3.93)-2.44)*12,.07,1)
    for(const eye of blink)eye.scale.y=lid
    for(const {side,thigh,knee,foot} of legs){
      const cycle=(phase+(side===1?.5:0))%1
      const swing=cycle<.5?0:sin((cycle-.5)*tau)
      const z=motion*length*.25*(cycle<.5?1-4*cycle:-cos((cycle-.5)*tau))
      const y=hip-.086-.116*swing*motion
      const half=Math.acos(clamp(hypot2(y,z)/.8,0,1))
      thigh.position.y=hip
      thigh.rotation.x=-Math.atan2(z,y)-half
      knee.rotation.x=2*half
      foot.rotation.x=-thigh.rotation.x-knee.rotation.x+.16*swing*motion
    }
    for(const {side,shoulder,elbow,hand,finger} of arms){
      const hi=side<0?wave:0,show=side===sideOfTable?point:0
      const natural=(1-hi)*(1-show)
      shoulder.rotation.order='ZXY'
      shoulder.rotation.z=side*(.16+.04*sin(1.9*time)+.93*hi+.41*show)
      shoulder.rotation.x=natural*(.088-.44*side*motion*cos(phase*tau))-.54*hi-1.08*show
      elbow.rotation.z=side*hi*(1.77+.29*sin(time*6.8))
      elbow.rotation.x=-.22-.14*motion-.11*show-.046*natural*sin(time*2.3)
      hand.rotation.z=hi*.29*sin(time*6.8)
      hand.rotation.y=side*(1.44*hi+.69*show)
      finger.rotation.x=(1-hi-show)*.35*side
      finger.scale.y=.94+.58*show
    }
  }
  function hypot2(y,z){return sqrt(y*y+z*z)}
  animate(0)
  return {model,animate}
}
