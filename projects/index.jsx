import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Station, Directory } from '../frontera/Station.jsx'
import { stationFor } from '../frontera/stations.js'

function current(){
  const name=location.hash.slice(1)
  return name!=='projects'&&stationFor(name)?name:null
}
export default function Projects(){
  const [project,setProject]=useState(current)
  useEffect(()=>{
    const change=()=>setProject(current())
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[])
  const open=name=>{location.hash=name}
  const close=()=>{
    history.replaceState(null,'',location.pathname+location.search)
    setProject(null)
  }
  return <>
    <header><a href="/">Matthew Bowler</a><a href="/experience/">Experience ↗</a></header>
    <section><h1>Projects</h1><Directory open={open}/></section>
    {project&&<Station key={project} project={project} close={close}/>}
  </>
}
createRoot(document.getElementById('projects')).render(<Projects/>)
