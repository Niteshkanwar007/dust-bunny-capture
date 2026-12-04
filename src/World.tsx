import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { useGame } from './store'

type BunnyData = { id: number; x: number; z: number; scale: number; hue: number; phase: number }

function OfficeChair({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return <group position={position} rotation={[0, rotation, 0]}>
    <mesh position={[0, 0.95, 0]} castShadow><boxGeometry args={[0.72, 0.78, 0.22]} /><meshStandardMaterial color="#344549" roughness={0.76} /></mesh>
    <mesh position={[0, 0.52, 0.16]} castShadow><boxGeometry args={[0.72, 0.12, 0.62]} /><meshStandardMaterial color="#40565a" roughness={0.7} /></mesh>
    <mesh position={[-0.25, 0.34, 0.12]}><boxGeometry args={[0.06, 0.35, 0.06]} /><meshStandardMaterial color="#87928a" metalness={0.7} /></mesh>
    <mesh position={[0.25, 0.34, 0.12]}><boxGeometry args={[0.06, 0.35, 0.06]} /><meshStandardMaterial color="#87928a" metalness={0.7} /></mesh>
    <mesh position={[0, 0.16, 0.12]}><cylinderGeometry args={[0.035, 0.035, 0.35, 8]} /><meshStandardMaterial color="#aab2a8" metalness={0.8} /></mesh>
    {[-1, 1].map((v) => <mesh key={v} position={[v * 0.22, 0.08, 0.12]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, 0.46, 8]} /><meshStandardMaterial color="#8f9c93" metalness={0.8} /></mesh>)}
  </group>
}

function Desk({ position, rotation = 0, lamp = false }: { position: [number, number, number]; rotation?: number; lamp?: boolean }) {
  return <group position={position} rotation={[0, rotation, 0]}>
    <mesh position={[0, 1.02, 0]} castShadow receiveShadow><boxGeometry args={[2.15, 0.13, 0.92]} /><meshStandardMaterial color="#9a7655" roughness={0.65} /></mesh>
    {[-0.88, 0.88].map((x) => <mesh key={x} position={[x, 0.49, 0]} castShadow><boxGeometry args={[0.12, 0.95, 0.78]} /><meshStandardMaterial color="#65513f" roughness={0.8} /></mesh>)}
    <mesh position={[0, 1.45, -0.16]} castShadow><boxGeometry args={[0.82, 0.52, 0.08]} /><meshStandardMaterial color="#182427" roughness={0.38} metalness={0.25} /></mesh>
    <mesh position={[0, 1.45, -0.112]}><planeGeometry args={[0.72, 0.41]} /><meshBasicMaterial color="#45605a" /></mesh>
    <mesh position={[0, 1.07, 0.18]}><boxGeometry args={[0.4, 0.025, 0.25]} /><meshStandardMaterial color="#262d2a" /></mesh>
    {lamp && <group position={[0.72, 1.1, -0.22]}>
      <mesh position={[0, 0.32, 0]}><cylinderGeometry args={[0.025, 0.035, 0.64, 8]} /><meshStandardMaterial color="#272d29" metalness={0.6} /></mesh>
      <mesh position={[0, 0.66, 0]}><coneGeometry args={[0.19, 0.22, 12, 1, true]} /><meshStandardMaterial color="#d7b36c" side={THREE.DoubleSide} emissive="#b4863d" emissiveIntensity={0.3} /></mesh>
      <pointLight position={[0, 0.65, 0]} color="#edb76b" intensity={0.65} distance={3} />
    </group>}
  </group>
}

function Plant({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return <group position={position} scale={scale}>
    <mesh position={[0, 0.2, 0]} castShadow><cylinderGeometry args={[0.25, 0.2, 0.4, 9]} /><meshStandardMaterial color="#c17d53" roughness={0.9} /></mesh>
    {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[Math.sin(i * 2.4) * 0.17, 0.72 + (i % 3) * 0.1, Math.cos(i * 2.4) * 0.14]} rotation={[0.25, i * 0.8, Math.sin(i) * 0.6]} castShadow>
      <capsuleGeometry args={[0.075, 0.52 + (i % 2) * 0.18, 4, 7]} />
      <meshStandardMaterial color={i % 2 ? '#5c8068' : '#79966e'} roughness={0.9} />
    </mesh>)}
  </group>
}

function Bunny({ data, onCapture }: { data: BunnyData; onCapture: () => void }) {
  const group = useRef<THREE.Group>(null)
  const body = useRef<THREE.Mesh>(null)
  const [caught, setCaught] = useState(false)
  const [flee, setFlee] = useState(false)
  const suction = useGame((s) => s.suction)
  const power = useGame((s) => s.power)
  const started = useGame((s) => s.started)
  const end = useGame((s) => s.ended)
  const drift = useRef(new THREE.Vector3(data.x, 0, data.z))
  const velocity = useRef(new THREE.Vector3(Math.sin(data.phase) * 0.4, 0, Math.cos(data.phase) * 0.4))
  const caughtAt = useRef(0)

  useFrame((state, delta) => {
    if (!group.current || caught || !started || end) return
    const dt = Math.min(delta, 0.04)
    const t = state.clock.elapsedTime + data.phase
    const player = new THREE.Vector3(0, 0, 4.8)
    const distance = drift.current.distanceTo(player)
    const inCone = suction && distance < (power > 1 ? 5.4 : 4.1) && drift.current.z > 0.8
    if (inCone) {
      setFlee(false)
      const pull = player.clone().add(new THREE.Vector3(0, 0, -0.8)).sub(drift.current).normalize()
      velocity.current.lerp(pull.multiplyScalar(4.4 * power), dt * 2.4)
      drift.current.addScaledVector(velocity.current, dt)
      if (distance < 1.5) {
        setCaught(true)
        caughtAt.current = state.clock.elapsedTime
        onCapture()
        return
      }
    } else {
      if (distance < 4.2 && !flee) setFlee(true)
      if (distance > 5.4 && flee) setFlee(false)
      const wander = new THREE.Vector3(Math.sin(t * 0.65), 0, Math.cos(t * 0.48) * 0.55)
      const away = drift.current.clone().sub(player).normalize()
      const desired = flee ? away.multiplyScalar(2.35) : wander.multiplyScalar(0.45)
      velocity.current.lerp(desired, dt * 0.75)
      drift.current.addScaledVector(velocity.current, dt)
      drift.current.x = THREE.MathUtils.clamp(drift.current.x, -7.4, 7.4)
      drift.current.z = THREE.MathUtils.clamp(drift.current.z, -3.2, 9.5)
    }
    group.current.position.set(drift.current.x, 0.28 + Math.sin(t * 5) * 0.07, drift.current.z)
    group.current.rotation.y = Math.atan2(velocity.current.x, velocity.current.z)
    group.current.rotation.z = Math.sin(t * 3.2) * 0.08
    if (body.current) body.current.scale.setScalar(1 + Math.sin(t * 7) * 0.035)
  })

  if (caught) return <group position={[drift.current.x, 0.3, drift.current.z]}>
    <Sparkles count={16} scale={1.3} size={3} speed={1.5} color="#e6c77e" />
  </group>

  return <group ref={group} position={[data.x, 0.3, data.z]} scale={data.scale}>
    <mesh ref={body} castShadow>
      <dodecahedronGeometry args={[0.38, 2]} />
      <meshStandardMaterial color={new THREE.Color().setHSL(data.hue, 0.24, 0.72)} roughness={1} />
    </mesh>
    {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[Math.cos(i * 2.4) * 0.27, 0.02 + (i % 3) * 0.045, Math.sin(i * 2.4) * 0.27]} scale={0.52} castShadow>
      <dodecahedronGeometry args={[0.2, 1]} /><meshStandardMaterial color={new THREE.Color().setHSL(data.hue, 0.22, 0.77)} roughness={1} />
    </mesh>)}
    <mesh position={[-0.13, -0.02, 0.31]}><sphereGeometry args={[0.045, 8, 8]} /><meshBasicMaterial color="#242a28" /></mesh>
    <mesh position={[0.13, -0.02, 0.31]}><sphereGeometry args={[0.045, 8, 8]} /><meshBasicMaterial color="#242a28" /></mesh>
    <mesh position={[0, -0.14, 0.34]}><sphereGeometry args={[0.035, 8, 8]} /><meshBasicMaterial color="#b98078" /></mesh>
    <mesh position={[-0.2, 0.34, 0.03]} rotation={[0, 0, -0.25]}><capsuleGeometry args={[0.07, 0.24, 4, 8]} /><meshStandardMaterial color="#b8b0a0" roughness={1} /></mesh>
    <mesh position={[0.2, 0.34, 0.03]} rotation={[0, 0, 0.25]}><capsuleGeometry args={[0.07, 0.24, 4, 8]} /><meshStandardMaterial color="#b8b0a0" roughness={1} /></mesh>
    {flee && <mesh position={[0, 0.72, 0]}><sphereGeometry args={[0.055, 8, 8]} /><meshBasicMaterial color="#e8b76d" /></mesh>}
  </group>
}

function Vacuum() {
  const suction = useGame((s) => s.suction)
  const upgrade = useGame((s) => s.upgrade)
  const group = useRef<THREE.Group>(null)
  useFrame((state, dt) => {
    if (group.current) {
      group.current.rotation.z = THREE.MathUtils.damp(group.current.rotation.z, suction ? -0.09 : 0, 8, dt)
      group.current.position.y = -0.52 + Math.sin(state.clock.elapsedTime * (suction ? 16 : 4)) * (suction ? 0.025 : 0.012)
    }
  })
  return <group ref={group} position={[0.58, -0.52, -1.12]} rotation={[0.04, -0.12, 0]}>
    <mesh position={[0, 0, 0]} rotation={[0.18, 0, -0.1]} castShadow><capsuleGeometry args={[0.19, 0.76, 6, 12]} /><meshStandardMaterial color="#c34e40" roughness={0.35} metalness={0.18} /></mesh>
    <mesh position={[0.02, -0.42, 0.02]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.17, 0.25, 16]} /><meshStandardMaterial color="#262d2d" metalness={0.65} roughness={0.3} /></mesh>
    <mesh position={[0.02, -0.57, 0.02]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[upgrade ? 0.19 : 0.15, 0.035, 8, 20]} /><meshStandardMaterial color="#d7b56b" metalness={0.75} roughness={0.25} /></mesh>
    <mesh position={[-0.17, 0.19, 0]} rotation={[0, 0, -0.28]}><capsuleGeometry args={[0.07, 0.34, 4, 10]} /><meshStandardMaterial color="#232b2b" roughness={0.45} /></mesh>
    <mesh position={[-0.18, 0.31, 0]}><torusGeometry args={[0.09, 0.025, 8, 16]} /><meshStandardMaterial color="#d4c6a3" metalness={0.65} /></mesh>
    <mesh position={[0.13, 0.1, 0.175]}><boxGeometry args={[0.12, 0.16, 0.018]} /><meshStandardMaterial color="#222a28" /></mesh>
    <mesh position={[0.13, 0.1, 0.19]}><planeGeometry args={[0.07, 0.1]} /><meshBasicMaterial color={suction ? '#a6d18d' : '#d7b56b'} /></mesh>
    {suction && <Sparkles count={22} scale={[0.8, 1.1, 0.8]} size={2.4} speed={2.6} color="#e7c47c" />}
  </group>
}

function Room() {
  const trim = '#c9b88f'
  return <group>
    <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}><planeGeometry args={[20, 24]} /><meshStandardMaterial color="#656b5c" roughness={0.95} /></mesh>
    {Array.from({ length: 12 }, (_, i) => <mesh key={i} receiveShadow position={[-8.7 + (i % 6) * 3.48, -0.035, -9 + Math.floor(i / 6) * 17]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[3.42, 8.3]} /><meshStandardMaterial color={i % 2 ? '#707665' : '#777c6c'} roughness={0.94} />
    </mesh>)}
    <mesh position={[0, 4.6, -11.9]}><boxGeometry args={[20, 9.2, 0.35]} /><meshStandardMaterial color="#29383a" roughness={0.95} /></mesh>
    <mesh position={[-9.9, 4.6, 0]}><boxGeometry args={[0.35, 9.2, 24]} /><meshStandardMaterial color="#314044" /></mesh>
    <mesh position={[9.9, 4.6, 0]}><boxGeometry args={[0.35, 9.2, 24]} /><meshStandardMaterial color="#314044" /></mesh>
    <mesh position={[0, 9.15, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[20, 24]} /><meshStandardMaterial color="#283438" side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 0.09, -11.68]}><boxGeometry args={[19.7, 0.18, 0.12]} /><meshStandardMaterial color={trim} /></mesh>
    <mesh position={[-9.68, 0.09, 0]}><boxGeometry args={[0.12, 0.18, 23.6]} /><meshStandardMaterial color={trim} /></mesh>
    <mesh position={[9.68, 0.09, 0]}><boxGeometry args={[0.12, 0.18, 23.6]} /><meshStandardMaterial color={trim} /></mesh>
    <mesh position={[0, 0, -11.7]}><boxGeometry args={[20, 0.15, 0.18]} /><meshStandardMaterial color="#d1a66a" emissive="#8c683e" emissiveIntensity={0.15} /></mesh>
    {[-7, -3.5, 0, 3.5, 7].map((x) => <group key={x}>
      <mesh position={[x, 7.9, -11.65]}><boxGeometry args={[2.5, 1.8, 0.09]} /><meshStandardMaterial color="#b28a62" roughness={0.8} /></mesh>
      <mesh position={[x, 7.9, -11.58]}><planeGeometry args={[2.25, 1.55]} /><meshBasicMaterial color={x === 0 ? '#66796b' : '#526c68'} /></mesh>
    </group>)}
    {[-7, -3.5, 0, 3.5, 7].map((x) => <group key={x} position={[x, 8.85, 0]}>
      <mesh><boxGeometry args={[0.1, 0.1, 22]} /><meshStandardMaterial color="#9f8767" /></mesh>
      <mesh position={[0, -0.3, 0]}><boxGeometry args={[1.25, 0.06, 1.25]} /><meshStandardMaterial color="#d9bd86" emissive="#b89455" emissiveIntensity={0.22} /></mesh>
      <pointLight position={[0, -0.5, 0]} color="#f1d8a7" intensity={0.68} distance={8} />
    </group>)}
    <Desk position={[-5.7, 0, -5.4]} rotation={0.1} lamp />
    <Desk position={[-1.7, 0, -6.8]} rotation={-0.06} />
    <Desk position={[3.0, 0, -6.0]} rotation={0.04} lamp />
    <Desk position={[6.7, 0, -4.8]} rotation={-0.04} />
    <Desk position={[-6.7, 0, 2.0]} rotation={Math.PI} />
    <Desk position={[6.4, 0, 2.1]} rotation={Math.PI} lamp />
    <OfficeChair position={[-5.7, 0, -3.7]} rotation={0.1} />
    <OfficeChair position={[-1.7, 0, -5.1]} />
    <OfficeChair position={[3, 0, -4.2]} />
    <OfficeChair position={[6.7, 0, -3.0]} />
    <Plant position={[-8.1, 0, -9.5]} scale={1.25} />
    <Plant position={[8.0, 0, -9.2]} />
    <Plant position={[-8.1, 0, 7.9]} scale={1.4} />
    <Plant position={[8.1, 0, 8.5]} scale={1.15} />
    <mesh position={[0, 0.04, 4.1]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.7, 1.74, 48]} /><meshBasicMaterial color="#c9aa72" transparent opacity={0.5} /></mesh>
    <mesh position={[0, 0.045, 4.1]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.5, 1.52, 48]} /><meshBasicMaterial color="#c9aa72" transparent opacity={0.2} /></mesh>
  </group>
}

export default function World() {
  const capture = useGame((s) => s.capture)
  const data = useMemo<BunnyData[]>(() => Array.from({ length: 9 }, (_, id) => ({
    id,
    x: -6.5 + ((id * 37) % 13),
    z: -4.5 + ((id * 19) % 12),
    scale: 0.76 + (id % 3) * 0.18,
    hue: [0.12, 0.07, 0.19, 0.09][id % 4],
    phase: id * 1.71,
  })), [])
  return <>
    <color attach="background" args={['#202e30']} />
    <fog attach="fog" args={['#202e30', 11, 27]} />
    <ambientLight intensity={0.85} color="#d5d7c6" />
    <directionalLight position={[-5, 10, 7]} intensity={2.1} color="#f5d9a8" castShadow shadow-mapSize={[2048, 2048]} />
    <Room />
    {data.map((item) => <Bunny key={item.id} data={item} onCapture={() => capture(item.id % 3 === 0 ? 50 : 0)} />)}
    <Vacuum />
  </>
}