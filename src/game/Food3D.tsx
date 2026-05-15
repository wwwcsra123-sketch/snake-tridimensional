/**
 * 3D Food pickup with rotating core, glow layers, and light rays.
 * Memoized — only re-renders when food position changes (not every game tick).
 */
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Vec3 } from './types';

interface Food3DProps {
  position: Vec3;
}

const Food3D = React.memo(function Food3D({ position }: Food3DProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowInnerRef = useRef<THREE.Mesh>(null);
  const glowOuterRef = useRef<THREE.Mesh>(null);
  const raysRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (meshRef.current) {
      meshRef.current.rotation.x = t * 2;
      meshRef.current.rotation.y = t * 3;
      meshRef.current.rotation.z = t * 1.5;
      meshRef.current.scale.setScalar(0.38 + Math.sin(t * 4) * 0.06);
    }
    if (glowInnerRef.current) {
      glowInnerRef.current.scale.setScalar(0.65 + Math.sin(t * 5) * 0.1);
      (glowInnerRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.25 + Math.sin(t * 4) * 0.1;
    }
    if (glowOuterRef.current) {
      glowOuterRef.current.scale.setScalar(1.0 + Math.sin(t * 2) * 0.2);
      glowOuterRef.current.rotation.y = t * 0.5;
      (glowOuterRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.1 + Math.sin(t * 3) * 0.05;
    }
    if (raysRef.current) {
      raysRef.current.rotation.y = t * 1.2;
      raysRef.current.rotation.x = t * 0.8;
      raysRef.current.scale.setScalar(0.9 + Math.sin(t * 6) * 0.15);
      (raysRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.12 + Math.sin(t * 5) * 0.06;
    }
  });

  return (
    <group position={[position.x, position.y, position.z]}>
      <mesh ref={meshRef}>
        <octahedronGeometry args={[0.4, 0]} />
        <meshStandardMaterial color="#ffee33" emissive="#ffdd00" emissiveIntensity={2} metalness={0.9} roughness={0.05} />
      </mesh>
      <mesh ref={glowInnerRef}>
        <sphereGeometry args={[0.6, 20, 20]} />
        <meshBasicMaterial color="#ffee33" transparent opacity={0.25} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={glowOuterRef}>
        <sphereGeometry args={[1.0, 20, 20]} />
        <meshBasicMaterial color="#cc8800" transparent opacity={0.1} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={raysRef}>
        <icosahedronGeometry args={[0.9, 0]} />
        <meshBasicMaterial color="#ffdd44" transparent opacity={0.12} wireframe blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <pointLight color="#ffdd00" intensity={3} distance={6} />
      <pointLight color="#cc8800" intensity={1.5} distance={3} />
    </group>
  );
}, (prev, next) => {
  // Custom comparison: only re-render if food position actually changed
  return prev.position.x === next.position.x &&
         prev.position.y === next.position.y &&
         prev.position.z === next.position.z;
});

export default Food3D;
