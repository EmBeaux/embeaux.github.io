import { useEffect, useRef } from 'react'
import { IconArrowRight, IconChevronDown, IconCircuitSwitchClosed, IconTerminal2, IconGitFork, IconBuildingCastle, IconBooks, IconBook, IconX } from '@tabler/icons-react'
import Bio from './Bio.jsx'
import Hermes from './Hermes.jsx'
import Factory from './Factory.jsx'
import Bastion from './Bastion.jsx'
import Game from './Game.jsx'
import './station.css'

import stations, {stationFor} from './stations.js'
const panels={
  projects:[IconBooks,Directory],
  bio:[IconBook,Bio],
  hermes:[IconCircuitSwitchClosed,Hermes],
  'software-factory':[IconTerminal2,Factory],
  'bastion-one':[IconGitFork,Bastion],
  frontera:[IconBuildingCastle,Game]
}
const shortcuts={
  bio:['Career','.bio-career'],
  hermes:['How it works','.hm-tech'],
  'software-factory':['Metrics','.station-notes'],
  'bastion-one':['Inspect DUT','.call-record'],
  frontera:['Engine notes','.station-notes']
}

export function Directory({open}){
  return <div className="station-index">{stations.map(({key,title,label})=>{
    const [Art]=panels[key]
    return <button key={key} onClick={()=>open(key)}><Art size={25} stroke={1.5}/><span><b>{title}</b><small>{label}</small></span><IconArrowRight/></button>
  })}</div>
}

export function Station({project,close,open}){
  const ref=useRef(null)
  const {title,key}=stationFor(project)
  const [Art,Content]=panels[key]
  function jump(){
    const section=ref.current.querySelector(shortcuts[key][1])
    if(section.tagName==='DETAILS')section.open=true
    section.tabIndex=-1
    section.focus({preventScroll:true})
    section.scrollIntoView({block:'start'})
  }
  useEffect(()=>{
    const dialog=ref.current
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog className="station" data-station={key} ref={ref} aria-labelledby="station-title"
    onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="station-top">
      <Art stroke={1.5} size={24}/>
      <h2 id="station-title">{title}</h2>
      {shortcuts[key]&&<button className="read-more" onClick={jump}>{shortcuts[key][0]} <IconChevronDown/></button>}
      <button className="station-close" onClick={close} aria-label={'Close '+title}><IconX/></button>
    </div>
    <div className="station-body" role="region" tabIndex={0} aria-label={title+' details'}>
      <Content initial={project} open={open}/>
    </div>
  </dialog>
}
