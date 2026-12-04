import { useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { useGame } from './store'

type BunnyData = { id:number; x:number; z:number; hue:number; phase:number; scale:number }

function Desk({ position, rotation=0, lamp=false }:{position:[number,number,number];rotation?:number;lamp?:boolean}) {
  return <group position={position} rotation={[0,rotation,0]}>
    <mesh position={[0,1.02,0]} castShadow receiveShadow><boxGeometry args={[2.1,.13,.9]}/><meshStandardMaterial color="#957453" roughness={.78}/></mesh>
    {[-.88,.88].map(x=><mesh key={x} position={[x,.49,0]} castShadow><boxGeometry args={[.12,.95,.76]}/><meshStandardMaterial color="#594a3b" roughness={.85}/></mesh>)}
    <mesh position={[0,1.45,-.16]} castShadow><boxGeometry args={[.82,.52,.08]}/><meshStandardMaterial color="#182426" metalness={.2}/></mesh>
    <mesh position={[0,1.45,-.11]}><planeGeometry args={[.72,.41]}/><meshBasicMaterial color="#52736b"/></mesh>
    {lamp && <group position={[.7,1.1,-.2]}><mesh position={[0,.3,0]}><cylinderGeometry args={[.025,.035,.6,8]}/><meshStandardMaterial color="#252b29" metalness={.7}/></mesh><mesh position={[0,.61,0]}><coneGeometry args={[.17,.2,12]}/><meshStandardMaterial color="#d7b36c" emissive="#b4863d" emissiveIntensity={.5}/></mesh><pointLight position={[0,.6,0]} color="#edb76b" intensity={.8} distance={3}/></group>}
  </group>
}
function Plant({position}:{position:[number,number,number]}) {
  return <group position={position}><mesh position={[0,.2,0]}><cylinderGeometry args={[.24,.2,.4,9]}/><meshStandardMaterial color="#a86e4f"/></mesh>{Array.from({length:7},(_,i)=><mesh key={i} position={[Math.sin(i*2.4)*.16,.65+(i%3)*.12,Math.cos(i*2.4)*.14]} rotation={[.25,i*.8,Math.sin(i)*.6]}><capsuleGeometry args={[.07,.5+(i%2)*.16,4,7]}/><meshStandardMaterial color={i%2?'#5c8068':'#79966e'}/></mesh>)}</group>
}
function Bunny({data,onCapture}:{data:BunnyData;onCapture:()=>void}) {
  const group=useRef<THREE.Group>(null)
  const body=useRef<THREE.Mesh>(null)
  const ears=useRef<THREE.Group>(null)
  const [caught,setCaught]=useState(false)
  const [flee,setFlee]=useState(false)
  const {camera}=useThree()
  const suction=useGame(s=>s.suction)
  const power=useGame(s=>s.power)
  const started=useGame(s=>s.started)
  const ended=useGame(s=>s.ended)
  const position=useRef(new THREE.Vector3(data.x,.25,data.z))
  const velocity=useRef(new THREE.Vector3(Math.sin(data.phase)*.3,0,Math.cos(data.phase)*.3))
  const lastFlee=useRef(false)
  useFrame((state,delta)=>{
    if(!group.current||caught||!started||ended)return
    const dt=Math.min(delta,.04), t=state.clock.elapsedTime+data.phase
    const toBunny=position.current.clone().sub(camera.position)
    const distance=toBunny.length()
    const forward=camera.getWorldDirection(new THREE.Vector3())
    const facing=toBunny.normalize().dot(forward)
    const inSuction=suction&&distance<(power>1?8:6)&&facing>.62
    if(inSuction){
      const target=camera.position.clone().add(forward.multiplyScalar(.8))
      const pull=target.sub(position.current).normalize()
      velocity.current.lerp(pull.multiplyScalar(6.5*power),Math.min(1,dt*4))
      position.current.addScaledVector(velocity.current,dt)
      if(distance<1.35){setCaught(true);onCapture();return}
    } else {
      const playerFlat=new THREE.Vector3(camera.position.x,0,camera.position.z)
      const bunnyFlat=new THREE.Vector3(position.current.x,0,position.current.z)
      const near=bunnyFlat.distanceTo(playerFlat)<4.8
      if(near!==lastFlee.current){lastFlee.current=near;setFlee(near)}
      const wander=new THREE.Vector3(Math.sin(t*.8),0,Math.cos(t*.63)*.55)
      const away=bunnyFlat.sub(playerFlat).normalize()
      velocity.current.lerp(near?away.multiplyScalar(2.5):wander.multiplyScalar(.52),Math.min(1,dt*1.2))
      position.current.addScaledVector(velocity.current,dt)
      position.current.x=THREE.MathUtils.clamp(position.current.x,-7.8,7.8)
      position.current.z=THREE.MathUtils.clamp(position.current.z,-9.6,3.5)
    }
    const hop=Math.max(0,Math.sin(t*7.2+(flee?1:0)))*.17
    group.current.position.set(position.current.x,.18+hop,position.current.z)
    group.current.rotation.y=Math.atan2(velocity.current.x,velocity.current.z)
    group.current.rotation.z=Math.sin(t*3)*.08
    if(body.current)body.current.scale.y=1+Math.sin(t*7.2)*.045
    if(ears.current){ears.current.rotation.x=Math.sin(t*7.2)*.2+(flee?-.3:0);ears.current.rotation.z=Math.sin(t*3.4)*.1}
  })
  if(caught)return <group position={[position.current.x,.3,position.current.z]}><Sparkles count={22} scale={1.4} size={3.2} speed={2} color="#f0d18b"/></group>
  return <group ref={group} position={[data.x,.25,data.z]} scale={data.scale}>
    <mesh ref={body} castShadow><sphereGeometry args={[.36,18,14]}/><meshStandardMaterial color={new THREE.Color().setHSL(data.hue,.2,.72)} roughness={1}/></mesh>
    {Array.from({length:10},(_,i)=><mesh key={i} position={[Math.cos(i*2.4)*.24,.02+(i%3)*.035,Math.sin(i*2.4)*.24]} scale={.48}><dodecahedronGeometry args={[.19,1]}/><meshStandardMaterial color={new THREE.Color().setHSL(data.hue,.18,.78)} roughness={1}/></mesh>)}
    <group ref={ears}>{[-1,1].map(v=><group key={v} position={[v*.15,.31,.01]} rotation={[0,0,v*.18]}><mesh castShadow><capsuleGeometry args={[.075,.3,5,9]}/><meshStandardMaterial color="#c9c0ae" roughness={1}/></mesh><mesh position={[0,.02,.065]}><capsuleGeometry args={[.028,.2,4,7]}/><meshStandardMaterial color="#d59b91" roughness={1}/></mesh></group>)}</group>
    <mesh position={[-.12,-.02,.315]}><sphereGeometry args={[.045,10,8]}/><meshBasicMaterial color="#222827"/></mesh><mesh position={[.12,-.02,.315]}><sphereGeometry args={[.045,10,8]}/><meshBasicMaterial color="#222827"/></mesh>
    <mesh position={[0,-.13,.34]}><sphereGeometry args={[.035,8,8]}/><meshBasicMaterial color="#bd8178"/></mesh>
    {[-1,1].map(v=><mesh key={v} position={[v*.19,-.25,.08]}><sphereGeometry args={[.09,10,8]}/><meshStandardMaterial color="#bdb4a3"/></mesh>)}
    {flee&&<mesh position={[0,.66,0]}><sphereGeometry args={[.045,8,8]}/><meshBasicMaterial color="#e8b76d"/></mesh>}
  </group>
}
function Vacuum(){const suction=useGame(s=>s.suction);const upgrade=useGame(s=>s.upgrade);const group=useRef<THREE.Group>(null);useFrame((state,dt)=>{if(group.current){group.current.rotation.z=THREE.MathUtils.damp(group.current.rotation.z,suction?-.12:0,9,dt);group.current.position.y=-.48+Math.sin(state.clock.elapsedTime*(suction?18:4))*(suction?.035:.012)}});return <group ref={group} position={[.58,-.48,-1.05]} rotation={[.04,-.12,0]}><mesh rotation={[.18,0,-.1]} castShadow><capsuleGeometry args={[.18,.7,6,12]}/><meshStandardMaterial color="#c34e40" roughness={.35} metalness={.18}/></mesh><mesh position={[.02,-.39,.02]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[.16,.17,.25,16]}/><meshStandardMaterial color="#262d2d" metalness={.65}/></mesh><mesh position={[.02,-.54,.02]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[upgrade?.19:.15,.035,8,20]}/><meshStandardMaterial color="#d7b56b" metalness={.75}/></mesh><mesh position={[-.17,.18,0]} rotation={[0,0,-.28]}><capsuleGeometry args={[.065,.32,4,10]}/><meshStandardMaterial color="#232b2b"/></mesh>{suction&&<Sparkles count={24} scale={[.8,1.1,.8]} size={2.5} speed={3} color="#e7c47c"/>}</group>}
function Office(){return <group>
  <mesh receiveShadow rotation={[-Math.PI/2,0,0]} position={[0,-.06,0]}><planeGeometry args={[20,25]}/><meshStandardMaterial color="#777967" roughness={.96}/></mesh>
  {Array.from({length:10},(_,i)=><mesh key={i} position={[-8.8+(i%5)*4.4,-.025,-9+Math.floor(i/5)*17]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[4.3,8.3]}/><meshStandardMaterial color={i%2?'#777c6c':'#858775'}/></mesh>)}
  <mesh position={[0,4.5,-12.2]}><boxGeometry args={[20,9,.35]}/><meshStandardMaterial color="#2c3c3e"/></mesh><mesh position={[-9.9,4.5,0]}><boxGeometry args={[.35,9,25]}/><meshStandardMaterial color="#344346"/></mesh><mesh position={[9.9,4.5,0]}><boxGeometry args={[.35,9,25]}/><meshStandardMaterial color="#344346"/></mesh>
  {[-7,-3.5,0,3.5,7].map(x=><group key={x}><mesh position={[x,7.9,-12]}><boxGeometry args={[2.5,1.8,.08]}/><meshStandardMaterial color="#b28a62"/></mesh><mesh position={[x,7.9,-11.94]}><planeGeometry args={[2.25,1.55]}/><meshBasicMaterial color="#536e68"/></mesh><mesh position={[x,8.8,0]}><boxGeometry args={[.08,.08,23]}/><meshStandardMaterial color="#b59a6c"/></mesh><mesh position={[x,8.55,0]}><boxGeometry args={[1.1,.06,1.1]}/><meshStandardMaterial color="#e1c78d" emissive="#c39d5b" emissiveIntensity={.3}/></mesh><pointLight position={[x,8.2,0]} color="#f1d8a7" intensity={.65} distance={8}/></group>)}
  <Desk position={[-5.7,0,-7]} lamp/><Desk position={[-1.8,0,-8]} rotation={-.06}/><Desk position={[3,0,-7.2]} lamp/><Desk position={[6.7,0,-6.5]}/><Desk position={[-6.7,0,-1.8]} rotation={Math.PI}/><Desk position={[6.4,0,-1.8]} rotation={Math.PI} lamp/>
  <Plant position={[-8.1,0,-10]}/><Plant position={[8,0,-10]}/><Plant position={[-8.1,0,2.7]}/><Plant position={[8.1,0,3]}/>
</group>}
export default function World(){const capture=useGame(s=>s.capture);const bunnies=useMemo<BunnyData[]>(()=>Array.from({length:9},(_,id)=>({id,x:[-5.8,4.8,-2.5,6.2,0,-6.4,2.5,-.8,5.5][id],z:[-5.2,-6.7,-3.8,-9,-8.8,-1.8,-5.4,-2.2,-9.8][id],scale:.8+(id%3)*.12,hue:[.12,.07,.19,.09][id%4],phase:id*1.71})),[]);return <><color attach="background" args={['#202e30']}/><fog attach="fog" args={['#202e30',15,34]}/><ambientLight intensity={1.05} color="#d5d7c6"/><directionalLight position={[-5,10,7]} intensity={2.2} color="#f5d9a8" castShadow shadow-mapSize={[1024,1024]}/><Office/>{bunnies.map(b=><Bunny key={b.id} data={b} onCapture={()=>capture(b.id%3===0?50:0)}/>)}<Vacuum/></>}
