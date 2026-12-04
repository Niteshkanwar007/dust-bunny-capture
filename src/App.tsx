import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import { useGame } from './store'
import World from './World'

function PlayerRig() {
  const { camera } = useThree()
  const keys = useRef<Record<string, boolean>>({})
  const velocity = useRef({ x: 0, z: 0 })
  useEffect(() => {
    camera.position.set(0, 1.65, 5.5)
    const down = (e: KeyboardEvent) => { keys.current[e.code] = true }
    const up = (e: KeyboardEvent) => { keys.current[e.code] = false }
    const clear = () => { keys.current = {} }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', clear) }
  }, [camera])
  useFrame((_, dt) => {
    const forward = Number(keys.current.KeyW || keys.current.ArrowUp) - Number(keys.current.KeyS || keys.current.ArrowDown)
    const side = Number(keys.current.KeyD || keys.current.ArrowRight) - Number(keys.current.KeyA || keys.current.ArrowLeft)
    const direction = camera.getWorldDirection(camera.position.clone().set(0, 0, 0))
    direction.y = 0
    direction.normalize()
    const right = new (direction.constructor as any)(-direction.z, 0, direction.x)
    const speed = keys.current.ShiftLeft ? 5.4 : 3.6
    const desiredX = (direction.x * forward + right.x * side) * speed
    const desiredZ = (direction.z * forward + right.z * side) * speed
    const blend = Math.min(1, dt * 10)
    velocity.current.x += (desiredX - velocity.current.x) * blend
    velocity.current.z += (desiredZ - velocity.current.z) * blend
    camera.position.x = Math.max(-8.6, Math.min(8.6, camera.position.x + velocity.current.x * dt))
    camera.position.z = Math.max(-10.5, Math.min(10.5, camera.position.z + velocity.current.z * dt))
    camera.position.y = 1.65
  })
  return null
}

function ShiftClock() {
  const tick = useGame(s => s.tick)
  const started = useGame(s => s.started)
  const ended = useGame(s => s.ended)
  useEffect(() => {
    if (!started || ended) return
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [started, ended, tick])
  return null
}

export default function App() {
  const controls = useRef<any>(null)
  const score = useGame(s => s.score)
  const captures = useGame(s => s.captures)
  const combo = useGame(s => s.combo)
  const timeLeft = useGame(s => s.timeLeft)
  const started = useGame(s => s.started)
  const ended = useGame(s => s.ended)
  const upgrade = useGame(s => s.upgrade)
  const suction = useGame(s => s.suction)
  const start = useGame(s => s.start)
  const reset = useGame(s => s.reset)
  const setSuction = useGame(s => s.setSuction)
  const upgradeVacuum = useGame(s => s.upgradeVacuum)
  const notify = useGame(s => s.notify)
  const toast = useGame(s => s.toast)
  const toastId = useGame(s => s.toastId)

  const begin = () => { start(); controls.current?.lock() }
  useEffect(() => {
    if (!started || ended) return
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space') { e.preventDefault(); setSuction(true) }
      if (e.code === 'KeyE') {
        if (upgrade) notify('TURBO NOZZLE IS ALREADY FITTED')
        else if (score >= 500) { upgradeVacuum(); notify('TURBO NOZZLE FITTED · WIDER SUCTION CONE') }
        else notify(`NEED ${500 - score} MORE POINTS FOR THE NOZZLE`)
      }
    }
    const up = (e: KeyboardEvent) => { if (e.code === 'Space') setSuction(false) }
    const blur = () => setSuction(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
  }, [started, ended, score, upgrade, setSuction, upgradeVacuum, notify])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => notify(''), 1900)
    return () => window.clearTimeout(id)
  }, [toastId, toast, notify])

  const time = `${String(Math.floor(timeLeft / 60)).padStart(2, '0')}:${String(timeLeft % 60).padStart(2, '0')}`
  return <main className="game">
    <div className="world"><Canvas shadows dpr={[1, 1.5]} camera={{ fov: 72, near: .1, far: 70 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
      <Suspense fallback={null}><World /><PlayerRig /><PointerLockControls ref={controls} /></Suspense>
    </Canvas></div>
    <div className="hud">
      <div className="hud-brand"><span className="brand-symbol">✳</span><span>DUST BUNNIES <small>FACILITY 04 · NIGHT SHIFT</small></span></div>
      <div className="hud-stats">
        <div><small>TIME LEFT</small><b className={timeLeft < 20 ? 'urgent' : ''}>{time}</b></div>
        <div><small>CAPTURED</small><b>{captures}<i> / 9</i></b></div>
        <div><small>SHIFT SCORE</small><b>{score.toLocaleString('en-GB')}</b></div>
      </div>
    </div>
    <div className="mission-chip"><span className="live"/> ASSIGNMENT <b>Catch the dust bunnies</b><div className="progress"><i style={{ width: `${Math.min(100, captures / 9 * 100)}%` }} /></div></div>
    <div className={suction ? 'aim active' : 'aim'}><span/><i/></div>
    <div className="vacuum-readout"><span className={suction ? 'vacuum-light on' : 'vacuum-light'}/><b>MK-I VACUUM</b><small>{suction ? 'SUCTION ENGAGED' : upgrade ? 'TURBO NOZZLE' : 'READY'}</small></div>
    <div className="bottom-hint"><kbd>W A S D</kbd> MOVE <span/> <kbd>MOUSE</kbd> AIM <span/> <kbd>HOLD SPACE</kbd> VACUUM <span/> <kbd>E</kbd> UPGRADE</div>
    {toast && <div className="toast" key={toastId}>{toast}</div>}
    {!started && <div className="start-layer"><div className="start-card">
      <div className="chapter">FACILITY 04 <span>·</span> SHIFT 001</div>
      <h1>THE NIGHT<br/><em>SHIFT.</em></h1>
      <p>The vents are open. Nine dust bunnies are loose in the office. Catch them before the morning crew arrives.</p>
      <div className="how-to"><div><kbd>W A S D</kbd><span>MOVE</span></div><div><kbd>MOUSE</kbd><span>LOOK</span></div><div><kbd>SPACE</kbd><span>VACUUM</span></div></div>
      <button onClick={begin}>ENTER THE OFFICE <span>↗</span></button>
      <small>90 SECONDS · KEEP YOUR EYES OPEN</small>
    </div></div>}
    {ended && <div className="end-layer"><div className="end-card"><small>SHIFT REPORT · 06:00 AM</small><h2>{captures >= 8 ? 'FLOOR CLEARED.' : 'SHIFT OVER.'}</h2><p>{captures} of 9 dust bunnies captured</p><strong>{score.toLocaleString('en-GB')} <i>POINTS</i></strong><button onClick={reset}>PLAY ANOTHER SHIFT ↗</button></div></div>}
    <ShiftClock />
  </main>
}
