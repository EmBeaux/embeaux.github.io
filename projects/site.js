(() => {
 const root=document.getElementById('mb-explore')
 const $=s=>root.querySelector(s)
 const all=s=>Array.from(root.querySelectorAll(s))
 const shell=$('.ex-shell'),view=$('.ex-view'),walk=$('.ex-town'),c=view.getContext('2d')
 const stops=[
  [
   ['Agent orchestration','Hermes','I built a swarm to help make my game, Frontera. Follow a task from the first design decision to the streets it changes.','Follow a task'],
   ['01   /   Architecture','The brief','A baker needs flour. In this example, the architect writes a task with a test. A courier must deliver one sack without losing it or counting it twice.','Send to Hermes'],
   ['02   /   Coordination','Hermes','Hermes picks a ready task and gives a worker an isolated Git branch. Other workers can keep building the city in parallel.','See the worker'],
   ['03   /   Implementation','The worker','The worker builds the delivery behavior, runs the tests and writes a report. Hermes checks the result against the original brief.','Review the work'],
   ['04   /   Review','The handoff','An independent reviewer checks the change. I approve the merge and playtest the result. Take a look at the village running in a browser.','See Frontera']
  ],
  [['C++   /   WebAssembly','Frontera','I brought five villagers from my game into the browser. Turn the island, zoom in or walk through the gate.','']],
  [
   ['Altman Solon   /   Applied AI','Software Factory','I built a tool that turns a consultant’s request into a working app. As the sole engineer, I helped teams ship five production apps. Here’s a sample run.','See the sprints'],
   ['01   /   Epics and sprints','Split the work','The planner turns the request into two epics. The first sprint gets usable data into the app. The second lets the consultant compare routes.','Build a plan'],
   ['02   /   Implementation plan','Make a plan','I wrote about 40 engineering guides for the agents. Here the plan pairs each change with a test, right down to which route should rank first.','Build the app'],
   ['03   /   Build and review','Run the tests','The agents build the API and interface. A browser test checks that changing the sort order changes the winning route.','Open the app'],
   ['04   /   Interactive sample','Try the app','Would you take the shortest route or the cheapest? Switch between cost and distance to see how a few extra miles change the answer.','Replay the build']
  ],
  [
   ['Bastion One   /   Swarm','EpicAtlas','I used Bastion One’s AITS viewer to follow Hermes and its workers as they turned 3,977 Grafana commits into 186 epics.','See dependencies'],
   ['Bastion One   /   Dependencies','EpicAtlas','Follow the top branch. A worker returns an invalid response, retries the analysis and finishes 14 seconds later. The other workers keep going.','Back to Swarm']
  ]
 ]
 const PI=Math.PI,TAU=PI*2,cos=Math.cos,sin=Math.sin
 let scene=0,step=0,w=1,h=1,cx,cy,k,mobile,dpr,t=0,last=0,active=true
 let moving=!matchMedia('(prefers-reduced-motion: reduce)').matches,dirty=true,seed=7288
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const ink='#28261e',stock='#f5efdf',rust='#a44026',red='#c35938'
 const flock=Array.from({length:218},()=>[rnd(),(rnd()+rnd()+rnd()-1.5),rnd(),rnd(),rnd()])
 const nav=all('nav button'),tags=$('.ex-tags')
 const paint=(color,x,y,r)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
 const paper=document.createElement('canvas')
 paper.width=paper.height=276
 const fibre=paper.getContext('2d')
 for(let i=0;i<20280;i++){
  fibre.fillStyle=i%3?'#544c3511':'#fffced49'
  fibre.fillRect(rnd()*276,rnd()*276,.4+rnd(),.4+rnd())
 }
 for(let i=0;i<162;i++){
  fibre.fillStyle=i%3?'#544c3515':'#fffced66'
  fibre.fillRect(rnd()*276,rnd()*276,1.2+rnd()*4,.6)
 }
 const grain=c.createPattern(paper,'repeat')
 const print=document.createElement('canvas')
 print.width=print.height=580
 const disk=print.getContext('2d')
 disk.fillStyle=red;disk.beginPath()
 for(let i=0;i<2200;i++){
  const r=282+rnd()*2.2,angle=TAU*i/2200
  disk.lineTo(290+r*cos(angle),290+r*sin(angle))
 }
 disk.fill();disk.clip()
 for(let i=0;i<56000;i++){
  disk.fillStyle=i%4?'#fcedc719':'#792e1e26'
  disk.fillRect(rnd()*580,rnd()*580,1+rnd()*2,rnd()*3)
 }
 for(let i=0;i<1900;i++){
  disk.fillStyle=i%3?'#fff5dc45':'#fff5dcad'
  disk.fillRect(rnd()*580,rnd()*580,.9+rnd()**5*7,.6+rnd()*1.8)
 }
 for(let i=0;i<55;i++){
  disk.fillStyle='#fff0ce30';disk.fillRect(rnd()*500,rnd()*580,10+rnd()*155,.7)
 }
 const sun=(x,y,r)=>c.drawImage(print,x-r,y-r,r*2,r*2)
 function background(){
  c.clearRect(0,0,w,h)
  c.lineCap='round';c.lineJoin='round'
 }
 function line(a,b,color,width=1){
  c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 const swarmNodes=[[-.72,-.82],[.69,-.79],[.78,.64],[-.56,.79]]
 const swiftPins=[[-.56,-.42],[.29,-.26],[.57,.19],[-.29,.47]]
 function point(pair){return [cx+pair[0]*k,cy+pair[1]*k]}
 function leader(pin,label,active){
  const a=point(pin),b=point(label)
  const col=active?rust:ink
  c.save();c.globalAlpha=.88
  const sign=b[1]>a[1]?1:-1
  const mid=[b[0],b[1]-sign*17]
  line(a,mid,col,active?1.4:.65)
  line(mid,b,col,active?1.4:.65)
  paint(stock,...a,4.6);paint(col,...a,2.55)
  if(active){c.beginPath();c.arc(...a,6+sin(t*2.3)*1.2,0,TAU);c.strokeStyle=rust;c.lineWidth=1.3;c.stroke()}
  c.restore()
 }
 const wing=new Path2D('M-7 0 Q-3 -2 1 -2 Q-5 -14 -16 -22 Q-2 -18 5 -5 L6 -2 Q10 -3 11 -1 L14 0 L10 1 L6 2 Q-1 15 -16 22 Q-5 13 1 2 L-7 1 L-15 4 L-11 0 L-15 -4 Z')
 function swift(x,y,rot,size,span,opacity=1,col=ink){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(size/44,size/44*span);c.fillStyle=col;c.globalAlpha=opacity;c.fill(wing)
  if(size>25){
   c.strokeStyle=stock;c.lineWidth=.47;c.globalAlpha=.68
   for(const s of [-1,1])for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(2+j*.65,s*(3+j*.37));c.quadraticCurveTo(-3,s*(13+j*.4),-12,s*(19-j*.03));c.stroke()
   }
  }
  c.restore()
 }
 function swarm(){
  sun(...point([.125,-.075]),.612*k)
  c.save()
  for(let i=0;i<22;i++){
   const v=i/22
   c.strokeStyle=i%3?'#5d543631':'#5d543653';c.lineWidth=.48
   c.beginPath();c.moveTo(...point([-1.04+v*.36,.39+v*.12]))
   c.bezierCurveTo(...point([-.68,.95+v*.13]),...point([.61,.05+v*.53]),...point([1.03-v*.15,.24+v*.12]));c.stroke()
  }
  c.restore()
  for(const [u,offset,q,q2,r] of flock){
   const b=((u+.0135*t)%1)
   const angle=PI*(-1.042+1.85*b)
   const radius=.97-.46*b+.19*offset+.06*sin(t*.56+r*TAU)
   const x=.02+radius*cos(angle)*1.12+.13*b
   const y=-.02+.76*radius*sin(angle)-.23*x+.065*sin(q2*45+t)
   const z=(.5-.5*cos(TAU*b))
   swift(...point([x,y]),angle+PI/2-.28+.49*(q-.5),k*(.018+q2*q2*.064+b*.022),.88+.18*cos(t*3+r*50),Math.min(1,.3+z*1.98))
  }
  for(const [x,y,roll,size,phase] of [
   [-.95,.24,.25,.20,1],[-.58,.08,-.45,.31,2],[-.26,.29,-.35,.18,1.3],
   [.092,.038,-.69,.402,0],[.28,-.495,.42,.19,4],[.69,-.35,.72,.28,1.9],[.92,-.01,.47,.135,2],
   [-.66,.49,-.29,.11,4],[.42,.53,-.61,.14,3],[.73,.28,-.063,.085,1]
  ])swift(...point([x+.024*sin(t*.76+phase),y+.021*sin(t*.97+phase)]),roll+.07*sin(t+phase),size*k,.89+.095*sin(phase+t*2.1))
  for(let i=0;i<4;i++)leader(swiftPins[i],swarmNodes[i],i+1===step)
 }
 const request='Compare three fiber routes by cost and distance.'
 const output=[
  ['Reading request…'],
  ['Epic 1  /  Route data','  Sprint 1  ·  Load 3 routes','','Epic 2  /  Route comparison','  Sprint 2  ·  Rank by $ or mi'],
  ['$ factory plan','01  Define miles and cost','02  Serve routes with FastAPI','03  Build a React comparison','04  Test both sort orders'],
  ['$ factory build','✓ API returns 3 routes','✓ React app compiled','✓ Lowest cost     River','✓ Shortest route  Ridge','→ Preview ready']
 ]
 const routes=[['River',24,68],['Ridge',16,81],['Rail',19,74]]
 const phases=all('.ex-phases button'),sorters=all('.ex-sort button')
 let elapsed=0,sort=0
 function sortRoutes(index){
  sort=index
  const field=2-sort,maximum=Math.max(...routes.map(row=>row[field]))
  sorters.forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)))
  const list=$('.ex-app ol')
  list.replaceChildren()
  for(const row of [...routes].sort((a,b)=>a[field]-b[field])){
   const li=document.createElement('li')
   li.style.setProperty('--length',row[field]*100/maximum+'%')
   for(const value of [row[0],row[1]+' mi','$'+row[2]+',000']){
    const span=document.createElement('span')
    span.textContent=value
    li.append(span)
   }
   list.append(li)
  }
 }
 sorters.forEach((b,i)=>b.addEventListener('click',()=>{sortRoutes(i)}))
 phases.forEach((b,i)=>b.addEventListener('click',()=>go(2,i)))
 function showBuild(){
  elapsed=0
  phases.forEach((b,i)=>b.setAttribute('aria-pressed',String(step===i)))
  $('.ex-log').hidden=step===4
  $('.ex-app').hidden=step!==4
  if(step===4){sortRoutes(sort);return}
  const lines=output[step],out=$('.ex-output')
  out.replaceChildren()
  for(const line of lines){
   const node=document.createElement(line.startsWith('$')||line.startsWith('Epic')?'strong':'div')
   node.style.display='block'
   node.textContent=line||' '
   out.append(node)
  }
  renderBuild(0)
 }
 function renderBuild(dt){
  if(step===4)return
  elapsed+=dt
  const count=step===0&&moving?Math.floor(elapsed*23):request.length
  const text=request.slice(0,count),typed=$('.ex-typed')
  if(typed.textContent!==text)typed.textContent=text
  $('.ex-request i').hidden=count>=request.length
  const lines=$('.ex-output').children
  for(let i=0;i<lines.length;i++)lines[i].hidden=moving&&elapsed<(step===0?2.24:i*.32)
  if(moving&&elapsed>[3.6,5.4,5.1,4.7][step])go(2,step+1)
 }
 let tagLayout=[]

 function resize(){
  w=$('.ex-stage').clientWidth;h=$('.ex-stage').clientHeight;mobile=w<=660
  dpr=Math.min(1.7,window.devicePixelRatio||1)
  if(!w||!h)return
  {
   const canvas=view,ratio=dpr
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  }
  c.setTransform(dpr,0,0,dpr,0,0)
  cx=mobile?w*.5:w*.712
  cy=mobile?(h<650?207:220):h*.564
  k=mobile?Math.min(w*.406,h*.213):Math.min(w*.243,h*.388)
  layoutTags();dirty=true
 }
 const makeTag=(text,onClick,selected)=>{
  const b=document.createElement('button'),s=document.createElement('span')
  b.type='button';s.textContent=text;b.append(s);b.setAttribute('aria-pressed',String(selected))
  b.addEventListener('click',onClick);tags.append(b);return b
 }
 function layoutTags(){
  tagLayout.forEach(({el,location,offset})=>{
   const [x,y]=point(location())
   const left=Math.max(el.offsetWidth*.5+5,Math.min(w-el.offsetWidth*.5-5,x))
   el.style.left=left+'px';el.style.top=(y+offset())+'px'
  })
 }
 function refreshTags(){
  tags.replaceChildren();tagLayout=[]
  const add=(name,action,f,off,pressed)=>tagLayout.push({el:makeTag(name,action,pressed),location:f,offset:off})
  if(scene===0){
   ['Architect','Hermes','Worker','Review'].forEach((s,i)=>add(s,()=>go(0,i+1),()=>swarmNodes[i],()=>0,step===i+1))
  }
  layoutTags()
 }
 const viewers=all('.ex-views button[aria-pressed]'),photos=all('.ex-photo img')
 const zoomButton=$('.ex-expand')
 function enlarge(value){
  shell.classList.toggle('expanded',value)
  zoomButton.textContent=value?'Close ×':'Expand ↗'
  zoomButton.setAttribute('aria-expanded',String(value))
  $('.ex-photo').setAttribute('aria-label',value?'Close large screenshot':'Enlarge screenshot')
  $('.ex-viewport').scrollTo(0,0)
 }
 function showViewer(){
  $('.ex-viewer').hidden=scene!==3
  $('.ex-catalogue').hidden=scene!==3
  $('.ex-motion').hidden=scene===3||scene===1
  if(scene!==3){enlarge(false);return}
  viewers.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===step)))
  photos.forEach((el,i)=>el.hidden=i!==step)
  $('.ex-caption').textContent=shell.classList.contains('expanded')?'Bastion One · Scroll to inspect the screenshot':'Bastion One · Grafana 2020'
  $('.ex-viewport').scrollTo(0,0)
 }
 function toggleViewer(){
  enlarge(!shell.classList.contains('expanded'))
  showViewer()
 }
 viewers.forEach((el,i)=>el.addEventListener('click',()=>go(3,i)))
 zoomButton.addEventListener('click',toggleViewer)
 $('.ex-photo').addEventListener('click',toggleViewer)
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&shell.classList.contains('expanded')){e.preventDefault();toggleViewer();zoomButton.focus()}})
 window.addEventListener('message',event=>{
  if(scene!==1||event.origin!==location.origin||event.source!==walk.contentWindow||event.data?.type!=='frontera-view')return
  const model=event.data.model
  $('.ex-text p').textContent=model?stops[1][0][2]:matchMedia('(pointer:coarse)').matches?
   'Hold the arrows to walk. Left and right move sideways. Drag to look around.':
   'Walk with WASD and drag to look around. Follow the villagers through the square or press V to return to the island.'
  $('.ex-open').href=model?'/frontera/':'/frontera/?view=walk'
  $('.ex-open').textContent=model?'Full island view ↗':'Full street view ↗'
 })
 const slugs=['hermes','frontera','software-factory','epicatlas']
 const chapters={'hermes-worker':[0,3],'hermes-review':[0,4],'factory-plan':[2,2],'factory-app':[2,4],dependencies:[3,1]}
 if(window.parent!==window){
  window.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!e.defaultPrevented)window.parent.postMessage('close-project',location.origin)
  })
  $('.ex-mark').target='_top'
  $('.ex-open').target='_top'
 }
 function openProject(){
  const name=location.hash.slice(1)
  // Keep existing links to the React portfolio working on load and on hash changes.
  if(['/','/about-me','about-me','/about-me/','about-me/'].includes(name)){
   location.replace('/experience/'+location.hash)
   return
  }
  if(Object.hasOwn(chapters,name))go(...chapters[name])
  else go(Math.max(0,slugs.indexOf(name)))
 }
 window.addEventListener('hashchange',openProject)
 function go(id,n=0){
  const old=scene
  scene=id;step=n
  const [topic,title,description,action]=stops[scene][step]
  shell.dataset.scene=String(scene)
  $('.ex-category').textContent=topic
  $('.ex-text h1').textContent=title
  $('.ex-text h1').toggleAttribute('data-small',title.length>10)
  $('.ex-text p').textContent=description
  $('.ex-next span').textContent=action
  $('.ex-actions').hidden=id===1
  $('.ex-open').hidden=id!==1
  $('.ex-cli').hidden=id!==2
  if(id===2)showBuild()
  $('.ex-back').hidden=n===0||scene===3
  nav.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Math.min(3,scene))))
  showViewer()
  view.hidden=id!==0;walk.hidden=id!==1

  // Load the actual village only on request. Leaving releases the WebGL context.
  if(id===1&&old!==1)walk.src='/frontera/?embed=1'
  if(id!==1&&old===1)walk.removeAttribute('src')
  refreshTags();dirty=true
  const hash='#'+(id===3&&n===1?'dependencies':slugs[id])
  if(hash!==location.hash&&(location.hash||id!==0))history.replaceState(null,'',hash)
 }
 nav.forEach((b,i)=>b.addEventListener('click',()=>go(i)))
 $('.ex-next').addEventListener('click',()=>{
  if(scene===0&&step===4)go(1)
  else go(scene,(step+1)%stops[scene].length)
 })
 $('.ex-back').addEventListener('click',()=>go(scene,Math.max(0,step-1)))
 function motionUI(){
  $('.ex-motion').setAttribute('aria-label',moving?'Pause animation':'Play animation')
  $('.ex-motion path').setAttribute('d',moving?'M4 3H8V17H4ZM12 3H16V17H12Z':'M4 3L17 10 4 17Z')
  if(!moving)layoutTags()
  dirty=true
 }
 $('.ex-motion').addEventListener('click',()=>{moving=!moving;motionUI()})
 function frame(now){
  requestAnimationFrame(frame)
  if(!active||!w||!h)return
  if(!dirty&&last&&now-last<30)return
  const dt=last?Math.max(0,Math.min(.05,(now-last)*.001)):0
  last=now
  if(scene===3||scene===1)return
  if(!moving&&!dirty)return
  if(scene===2){renderBuild(dt);dirty=false;return}
  if(moving)t+=dt

  {
   c.save()
   background();swarm()
   c.globalAlpha=.49;c.fillStyle=grain;c.fillRect(0,0,w,h)
   c.restore()
  }
  dirty=false
 }
 resize();openProject();motionUI()
 new ResizeObserver(resize).observe($('.ex-stage'))
 new IntersectionObserver(entries=>{active=entries[0].isIntersecting;dirty=true}).observe(root)
 requestAnimationFrame(frame)
})()
