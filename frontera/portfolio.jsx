import { useEffect, useRef, useState } from 'react'
import { IconMap, IconBooks, IconX, IconArrowRight, IconWalk, IconHandMove, IconRotate, IconPlus, IconMinus, IconCompass } from '@tabler/icons-react'

const names = {hermes:'Hermes',frontera:'Frontera','software-factory':'Software Factory',epicatlas:'EpicAtlas'}
const links = [...Object.keys(names),'dependencies','hermes-worker','hermes-review','factory-plan','factory-app']
function currentProject() {
  const name = location.hash.slice(1)
  if (['/','/about-me','about-me','/about-me/','about-me/'].includes(name)) location.replace('/experience/'+location.hash)
  return links.includes(name) ? name : null
}

function Projects({project, close}) {
  const box = useRef(null)
  const frame = useRef(null)
  useEffect(()=>{
    const dialog = box.current
    dialog.showModal()
    const onMessage = e=>{
      if(e.origin===location.origin && e.source===frame.current?.contentWindow && e.data==='close-project')dialog.close()
    }
    window.addEventListener('message',onMessage)
    return ()=>window.removeEventListener('message',onMessage)
  },[])
  return <dialog ref={box} onClose={close} aria-label="Project gallery"
    onClick={e=>{if(e.target===box.current)box.current.close()}}>
    <div className="gallery">
      <div className="gallery-top"><span><IconBooks size={19}/> Matthew Bowler &nbsp; / &nbsp; Projects</span>
        <button onClick={()=>box.current.close()} aria-label="Close projects">Back to village <IconX size={19}/></button>
      </div>
      <iframe title="Interactive portfolio" src={'/projects/#'+project} ref={frame}/>
    </div>
  </dialog>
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
  const chapter=['Hermes','Software Factory','EpicAtlas','Frontera'][index]
  const story=[
    'I built Hermes to coordinate the agents working on this village. Those birds above the table represent the swarm.',
    'This is Software Factory. I built it so a consultant could describe a tool in plain English and get a working app.',
    'I used Bastion One’s viewer to trace how EpicAtlas sorted thousands of Grafana commits. Take a look at the swarm and its dependencies.',
    'This last model is where we’re standing. Frontera runs part of my C++ game in your browser using WebAssembly.'
  ]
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
    <div className="hud" hidden={waiting||quiet}>
      <header>
        <a className="signature" href="/experience/" aria-label="Matthew Bowler’s experience"><b>Matthew Bowler</b><span>8 years building software</span></a>
        <nav aria-label="Site">
          <a href="/experience/">Experience ↗</a>
          <button onClick={()=>open('hermes')}><IconBooks/>Projects</button>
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
        <div className="location">{free?'Free walk':walking?'Following Matt':stop?'Stop '+(index+1)+' of 4':'Frontera'}</div>
        <section id="story" className={free||walking?'compact':''} aria-label="Village guide">
          {!free&&!walking&&!waiting && <div className="conversation">
            <div className="speaker"><span>{stop?<><em>{index+1} / 4 &nbsp; · &nbsp; </em>{chapter}</>:'Matt Bowler'}</span></div>
            <p aria-live="polite">{stop?story[index]:phase==='approach'?'Welcome to Frontera!':'I’m Matt. I built this village to show you my work. Follow me to the first table.'}</p>
          </div>}
          {walking && <p className="route" aria-live="polite">On the way to {chapter}</p>}
          {free && !near && <p className="route">Find a glowing table to explore a project.</p>}
          <div className="choices">
            {(stop || free&&near) && <button id="interact" className="paper" onClick={()=>act('interact')}><kbd>E</kbd> Interact{free?' · '+names[near]:''}</button>}
            {!free&&!walking&&!stop && <button className="paper" onClick={()=>act('next')}>Follow Matt <IconArrowRight/></button>}
            {stop&&<button className="step" onClick={()=>act('next')}>{index===3?'Finish tour':'Next stop'} <IconArrowRight/></button>}
            {walking && <button className="step" onClick={()=>act('skip')}>Skip walk <IconArrowRight/></button>}
            <button className="minor" onClick={()=>act(free?'resume':'free')}>{free?(index===4?'Restart tour':'Resume tour'):'Free walk'}</button>
          </div>
        </section>
        {free && <div className="hints">WASD to move &nbsp; · &nbsp; Drag to look</div>}
      </>}
    </div>
    <div id="pad" hidden={!free||model||quiet} aria-label="Walk">
      {['W','A','S','D'].map((key,i)=><button key={key} aria-label={['Forward','Step left','Back','Step right'][i]} data-code={'Key'+key}>{['↑','←','↓','→'][i]}</button>)}
    </div>
    {quiet && <button id="reveal" onClick={()=>act('quiet')}>Show controls</button>}
    {project&&<Projects key={project} project={project} close={close}/>}
  </main>
}
