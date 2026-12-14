import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

const stableRandom = (seed: number) => {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43_758.5453;
  return value - Math.floor(value);
};

interface ShapeConfig {
  position: [number, number, number];
  scale: number;
  color: string;
  speed: number;
  kind: 'icosahedron' | 'octahedron' | 'torus';
  wireframe: boolean;
}

const SHAPES: ShapeConfig[] = [
  { position: [-5.4, 2.5, -2.5], scale: 1.05, color: '#4f46e5', speed: 0.45, kind: 'icosahedron', wireframe: true },
  { position: [5.2, 2.2, -3.0], scale: 1.25, color: '#d97706', speed: 0.38, kind: 'torus', wireframe: false },
  { position: [-4.8, -2.6, -1.8], scale: 0.9, color: '#d97706', speed: 0.55, kind: 'octahedron', wireframe: true },
  { position: [4.9, -2.4, -2.2], scale: 1.0, color: '#4f46e5', speed: 0.42, kind: 'icosahedron', wireframe: false },
  { position: [0.4, 3.6, -4.5], scale: 0.85, color: '#059669', speed: 0.5, kind: 'octahedron', wireframe: true },
  { position: [-0.8, -3.4, -4.0], scale: 0.95, color: '#6366f1', speed: 0.35, kind: 'torus', wireframe: true },
];

function FloatingPolyhedron({ shape }: { shape: ShapeConfig }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.x += delta * shape.speed * 0.45;
    meshRef.current.rotation.y += delta * shape.speed * 0.65;
  });

  return (
    <Float speed={1.4} rotationIntensity={0.4} floatIntensity={0.9}>
      <mesh ref={meshRef} position={shape.position} scale={shape.scale}>
        {shape.kind === 'icosahedron' && <icosahedronGeometry args={[1, 0]} />}
        {shape.kind === 'octahedron' && <octahedronGeometry args={[1, 0]} />}
        {shape.kind === 'torus' && <torusGeometry args={[0.85, 0.24, 16, 48]} />}
        <meshStandardMaterial
          color={shape.color}
          wireframe={shape.wireframe}
          transparent
          opacity={shape.wireframe ? 0.38 : 0.18}
          roughness={0.35}
          metalness={0.25}
        />
      </mesh>
    </Float>
  );
}

function ConstellationParticles() {
  const pointsRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const count = 180;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (stableRandom(i * 3 + 1) - 0.5) * 22;
      arr[i * 3 + 1] = (stableRandom(i * 3 + 2) - 0.5) * 14;
      arr[i * 3 + 2] = (stableRandom(i * 3 + 3) - 0.5) * 10 - 2;
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.025;
      pointsRef.current.rotation.x += delta * 0.01;
    }
    // Smooth cursor-parallax camera motion
    const targetX = state.pointer.x * 0.65;
    const targetY = state.pointer.y * 0.45;
    state.camera.position.x += (targetX - state.camera.position.x) * 0.04;
    state.camera.position.y += (targetY - state.camera.position.y) * 0.04;
    state.camera.lookAt(0, 0, 0);
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.075}
        color="#6366f1"
        transparent
        opacity={0.45}
        sizeAttenuation
      />
    </points>
  );
}

export const AuthBackground = () => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 7.5], fov: 50 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true }}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.9} />
        <directionalLight position={[6, 8, 6]} intensity={1.2} color="#fffbeb" />
        <directionalLight position={[-6, -4, 4]} intensity={0.7} color="#c7d2fe" />
        <ConstellationParticles />
        {SHAPES.map((shape, idx) => (
          <FloatingPolyhedron key={idx} shape={shape} />
        ))}
      </Canvas>
    </div>
  );
};

export default AuthBackground;
