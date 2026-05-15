/**
 * Shadow/projection line from the snake head down to the floor of the arena.
 * Shows X and Z crosshair lines on the floor for spatial awareness.
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GameState } from '../types';

export default function HeadProjection({ gameState }: { gameState: GameState }) {
  const head = gameState.snake[0];
  const half = Math.floor(gameState.gridSize / 2);
  const floorY = -half - 0.5;

  const lineRef = useRef<THREE.Mesh>(null);
  const dotRef = useRef<THREE.Mesh>(null);
  const smoothPos = useRef(new THREE.Vector3(head.x, head.y, head.z));
  const _lerpTarget = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    const lerpSpeed = 1 - Math.pow(0.0001, delta);
    _lerpTarget.current.set(head.x, head.y, head.z);
    smoothPos.current.lerp(_lerpTarget.current, lerpSpeed);
    const sx = smoothPos.current.x;
    const sy = smoothPos.current.y;
    const sz = smoothPos.current.z;

    if (lineRef.current) {
      const height = sy - floorY;
      lineRef.current.position.set(sx, floorY + height / 2, sz);
      lineRef.current.scale.set(1, Math.max(0.01, height), 1);
    }
    if (dotRef.current) {
      dotRef.current.position.set(sx, floorY + 0.02, sz);
    }
  });

  return (
    <>
      {/* Vertical dashed line */}
      <mesh ref={lineRef}>
        <boxGeometry args={[0.03, 1, 0.03]} />
        <meshBasicMaterial color="#00ff88" transparent opacity={0.3} />
      </mesh>
      {/* Floor dot */}
      <mesh ref={dotRef} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.2, 16]} />
        <meshBasicMaterial color="#00ff88" transparent opacity={0.25} side={THREE.DoubleSide} />
      </mesh>
      {/* X projection line on floor */}
      <mesh position={[0, floorY + 0.015, smoothPos.current.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[gameState.gridSize + 1, 0.02]} />
        <meshBasicMaterial color="#ff4466" transparent opacity={0.12} />
      </mesh>
      {/* Z projection line on floor */}
      <mesh position={[smoothPos.current.x, floorY + 0.015, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[gameState.gridSize + 1, 0.02]} />
        <meshBasicMaterial color="#4488ff" transparent opacity={0.12} />
      </mesh>
    </>
  );
}
