import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { palette } from '../palette.js';

export type GlobePhase = 'idle' | 'mixing' | 'drawing';

interface Props {
  phase: GlobePhase;
  /** Se llama una vez, cuando el papelito elegido ya salió de la esfera. */
  onDrawn: () => void;
}

// Los demás papelitos en tonos del tema; el elegido es el único dorado.
const PAPER_COLORS = [palette.cranberry.DEFAULT, palette.pine.DEFAULT, palette.cranberry.soft, palette.pine.soft, '#FFFFFF'];
/** Cuánto tarda el papelito elegido en llegar al frente antes de desdoblarse (s). */
export const DRAW_SECONDS = 0.85;
const PAPER_COUNT = 42;
const SNOW_COUNT = 160;
const GLASS_RADIUS = 1.5;
const GLASS_Y = 0.3;

interface Slip {
  angle: number;
  radius: number;
  speed: number;
  phase: number;
  tumble: THREE.Vector3;
  restY: number;
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

// Una geometría y un material por color, compartidos por los 42 papelitos.
const slipGeometry = new THREE.PlaneGeometry(0.3, 0.19);
const materials = PAPER_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.85 }));
const chosenMaterial = new THREE.MeshStandardMaterial({
  color: '#E6C574', emissive: palette.foil.DEFAULT, emissiveIntensity: 0.55,
  side: THREE.DoubleSide, roughness: 0.35, metalness: 0.35,
});

function Papers({ phase, onDrawn }: Props) {
  const group = useRef<THREE.Group>(null);
  const intensity = useRef(0.15);
  const drawT = useRef(0);
  const fired = useRef(false);

  const slips = useMemo<Slip[]>(
    () =>
      Array.from({ length: PAPER_COUNT }, () => ({
        angle: rand(0, Math.PI * 2),
        radius: rand(0.15, 1.0),
        speed: rand(0.6, 1.4),
        phase: rand(0, Math.PI * 2),
        tumble: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)),
        restY: rand(-0.95, -0.7),
      })),
    [],
  );

  // Hacia la cámara, al centro de la esfera: ahí mismo aparece el papelito desdoblado.
  const target = useMemo(() => new THREE.Vector3(0, 0.05, 3.1), []);
  const bigScale = useMemo(() => new THREE.Vector3(2.4, 2.4, 2.4), []);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const want = phase === 'mixing' ? 1 : phase === 'drawing' ? 0.35 : 0.12;
    intensity.current = THREE.MathUtils.lerp(intensity.current, want, Math.min(1, dt * 2.5));
    const k = intensity.current;

    g.children.forEach((mesh, i) => {
      const s = slips[i];
      const isChosen = i === 0 && phase === 'drawing';
      if (isChosen) {
        drawT.current += dt;
        const ease = Math.min(1, dt * 5.5);
        mesh.position.lerp(target, ease);
        mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, 0, ease);
        mesh.rotation.y = THREE.MathUtils.lerp(mesh.rotation.y, 0, ease);
        mesh.rotation.z = THREE.MathUtils.lerp(mesh.rotation.z, 0, ease);
        mesh.scale.lerp(bigScale, ease);
        if (drawT.current > DRAW_SECONDS && !fired.current) {
          fired.current = true;
          onDrawn();
        }
        return;
      }
      s.angle += dt * s.speed * (0.25 + k * 3.2);
      const swirlY = Math.sin(t * s.speed * 1.6 + s.phase) * 0.85 + 0.1;
      const y = THREE.MathUtils.lerp(s.restY, swirlY, Math.min(1, k * 1.15));
      const r = s.radius * (0.75 + 0.25 * k);
      mesh.position.set(Math.cos(s.angle) * r, THREE.MathUtils.lerp(mesh.position.y || y, y, Math.min(1, dt * 4)), Math.sin(s.angle) * r);
      mesh.rotation.x += s.tumble.x * dt * (0.3 + k * 5);
      mesh.rotation.y += s.tumble.y * dt * (0.3 + k * 5);
      mesh.rotation.z += s.tumble.z * dt * (0.3 + k * 4);
    });
  });

  return (
    <group ref={group} position={[0, GLASS_Y, 0]}>
      {slips.map((_, i) => (
        <mesh key={i} geometry={slipGeometry} material={i === 0 ? chosenMaterial : materials[i % materials.length]} />
      ))}
    </group>
  );
}

function Snow({ phase }: { phase: GlobePhase }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(SNOW_COUNT * 3);
    for (let i = 0; i < SNOW_COUNT; i++) {
      const r = Math.cbrt(Math.random()) * 1.3;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(rand(-1, 1));
      arr[i * 3] = r * Math.sin(ph) * Math.cos(th);
      arr[i * 3 + 1] = r * Math.cos(ph);
      arr[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    return arr;
  }, []);

  useFrame((_, dt) => {
    const pts = ref.current;
    if (!pts) return;
    const pos = pts.geometry.attributes.position as THREE.BufferAttribute;
    const fall = phase === 'mixing' ? 0.9 : 0.18;
    for (let i = 0; i < SNOW_COUNT; i++) {
      let y = pos.getY(i) - dt * fall * (0.5 + (i % 5) * 0.15);
      const x = pos.getX(i);
      const z = pos.getZ(i);
      if (x * x + y * y + z * z > 1.3 * 1.3 && y < 0) y = Math.sqrt(Math.max(0, 1.69 - x * x - z * z));
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
    if (phase === 'mixing') pts.rotation.y += dt * 2;
  });

  return (
    <points ref={ref} position={[0, GLASS_Y, 0]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#FFFFFF" size={0.035} sizeAttenuation transparent opacity={0.9} />
    </points>
  );
}

function Globe({ phase, onDrawn }: Props) {
  const root = useRef<THREE.Group>(null);
  const mixStart = useRef<number | null>(null);
  useFrame((state) => {
    const g = root.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    // Se mece un poco; al mezclar, una sacudida fuerte que se va calmando (como agitarla con la mano).
    if (phase === 'mixing') mixStart.current ??= t;
    else mixStart.current = null;
    const since = mixStart.current === null ? 0 : t - mixStart.current;
    const shake = phase === 'mixing' ? Math.sin(t * 24) * 0.08 * Math.exp(-since * 1.6) : 0;
    g.rotation.z = Math.sin(t * 0.6) * 0.03 + shake;
    g.rotation.y = Math.sin(t * 0.3) * 0.15;
  });

  return (
    <group ref={root}>
      {/* Cristal */}
      <mesh position={[0, GLASS_Y, 0]}>
        <sphereGeometry args={[GLASS_RADIUS, 64, 64]} />
        <meshPhysicalMaterial
          transmission={1}
          thickness={0.2}
          roughness={0}
          ior={1.15}
          clearcoat={1}
          clearcoatRoughness={0}
          envMapIntensity={1.4}
          color="#FFFFFF"
        />
      </mesh>
      <Papers phase={phase} onDrawn={onDrawn} />
      <Snow phase={phase} />
      {/* Montón de nieve en el fondo de la esfera */}
      <mesh position={[0, GLASS_Y - 1.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.04, 48]} />
        <meshStandardMaterial color="#FFFFFF" roughness={1} />
      </mesh>
      {/* Base */}
      <mesh position={[0, -1.32, 0]}>
        <cylinderGeometry args={[1.12, 1.38, 0.62, 64]} />
        <meshStandardMaterial color={palette.pine.DEFAULT} roughness={0.45} metalness={0.1} />
      </mesh>
      <mesh position={[0, -1.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.13, 0.05, 16, 96]} />
        <meshStandardMaterial color={palette.foil.DEFAULT} roughness={0.25} metalness={0.9} />
      </mesh>
      <mesh position={[0, -1.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.38, 0.05, 16, 96]} />
        <meshStandardMaterial color={palette.foil.DEFAULT} roughness={0.25} metalness={0.9} />
      </mesh>
    </group>
  );
}

export default function SnowGlobe(props: Props) {
  return (
    <Canvas
      camera={{ position: [0, 0, 6.3], fov: 38 }}
      dpr={[1, 1.5]}
      // Quieta no gasta batería: solo dibuja de corrido al mezclar y sacar el papelito.
      frameloop={props.phase === 'idle' ? 'demand' : 'always'}
      gl={{ antialias: true, alpha: true }}
      aria-label="Esfera de cristal con papelitos"
      role="img"
    >
      {/* El cristal "ve" este fondo a través; debe ser igual al de la página para verse transparente. */}
      <color attach="background" args={[palette.frost]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} />
      <pointLight position={[-3, 1, 2]} intensity={6} color="#F3D28B" />
      {/* Reflejos del cristal sin descargar nada de internet */}
      <Environment resolution={256}>
        <Lightformer intensity={2.5} position={[0, 4, 2]} scale={[6, 1, 1]} />
        <Lightformer intensity={1.5} position={[-4, 1, -1]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} />
        <Lightformer intensity={1.2} color="#F3D28B" position={[4, 0, 1]} rotation-y={-Math.PI / 2} scale={[3, 3, 1]} />
      </Environment>
      <Globe {...props} />
    </Canvas>
  );
}
