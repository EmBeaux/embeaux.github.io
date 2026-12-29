import { useId, useRef, useState } from 'react'
import './hermes.css'

const steps = [
  {
    role: 'Matt', job: 'Product owner', title: 'A path you can find without a marker',
    icon: 'M15.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M4 20v-2c0-6 16-6 16 0v2Z',
    text: 'I wanted a new player to find the forge at dawn. The worn ground should lead them through a broken stone arch, straight to the workshop door.',
  },
  {
    role: 'Architect', job: 'Design brief', title: 'Turn the idea into a test',
    icon: 'M5 20h14V7l-4-4H5z M14 3v5h5M8 12h8M8 16h5',
    text: 'Muse, the architect, specified an opening at least 2.4 metres wide and 2.5 metres high. We also needed to see the approach through the player’s own camera at dawn and noon.',
  },
  {
    role: 'Hermes', job: 'Coordination', title: 'Give one worker a defined job',
    icon: 'M12 2l5 5-5 5-5-5z M12 12v3M5 18v-3h14v3 M3 18h4v4H3z M17 18h4v4h-4z',
    text: 'Hermes checks that the task is ready and its dependencies are satisfied. It creates a separate Git branch and working directory so the coding agent can change the lane while other work continues.',
  },
  {
    role: 'Worker', job: 'Implementation', title: 'Build the lane and show the result',
    icon: 'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
    text: 'The worker changed the approach and captured both views. It could move the masonry and reshape the path. Moving the camera to make a better picture was outside the brief.',
  },
  {
    role: 'Checks', job: 'Verification', title: 'Check the change against the brief',
    icon: 'M3 12l4 4L16 6 M10 16l3 3 9-11',
    text: 'Hermes checks the changed files and the worker’s report, then reruns the build, tests and reference simulation. The engineering checks passed. The screenshots still needed an independent review.',
  },
  {
    role: 'Review', job: 'QA and visuals', title: 'The forge door was still obscured',
    icon: 'M2 12q10-15 20 0Q12 27 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    text: 'Muse rejected the result. The path was hard to read and part of the door was hidden. I proposed four smaller jobs for the approach, path, arch and placement. We kept the original change out of the game.',
  },
]

function Symbol({ path }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg>
}

export default function Hermes({ initial }) {
  const [index, showStep] = useState(initial === 'hermes-worker' ? 3 : initial === 'hermes-review' ? 5 : 0)
  const description=useRef(null)
  const setIndex=n=>{
    showStep(n)
    requestAnimationFrame(()=>description.current?.scrollIntoView({block:'nearest'}))
  }
  const [paused, pause] = useState(false)
  const detail = useId()
  const item = steps[index]
  const last = index === steps.length - 1
  return <article className="hm-case">
    <div className="hm-kicker">Frontera <span aria-hidden="true">◆</span> Task 059</div>
    <h2>Finding the forge at dawn</h2>
    <p className="hm-intro">I use Hermes to coordinate coding agents on Frontera. Here’s a change that passed its tests and still needed work.</p>
    <div className={'hm-board' + (paused ? ' hm-paused' : '')} role="group" aria-label="Select a stage in the Hermes workflow">
      <svg className="hm-traces" viewBox="0 0 600 260" preserveAspectRatio="none" aria-hidden="true">
        <path d="M106 69V31H205L215 20H385L395 31H494V69 M106 191V229H205L215 240H385L395 229H494V191 M56 69H27V108L15 120V140L27 152V191H56 M544 69H573V108L585 120V140L573 152V191H544"/>
        <path d="M106 69L168 130H255L275 110H325L345 130H432L494 69 M106 191L168 130 M494 191L432 130 M300 191V152L320 132"/>
      </svg>
      <div className="hm-seal" aria-hidden="true">◆</div>
      {steps.map(({role,job,icon},i) => <div className={'hm-station hm-s'+i} key={role}>
        <span className={'hm-trace' + (i===index?' hm-live':'')} aria-hidden="true"><i/></span>
        <button className="hm-node" onClick={()=>setIndex(i)} aria-controls={detail}
          aria-pressed={i===index} aria-label={`Step ${i+1}, ${role}, ${job}`}>
          <Symbol path={icon}/>
          <span>{role}</span>
          <small>{job}</small>
        </button>
      </div>)}
    </div>
    <div className="hm-legend">
      <span>Brief</span><span>Evidence</span>
      <button onClick={()=>pause(!paused)} aria-label={paused?'Play movement':'Pause movement'}>
        <Symbol path={paused?'M6 4l13 8-13 8z':'M8 5v14M16 5v14'}/>
        {paused?'Play':'Pause'}
      </button>
    </div>
    <div className="hm-steps">
      <span className="hm-kicker">Step {index+1} of {steps.length} <b>·</b> {item.role}</span>
      <div>
        <button aria-label="Previous step" onClick={()=>setIndex(index-1)} disabled={index===0}>
          <Symbol path="M20 12H4m7-7-7 7 7 7"/>
        </button>
        <button onClick={()=>setIndex(last?0:index+1)}>
          {last?'Start over':'Next'}<Symbol path={last?'M4 10a8 8 0 1 1 1 7M4 4v6h6':'M4 12h16m-7-7 7 7-7 7'}/>
        </button>
      </div>
    </div>
    <section className="hm-detail" id={detail} ref={description} aria-live="polite" aria-atomic="true">
      <h3>{item.title}</h3>
      <p>{item.text}</p>
    </section>
    <details className="hm-tech">
      <summary>How the checks work</summary>
      <p><strong>Scope.</strong> The architect writes a task file with prerequisites, permitted files, a change budget and acceptance tests. Hermes picks up ready tasks and gives each worker a separate Git worktree.</p>
      <p><strong>Repeatability.</strong> The brief called for two simulations with the same starting seed, 12 agents and 31 game days. Comparing each run with the expected final state helps catch unintended changes to the simulation.</p>
      <p><strong>Evidence.</strong> The runner records actions in Bastion One’s AITS ledger. The review record links the decision to the exact revision and its evidence. Missing records or a changed revision put acceptance on hold.</p>
      <p><strong>Decision.</strong> Codex checks the engineering evidence. Muse judges what the player can see. I decide whether to approve a merge and playtest the result.</p>
    </details>
  </article>
}
