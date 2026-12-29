import { useEffect, useState } from 'react'
import { IconPlayerPause, IconPlayerPlay, IconRotateClockwise } from '@tabler/icons-react'

const request='Compare three fiber routes by cost and distance.'
const phases=[
  ['Request', 'I built Software Factory so consultants could describe the tool they needed and build it to our engineering standards. Here’s a sample run.', ['Reading request…'], 3600],
  ['Sprints','The planner turns the request into two epics. One sprint gets the data into the app. The next gives the consultant a way to rank routes.',
    ['Epic 1  /  Route data','  Sprint 1  ·  Load 3 routes','','Epic 2  /  Route comparison','  Sprint 2  ·  Rank by $ or mi'], 5400],
  ['Plan','The plan pairs each change with a test, right down to which route should rank first.',
    ['$ factory plan','01  Define miles and cost','02  Serve routes with FastAPI','03  Build a React comparison','04  Test both sort orders'],5100],
  ['Build','The agents build the API and interface. A browser test checks that changing the sort order changes the winning route.',
    ['$ factory build','✓ API returns 3 routes','✓ React app compiled','✓ Lowest cost     River','✓ Shortest route  Ridge','→ Preview ready'],4700],
  ['App','Would you take the shortest route or the cheapest? Change the sort order to see how a few extra miles change the answer.']
]
const routes=[['River',24,68],['Ridge',16,81],['Rail',19,74]]

function RouteApp(){
  const [field, setField]=useState(2)
  const maximum=Math.max(...routes.map(row=>row[field]))
  return <div className="sample-app">
    <div><b>Fiber routes</b><small>Sample data</small></div>
    <div>Rank by {['Cost','Distance'].map((label,i)=><button key={label} onClick={()=>setField(2-i)} aria-pressed={2-i===field}>{label}</button>)}</div>
    <ol aria-live="polite">{[...routes].sort((a,b)=>a[field]-b[field]).map(row=>
      <li key={row[0]} style={{'--length':100*row[field]/maximum+'%'}}><span>{row[0]}</span><span>{row[1]} mi</span><span>${row[2]},000</span></li>
    )}</ol>
  </div>
}

export default function Factory({initial}){
  const [step,setStep]=useState(initial==='factory-app'?4:initial==='factory-plan'?2:0)
  const [playing,play]=useState(()=>step===0&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [time,setTime]=useState(playing?0:Infinity)
  const [,explanation,lines,duration]=phases[step]
  const sample=step===4
  function select(n,run=false){
    setTime(run?0:Infinity)
    setStep(n)
    play(run&&n<4)
  }
  useEffect(()=>{
    if(!playing)return
    if(time>=duration){select(step+1,true);return}
    const timer=setTimeout(()=>setTime(t=>t+50),50)
    return ()=>clearTimeout(timer)
  },[playing,step,duration,time])
  const count=step===0?Math.floor(time/44):request.length
  return <article className="station-pad factory">
    <div className="terminal">
      <div className="terminal-top"><span>~/software-factory</span><small>Demo</small>
        <button aria-label={sample?'Replay the build':playing?'Pause demo':'Play demo'} onClick={()=>{
          if(sample)select(0,true)
          else if(!Number.isFinite(time))select(step,true)
          else play(!playing)
        }}>{sample?<IconRotateClockwise/>:playing?<IconPlayerPause/>:<IconPlayerPlay/>}</button>
      </div>
      {sample?<RouteApp/>:<div className="terminal-log">
        <div>$ factory new fiber-routes</div>
        <p>› {request.slice(0,count)}{count<request.length&&<i/>}</p>
        {lines.map((line,i)=>time>=(step===0?2240:320*i)&&<div key={line}>{line||' '}</div>)}
      </div>}
    </div>
    <div className="phase-row" role="group" aria-label="Demo steps">
      {phases.map(([label],n)=><button key={label} aria-pressed={n===step} onClick={()=>select(n)}>{label}</button>)}
    </div>
    <p className="station-lede">{explanation}</p>
    <section className="station-notes"><small className="eyebrow">Altman Solon · Delivery</small>
      <h3>What teams shipped</h3>
      <dl className="factory-numbers">
        <div><dt>5</dt><dd>Production apps in client use</dd></div>
        <div><dt>20+</dt><dd>Additional demos and prototypes</dd></div>
        <div><dt>3 weeks to 1 month</dt><dd>Build time per production app</dd></div>
      </dl>
      <p>Consultants built these apps with the platform. I was its sole engineer. I encoded about 40 engineering standards in Claude Code and created React, TypeScript and FastAPI templates so teams could start with the same structure.</p>
      <p>The timeframe covers a production build. The fiber routes above use sample data to demonstrate the workflow.</p>
    </section>
  </article>
}
