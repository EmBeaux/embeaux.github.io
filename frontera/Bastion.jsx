import { useLayoutEffect, useRef, useState } from 'react'
import { IconMinus, IconPlus, IconFocus2 } from '@tabler/icons-react'

// Pixel coordinates in the original viewer captures. Frame the dispatch or the
// selected worker on load and resize without flattening the rest of the graph.
const captures = [
  {label:'Dependencies', path:'/bastion/dispatch.png', width:2125,height:1183, x:649,y:630, subject:'Start analysis branches into parallel packets of work.'},
  {label:'Worker call',path:'/bastion/dependencies.png', width:2366,height:1324, x:1240,y:686, subject:'The highlighted worker reads Git and pull request evidence and sends it to the model.'},
  {label:'Swarm',path:'/epicatlas/swarm.png',subject:'Hermes and the worker agents grouped by role.'}
]

function Trace(){
  const port=useRef(null)
  const drag=useRef()
  const [view,setView]=useState(0)
  const [zoom,setZoom]=useState(1)
  const capture=captures[view]
  const refocus=()=>{
    const el=port.current
    const image=el.querySelector('img')
    if(!image.naturalWidth)return
    const {clientWidth:w,clientHeight:h}=el
    const fit=Math.min(w/image.naturalWidth,h/image.naturalHeight)
    const base=view===2?fit:Math.max(fit,Math.min(1.22,Math.max(1.07,w/730+.13)))
    const scale=zoom===0?fit:Math.max(fit,base*zoom)
    image.width=Math.round(image.naturalWidth*scale)
    const x=view===2?image.width/2:(view===0&&w<545?613:capture.x)*scale
    const y=view===2?image.height/2:capture.y*scale
    el.scrollLeft=x-w/2
    el.scrollTop=y-h/2
  }
  useLayoutEffect(()=>{
    const observer=new ResizeObserver(refocus)
    observer.observe(port.current)
    refocus()
    return ()=>observer.disconnect()
  })
  const change=n=>{setView(n);setZoom(1)}
  return <>
    <div className="trace-view" ref={port} tabIndex="0" role="region" aria-label="Bastion One viewer screenshot. Drag or use arrow keys to pan."
      onPointerDown={e=>{
        if(e.pointerType==='touch'||e.button!==0)return
        const el=port.current
        el.setPointerCapture(e.pointerId)
        drag.current={x:e.clientX+el.scrollLeft,y:e.clientY+el.scrollTop}
      }}
      onPointerMove={e=>{
        if(drag.current){
          port.current.scrollLeft=drag.current.x-e.clientX
          port.current.scrollTop=drag.current.y-e.clientY
        }
      }}
      onLostPointerCapture={()=>{drag.current=null}}>
      <img key={view} alt={capture.subject} onLoad={refocus} src={capture.path} draggable="false"/>
    </div>
    <div className="trace-bar">
      <div className="trace-views" role="group" aria-label="Viewer captures">
        {captures.map(({label},i)=><button key={label} aria-pressed={view===i} onClick={()=>change(i)}>{label}</button>)}
      </div>
      <div className="trace-tools">
        <button aria-label="Zoom out" onClick={()=>setZoom(v=>v<.68?0:v/1.4)}><IconMinus/></button>
        <button aria-label="Zoom in" onClick={()=>setZoom(v=>Math.min(3,(v||.55)*1.4))}><IconPlus/></button>
        <button aria-label="Center selected step" onClick={()=>{setZoom(1);refocus()}}><IconFocus2/></button>
        <button onClick={()=>setZoom(0)}>Fit</button>
      </div>
    </div>
    <p className="trace-caption">Viewer capture · Drag to pan</p>
    <p className="station-lede" aria-live="polite">{[
      'One instruction split the work into 100 packets. Follow the purple lines up and down to see which workers could start together.',
      'The selected worker used 21,660 tokens. The arrows show what it read and which step used its result. Inspect the call below.',
      'Switching to the swarm view groups the same run by role. Hermes coordinated the work. The workers analyzed the history.'
    ][view]}</p>
  </>
}

const panels=[
  ['Input','tool_call','This integration recorded the type of input. The original prompt is absent from this record.'],
  ['Output','21,660 tokens','The output records one deepseek-flash call through hermes.run_conversation. It includes the model, token count and a fingerprint of the response.'],
  ['Record details','Call and configuration IDs','Each content identifier refers to a specific stored object. These two IDs let a reviewer distinguish the call from the configuration it ran with.']
]

function Call(){
  const [panel,setPanel]=useState(1)
  const [label,title,text]=panels[panel]
  return <section className="station-notes call-record">
    <small className="eyebrow">Worker · 14 seconds into the run</small>
    <h3>Inside a single call</h3>
    <p>AITS stores a reported call as a <b>Data Unique Tag (DUT)</b>. It links the recorded input and output to the agent, its configuration and earlier records it used.</p>
    <div className="call-picker" role="group" aria-label="Data Unique Tag fields">
      {panels.map(([name],i)=><button key={name} aria-pressed={panel===i} onClick={()=>setPanel(i)}>{name}</button>)}
    </div>
    <div className="call-details">
      <div aria-live="polite"><h4>{title}</h4><p>{text}</p></div>
      <img src={'/bastion/dut-'+['input','output','detail'][panel]+'.png'} alt={'Bastion One inspector for the analysis call, '+label} loading="lazy" width="510" height="1088"/>
    </div>
  </section>
}

export default function Bastion(){
  return <article className="station-pad bastion">
    <Trace/>
    <section className="station-notes">
      <small className="eyebrow">Bastion One · AITS</small>
      <h3>How the trace works</h3>
      <p>Bastion One’s open-source AITS system helps teams trace and control AI agent activity. Its viewer turns linked records into a directed graph. An arrow means one step used an earlier result. Two calls can happen seconds apart without depending on each other.</p>
      <p>An integration reports the agent’s configuration, inputs and results to a FastAPI service backed by PostgreSQL. AITS gives each record an ID based on its contents. The integration can then point to that exact record when reporting the next step.</p>
      <p>In this run the viewer shows 791 steps and 790 attached records. Those include coordination events as well as model calls. The example comes from EpicAtlas analyzing Grafana’s Git history.</p>
    </section>
    <Call/>
    <section className="station-notes">
      <h3>What can a reviewer verify?</h3>
      <p>AITS checks each stored record against its fingerprint, follows its links and checks the order in which it received the inputs. A passing check establishes consistency of the recorded evidence. The reviewer still has to decide whether the agent’s answer was correct.</p>
      <h4>My role</h4>
      <p>I advised Bastion One on policy controls and testing. I also built and published an n8n community node that records workflow and agent executions in AITS.</p>
    </section>
  </article>
}
