import { useRef, useState } from 'react'
import { IconArrowUpRight, IconChevronLeft, IconChevronRight, IconDownload, IconMapPin } from '@tabler/icons-react'
import './bio.css'

const photos = [
  { file:'family', caption:'Jayde, me and our little one', alt:'Jayde and Matt holding their baby together on a green sofa' },
  { file:'paddleboards', caption:'Out on the water with Jayde', alt:'Matt and Jayde on paddleboards near a striped lighthouse', position:'50% 75%' },
  { file:'dogs', caption:'No room left on the couch', alt:'Two dogs sharing the same spot on the couch' },
  { file:'perch', caption:'Keeping an eye on things', alt:'A tabby curled up on a perch by the stairs' },
  { file:'tabby', caption:'The view from the top', alt:'A striped cat sitting upright on the top shelf of a cat tree' },
  { file:'sunbeam', caption:'Two cats, one sunbeam', alt:'A black and white cat stretched out in the sunlight beside a tabby' },
]

const career = [
  ['2019', 'Censinet', 'I built software to help hospitals assess vendors. I also made a shipping form that let nurses print labels directly from the app.'],
  ['2019–2021', 'Human Care Systems', 'I co-led a rewrite of our patient management app in Vue. I also helped five new engineers learn the codebase through hands-on exercises.'],
  ['2021–2025', 'Altman Solon · Arrow', 'I was one of two product engineers on Arrow. I rebuilt the map editor that network planners use to draw fiber routes and move individual connections.'],
  ['Since 2025', 'Altman Solon · Nexiv', 'I’m a senior consultant in applied AI and the sole engineer behind Software Factory. Consultants describe an app in plain English, then use the tool to build it. Clients now use five of those apps in production.'],
]

function FamilyAlbum(){
  const [current, setCurrent] = useState(0)
  const start = useRef(null)
  const photo = photos[current]
  const turn = step => setCurrent(i => (i + step + photos.length) % photos.length)
  function swipe(e){
    if (!start.current) return
    const dx = e.clientX - start.current.x
    const dy = e.clientY - start.current.y
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) turn(dx < 0 ? 1 : -1)
    start.current = null
  }
  return <section className="bio-album" aria-label="Family photo album" onKeyDown={e=>{
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      turn(e.key === 'ArrowLeft' ? -1 : 1)
    }
  }}>
    <figure>
      <div className="album-print"
        onPointerDown={e=>{
          e.currentTarget.setPointerCapture(e.pointerId)
          start.current = {x:e.clientX, y:e.clientY}
        }}
        onPointerUp={swipe}
        onPointerCancel={()=>{start.current = null}}>
        <img src={'/bio/'+photo.file+'.webp'} alt={photo.alt} draggable={false}/>
      </div>
      <figcaption>
        <button aria-label="Previous photo" onClick={()=>turn(-1)}><IconChevronLeft/></button>
        <span aria-live="polite" aria-atomic="true">{photo.caption}</span>
        <button aria-label="Next photo" onClick={()=>turn(1)}><IconChevronRight/></button>
      </figcaption>
    </figure>
    <div className="album-strip">
      {photos.map(({file,caption,position},i)=><button key={file} aria-label={'Photo '+(i+1)+' of '+photos.length+', '+caption}
        aria-pressed={current===i} onClick={()=>setCurrent(i)}>
        <img src={'/bio/'+file+'.webp'} style={{objectPosition:position}} alt=""/>
      </button>)}
    </div>
  </section>
}

export default function Bio(){
  return <article className="station-pad bio">
    <div className="bio-spread">
      <div className="bio-intro">
        <div className="bio-byline">
          <img src="/bio/matt.webp" alt="Matthew Bowler"/>
          <div>
            <h3>Hi, I’m Matt.</h3>
            <span><IconMapPin size={15} stroke={1.65}/>Savannah, Georgia</span>
          </div>
        </div>
        <p className="bio-lead">I’m a software engineer, a dad and the guy who built this village.</p>
        <p>My wife Jayde and I welcomed our first baby. We share the house with dogs who like the same spot on the couch and cats who have their pick of the furniture.</p>
        <p>I love rock climbing, snowboarding and getting out on the water with Jayde. Back home, I’m usually playing a game or tinkering with one of my own.</p>
      </div>
      <FamilyAlbum/>
    </div>
    <section className="bio-career">
      <span className="eyebrow">8 years building software</span>
      <h3>From game mods to my own game</h3>
      <p>At 12, I was taking apart my favorite games to see what I could change. At 17, I went to Launch Academy in Boston to learn how to build software for a living.</p>
      <ol>
        {career.map(([years,company,story])=><li key={company}>
          <span>{years}</span>
          <div><h4>{company}</h4><p>{story}</p></div>
        </li>)}
      </ol>
      <p className="bio-coda">I still make time for games. Frontera is my own village simulation, written in C++. You’re walking through a little piece of it right now.</p>
      <div className="bio-links">
        <a href="/experience/">Full experience <IconArrowUpRight/></a>
        <a href="/matthew-bowler-resume.pdf" download>Résumé (PDF) <IconDownload/></a>
      </div>
    </section>
  </article>
}
