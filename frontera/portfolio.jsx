import { useEffect, useRef, useState } from 'react'
import { IconMap, IconBooks, IconArrowRight, IconWalk, IconHandMove, IconRotate, IconPlus, IconMinus, IconCompass } from '@tabler/icons-react'
import { Station } from './Station.jsx'
import stations, { stationName, stationFor } from './stations.js'

const story={
  bio:'I started modding games at 12. Now you’re walking through one I built. Come meet my family and see how I got here.',
  hermes:'I built a swarm to help make Frontera. Follow a request through Hermes and see why I sent the forge back for another pass.',
  'software-factory':'This is Software Factory. I built it so a consultant could describe a tool in plain English and get a working app.',
  'bastion-one':'When a worker gets stuck, how do you know what else is waiting on it? I’ll show you the trace in Bastion One.',
  frontera:'This island runs a small part of my C++ game in your browser. Come see the full game in motion.'
}

function currentProject() {
  const name = location.hash.slice(1)
  if (['/','/about-me','about-me','/about-me/','about-me/'].includes(name)) location.replace('/experience/'+location.hash)
  return stationFor(name) ? name : null
}

export default function Portfolio(){
  const [state, setState]=useState({phase:'loading',index:0})
  const [project,setProject]=useState(currentProject)
  const [failed,setFailed]=useState(false)
  const controls=useRef(null)
  const paused=useRef(Boolean(project))
  function open(slug){
    paused.current=true
    controls.current?.act('pause')
    setProject(slug)
    history.replaceState(null,'','#'+slug)
  }
  function close(){
    setProject(null)
    paused.current=false
    history.replaceState(null,'',location.pathname+location.search)
  }
  useEffect(()=>{
    const followLink=()=>{
      const slug=currentProject()
      if(slug)open(slug)
      else {setProject(null);paused.current=false}
    }
    window.addEventListener('hashchange',followLink)
    Promise.all([import('./walk.js'),import('./tour.js')]).then(([walk,tour])=>
      walk.start({create:tour.createVisit, publish:setState, open, paused:()=>paused.current})
    ).then(handler=>{controls.current=handler}).catch(err=>{
      console.error(err)
      setFailed(true)
    })
    return ()=>window.removeEventListener('hashchange',followLink)
  },[])
  const act=name=>controls.current?.act(name)
  const {phase,index,near,model,panning,quiet}=state
  const waiting=phase==='loading'
  const free=phase==='free'
  const stop=phase==='stop'
  const walking=phase==='walking'
  const chapter=stations[index]
  return <main id="walk" className={model?'overhead':''}>
    <canvas id="island" aria-hidden="true"/>
    <div id="interaction" tabIndex="0" role="group" aria-label="Explore the village"/>
    {waiting && <div id="cover" role="status">
      <IconCompass size={40} stroke={1.2}/>
      <h1>Frontera</h1>
      <p id="progress">{failed?'This village needs WebGL 2 and WebAssembly. You can still explore my work.':'Opening the village gates…'}</p>
      <a href="/projects/">Browse projects</a>
      {failed && <button onClick={()=>location.reload()}>Retry</button>}
    </div>}
    <div className="hud" hidden={waiting||quiet||!!project}>
      <header>
        <a className="signature" href="/experience/" aria-label="Matthew Bowler’s experience"><b>Matthew Bowler</b><span>8 years building software</span></a>
        <nav aria-label="Site">
          <a href="/experience/">Experience ↗</a>
          <button onClick={()=>open('projects')}><IconBooks/>Projects</button>
          <button id="view" className="paper" onClick={()=>act('view')}>{model?<IconWalk/>:<IconMap/>}{model?'Street view':'Island view'}</button>
        </nav>
      </header>
      {model?<div className="overlook">
        <div className="map-title"><small>FRONTERA</small><p>{panning?'Drag to pan':'Drag to rotate'} · Pinch or scroll to zoom</p></div>
        <div className="map-tools">
          <button id="pan" aria-pressed={panning} onClick={()=>act('pan')}><IconHandMove/>Pan</button>
          <button aria-label="Zoom out" onClick={()=>act('out')}><IconMinus/></button>
          <button aria-label="Zoom in" onClick={()=>act('in')}><IconPlus/></button>
          <button id="reset" aria-label="Reset island" onClick={()=>act('reset')}><IconRotate/></button>
        </div>
      </div>:<>
        <div className="location">{free?'Free walk':walking?'Following Matt':stop?'Stop '+(index+1)+' of '+stations.length:'Frontera'}</div>
        <section id="story" className={free||walking?'compact':''} aria-label="Village guide">
          {!free&&!walking&&!waiting && <div className="conversation">
            <div className="speaker"><span>{stop?<><em>{index+1} / {stations.length} &nbsp; · &nbsp; </em>{chapter.title}</>:'Matt Bowler'}</span></div>
            <p aria-live="polite">{stop?story[chapter.key]:phase==='approach'?'Welcome to Frontera!':'I’m Matt. Before I show you what I’ve built, let me introduce myself. Follow me to the book.'}</p>
          </div>}
          {walking && <p className="route" aria-live="polite">{chapter.key==='bio'?'Follow Matt to the book':'On the way to '+chapter.title}</p>}
          {free && !near && <p className="route">Find a glowing table to explore a story.</p>}
          <div className="choices">
            {(stop || free&&near) && <button id="interact" className="paper" onClick={()=>act('interact')}><kbd>E</kbd>
              {near==='bio'?'Open the book':free?'Interact · '+stationName(near):'Interact'}
            </button>}
            {!free&&!walking&&!stop && <button className="paper" onClick={()=>act('next')}>Follow Matt <IconArrowRight/></button>}
            {stop&&<button className="step" onClick={()=>act('next')}>{index===stations.length-1?'Finish tour':'Next stop'} <IconArrowRight/></button>}
            {walking && <button className="step" onClick={()=>act('skip')}>Skip walk <IconArrowRight/></button>}
            <button className="minor" onClick={()=>act(free?'resume':'free')}>{free?(index===stations.length?'Restart tour':'Resume tour'):'Free walk'}</button>
          </div>
        </section>
        {free && <div className="hints">WASD to move &nbsp; · &nbsp; Drag to look</div>}
      </>}
    </div>
    <div id="pad" hidden={!free||model||quiet||!!project} aria-label="Walk">
      {['W','A','S','D'].map((key,i)=><button key={key} aria-label={['Forward','Step left','Back','Step right'][i]} data-code={'Key'+key}>{['↑','←','↓','→'][i]}</button>)}
    </div>
    {quiet && <button id="reveal" onClick={()=>act('quiet')}>Show controls</button>}
    {project&&<Station key={project} project={project} open={open} close={close}/>}
  </main>
}
