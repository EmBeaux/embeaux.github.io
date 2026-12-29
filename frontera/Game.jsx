import { useRef, useState } from 'react'
import { IconPlayerPlayFilled, IconPhoto } from '@tabler/icons-react'

const media=[
  ['village','Village life','Watch the settlement grow in time-lapse, then follow villagers working at the forge, in the fields and at the bakery.','0:16'],
  ['crossing','The crossing','Two groups meet on a bridge between islands. The fight moves onto the grass, where a champion guards the crossing.','0:15'],
  ['sky-bridge','Stone bridge','A stone bridge connects forest and snow above the clouds.'],
  ['linked-islands','Island chains','Chains link the floating islands after a conquest.']
]

function Clip({id,title}){
  const player=useRef(null)
  const [started,setStarted]=useState(false)
  return <>
    <video controls={started} playsInline muted preload="none" ref={player}
      poster={'/game/'+id+'.jpg'} src={'/game/'+id+'.mp4'} aria-label={title}
      onPlay={()=>setStarted(true)} onEnded={()=>setStarted(false)}/>
    {!started&&<button className="play-clip" aria-label={'Play '+title} onClick={()=>{
      const video=player.current
      video.play().then(()=>video.focus({preventScroll:true})).catch(()=>{video.controls=true;setStarted(true)})
    }}><IconPlayerPlayFilled/></button>}
  </>
}

export default function Game(){
  const [index,select]=useState(0)
  const [id,title,caption,duration]=media[index]
  return <article className="station-pad game">
    <div className="game-screen">
      {duration?<Clip id={id} title={title} key={id}/>:
        <img src={'/game/'+id+'.jpg'} alt={caption}/>}
    </div>
    <div className="game-strip" role="group" aria-label="Frontera gameplay">
      {media.map(([file,name,,time],i)=><button onClick={()=>select(i)} key={file} aria-pressed={index===i}>
        <img src={'/game/'+file+'.jpg'} loading="lazy" alt=""/>
        <span>{time?<IconPlayerPlayFilled/>:<IconPhoto/>}{time||'Still'}</span>
        <b>{name}</b>
      </button>)}
    </div>
    <p aria-live="polite" className="station-lede">{caption}</p>
    <p className="credit">PC development build · Staged gameplay from <i>The Crossing</i> · Silent clips</p>
    <section className="station-notes">
      <small className="eyebrow">Engineering the PC game</small>
      <h3>One simulation, different frame rates</h3>
      <p>I built Frontera on a custom C++20 engine with SDL3 and Vulkan. The game can run with the renderer switched off. A fixed simulation clock and separate streams of seeded random numbers keep a visual effect from changing the outcome of a raid.</p>
      <h4>Replaying a battle</h4>
      <p>I replayed a day-31 battle at 30, 60 and 120 Hz. The 25 troop routes kept all 1,243 waypoints in exactly the same positions. Across 25,756 active combat frames, the recorded events and saves matched.</p>
      <h4>Bringing this village to the browser</h4>
      <p>I used Emscripten to compile a slice of the native C++ simulation to WebAssembly. It calculates the ground height, ten building sites, collisions and five villagers’ daily routes. Three.js draws the village around this window. The full campaign and battles run on PC.</p>
    </section>
  </article>
}
