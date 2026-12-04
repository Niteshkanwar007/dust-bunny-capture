import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import { Crosshair, Volume2, VolumeX, BatteryCharging, Clock3, Sparkles, RotateCcw, ArrowUpRight, MousePointer2 } from 'lucide-react'
import * as THREE from 'three'
import World from './World'
import { useGame } from './store'

function PlayerRig() {
  const { camera } = useThree()
  const keys = useRef<Record<string, boolean>>({})
  const velocity = useRef(new THREE.Vector3())
  useEffect(() => {
    camera.position.set(0, 1.68, 4.8)
    const down = (e: KeyboardEvent) => { keys.current[e.code] = true }
    const up = (e: KeyboardEvent) => { keys.current[e.code] = false }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [camera])
  useFrame((_, dt) => {
    const direction = new THREE.Vector3(
      Number(keys.current.KeyD || keys.current.ArrowRight) - Number(keys.current.KeyA || keys.current.ArrowLeft),
      0,
      Number(keys.current.KeyS || keys.current.ArrowDown) - Number(keys.current.KeyW || keys.current.ArrowUp),
    )
    direction.normalize().applyQuaternion(camera.quaternion)
    direction.y = 0
    const speed = keys.current.ShiftLeft ? 5.7 : 3.8
    velocity.current.lerp(direction.multiplyScalar(speed), Math.min(1, dt * 12))
    camera.position.addScaledVector(velocity.current, Math.min(dt, 0.04))
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -8.9, 8.9)
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -10.5, 10)
    camera.position.y = 1.68
  })
  return null
}

function Timer() {
  const tick = useGame((s) => s.tick)
  const started = useGame((s) => s.started)
  const ended = useGame((s) => s.ended)
  useEffect(() => {
    if (!started || ended) return
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [started, ended, tick])
  return null
}

function Scene({ sound }: { sound: boolean }) {
  return <Canvas shadows dpr={[1, 1.7]} camera={{ fov: 70, near: 0.1, far: 60 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <Suspense fallback={null}>
      <World />
      <PlayerRig />
      <PointerLockControls />
    </Suspense>
  </Canvas>
}

function useTone() {
  const ctx = useRef<AudioContext | null>(null)
  return (frequency: number, duration = 0.1, type: OscillatorType = 'sine') => {
    try {
      ctx.current ??= new AudioContext()
      const oscillator = ctx.current.createOscillator()
      const gain = ctx.current.createGain()
      oscillator.type = type
      oscillator.frequency.setValueAtTime(frequency, ctx.current.currentTime)
      gain.gain.setValueAtTime(0.06, ctx.current.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.current.currentTime + duration)
      oscillator.connect(gain); gain.connect(ctx.current.destination)
      oscillator.start(); oscillator.stop(ctx.current.currentTime + duration)
    } catch { /* Audio is an optional layer; gameplay does not depend on it. */ }
  }
}

export default function App() {
  const score = useGame((s) => s.score)
  const captures = useGame((s) => s.captures)
  const combo = useGame((s) => s.combo)
  const timeLeft = useGame((s) => s.timeLeft)
  const started = useGame((s) => s.started)
  const ended = useGame((s) => s.ended)
  const suction = useGame((s) => s.suction)
  const upgrade = useGame((s) => s.upgrade)
  const start = useGame((s) => s.start)
  const reset = useGame((s) => s.reset)
  const setSuction = useGame((s) => s.setSuction)
  const upgradeVacuum = useGame((s) => s.upgradeVacuum)
  const notify = useGame((s) => s.notify)
  const toast = useGame((s) => s.toast)
  const toastId = useGame((s) => s.toastId)
  const [muted, setMuted] = useState(false)
  const [showHelp, setShowHelp] = useState(true)
  const tone = useTone()

  const begin = () => { start(); setShowHelp(false); tone(520, 0.12, 'triangle') }
  const toggleSuction = (active: boolean) => {
    setSuction(active)
    if (active && !muted) tone(92, 0.18, 'sawtooth')
  }

  useEffect(() => {
    if (!started) return
    const key = (event: KeyboardEvent) => {
      if (event.code === 'Space') { event.preventDefault(); toggleSuction(true) }
      if (event.code === 'KeyE' && score >= 500 && !upgrade) {
        upgradeVacuum()
        notify('NOZZLE UPGRADED  /  WIDER PULL')
      }
    }
    const up = (event: KeyboardEvent) => { if (event.code === 'Space') toggleSuction(false) }
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('keyup', up) }
  }, [started, score, upgrade, upgradeVacuum, notify])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => notify(''), 1850)
    return () => window.clearTimeout(id)
  }, [toastId])

  useEffect(() => {
    if (captures > 0 && !muted) tone(Math.min(880, 440 + combo * 42), 0.18, 'triangle')
  }, [captures])

  return <main className="game-shell">
    <div className="scene-wrap"><Scene sound={!muted} /></div>
    <div className="vignette" />
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark"><span /><span /><span /></div>
        <div><div className="brand-name">DUST BUNNIES</div><div className="brand-sub">AFTER HOURS / FACILITY 04</div></div>
      </div>
      <div className="shift-tag"><span className="live-dot" /> NIGHT SHIFT <span className="shift-divider">/</span> 02:17 AM</div>
      <button className="icon-button sound-toggle" onClick={() => setMuted(!muted)} aria-label="Toggle sound">{muted ? <VolumeX size={17} /> : <Volume2 size={17} />}</button>
    </header>

    <section className="mission">
      <div className="eyebrow">TONIGHT'S ASSIGNMENT <span>01 / 03</span></div>
      <h1>Clear the floor.<br /><em>Keep it quiet.</em></h1>
      <p>The morning crew clocks in at six.<br />These little freeloaders have other plans.</p>
      <div className="objective"><span className="objective-icon"><Crosshair size={15} /></span><span>CAPTURE <b>8</b> DUST BUNNIES</span><span className="objective-progress">{captures}/8</span></div>
      <div className="objective-track"><span style={{ width: `${Math.min(100, captures / 8 * 100)}%` }} /></div>
    </section>

    <section className="stats">
      <div className="stat-card timer-card"><div className="stat-label"><Clock3 size={13} /> TIME LEFT</div><div className={timeLeft < 20 ? 'stat-value danger' : 'stat-value'}>{String(Math.floor(timeLeft / 60)).padStart(2, '0')}:{String(timeLeft % 60).padStart(2, '0')}</div><div className="stat-foot">UNTIL MORNING CREW</div></div>
      <div className="stat-card"><div className="stat-label"><Sparkles size={13} /> SHIFT SCORE</div><div className="stat-value">{score.toLocaleString('en-GB')}<small> PTS</small></div><div className="stat-foot">{combo > 1 ? `${combo} IN A ROW / NICE WORK` : 'CAPTURE TO BUILD A COMBO'}</div></div>
      <div className="stat-card"><div className="stat-label"><BatteryCharging size={13} /> VACUUM CELL</div><div className="battery"><i /><i /><i className={upgrade ? 'filled' : ''} /><i className={upgrade ? 'filled' : ''} /></div><div className="stat-foot">{upgrade ? 'TURBO NOZZLE / LV. 02' : 'STANDARD / LV. 01'}</div></div>
    </section>

    <div className="crosshair"><span /><i /></div>
    <div className="floor-label"><span className="floor-line" /> OPEN OFFICE <span>·</span> WEST WING <span className="floor-line" /></div>
    <div className="interact-hint"><MousePointer2 size={13} /> CLICK TO LOOK AROUND</div>

    <div className="tool-tip"><div className="tool-icon">✳</div><div><b>THE LITTLE RED ONE</b><span>MK-I / QUIET MOTOR</span></div><div className={suction ? 'tool-status active' : 'tool-status'}>{suction ? 'SUCTION ON' : 'READY'}</div></div>

    <div className={suction ? 'suction-banner active' : 'suction-banner'}> <span className="suction-wave">〰</span> {suction ? 'PULLING IN THE DUST' : 'HOLD SPACE TO SUCK'}</div>

    <footer className="controls">
      <div className="control-group"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><span>MOVE</span></div>
      <div className="control-divider" />
      <div className="control-group"><kbd>CLICK</kbd><span>LOOK</span></div>
      <div className="control-divider" />
      <div className="control-group"><kbd>SPACE</kbd><span>VACUUM</span></div>
      <div className="control-divider" />
      <button className="upgrade-button" onClick={() => {
        if (upgrade) notify('TURBO NOZZLE ALREADY FITTED')
        else if (score >= 500) { upgradeVacuum(); notify('NOZZLE UPGRADED  /  WIDER PULL') }
        else notify(`NEED ${500 - score} MORE POINTS`)
      }}><ArrowUpRight size={14} /> {upgrade ? 'UPGRADED' : 'UPGRADE / 500 PTS'} <kbd>E</kbd></button>
    </footer>

    {toast && <div className="toast" key={toastId}>{toast}</div>}

    {!started && <div className="overlay">
      <div className="briefing-card">
        <div className="briefing-kicker"><span className="live-dot" /> FACILITY MANAGER / FIELD NOTE 001</div>
        <div className="briefing-title">The office<br /><em>is not clean.</em></div>
        <p>Someone left the vents open again. The dust bunnies are out, and they have made themselves comfortable.</p>
        <div className="briefing-rule" />
        <div className="briefing-meta"><span>LOCATION <b>WEST WING</b></span><span>SHIFT <b>02:17 → 02:18</b></span><span>THREAT <b>LOW (ISH)</b></span></div>
        <button className="start-button" onClick={begin}>START THE SHIFT <span>↗</span></button>
        <div className="briefing-note">90 SECONDS · ONE VACUUM · NO EXCUSES</div>
      </div>
    </div>}

    {showHelp && started && <div className="corner-note">THE LITTLE ONES RUN WHEN THEY SEE YOU. GET CLOSE, THEN HOLD SPACE.</div>}

    {ended && <div className="overlay">
      <div className="briefing-card result-card">
        <div className="briefing-kicker">SHIFT REPORT / 06:00 AM</div>
        <div className="briefing-title">{captures >= 8 ? 'Floor looks<br /><em>beautiful.</em>' : 'Not quite<br /><em>finished.</em>'}</div>
        <p>{captures >= 8 ? 'The morning crew will never know what happened here.' : 'A few are still hiding under the desks. They always do.'}</p>
        <div className="result-stats"><div><span>CAPTURED</span><b>{captures}</b></div><div><span>FINAL SCORE</span><b>{score.toLocaleString('en-GB')}</b></div></div>
        <button className="start-button" onClick={reset}><RotateCcw size={15} /> RUN IT BACK <span>↗</span></button>
      </div>
    </div>}
    <Timer />
  </main>
}