/**
 * Subtle line from snake head to food position.
 * Helps players locate food in 3D space.
 */
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GameState } from '../types';

export default function FoodIndicator({ gameState }: { gameState: GameState }) {
  const ref = useRef<THREE.Mesh>(null);
  const head = gameState.snake[0];
  const food = gameState.food;
  const smoothHeadPos = useRef(new THREE.Vector3(head.x, head.y, head.z));
  // Reusable temp objects to avoid per-frame allocation
  const _lerpTarget = useRef(new THREE.Vector3());
  const _mid = useRef(new THREE.Vector3());
  const _end = useRef(new THREE.Vector3());
  const _dir = useRef(new THREE.Vector3());
  const _quat = useRef(new THREE.Quaternion());
  const _up = useRef(new THREE.Vector3(0, 1, 0));

  useFrame((_, delta) => {
    if (ref.current) {
      const lerpSpeed = 1 - Math.pow(0.0001, delta);
      _lerpTarget.current.set(head.x, head.y, head.z);
      smoothHeadPos.current.lerp(_lerpTarget.current, lerpSpeed);

      _mid.current.set(
        (smoothHeadPos.current.x + food.x) / 2,
        (smoothHeadPos.current.y + food.y) / 2,
        (smoothHeadPos.current.z + food.z) / 2,
      );
      _end.current.set(food.x, food.y, food.z);
      const dist = smoothHeadPos.current.distanceTo(_end.current);
      if (dist < 0.01) return;
      _dir.current.subVectors(_end.current, smoothHeadPos.current).normalize();
      _quat.current.setFromUnitVectors(_up.current, _dir.current);

      ref.current.position.copy(_mid.current);
      ref.current.quaternion.copy(_quat.current);
      ref.current.scale.set(1, dist, 1);
    }
  });

  return (
    <mesh ref={ref}>
      <cylinderGeometry args={[0.015, 0.015, 1, 4]} />
      <meshBasicMaterial color="#aaaaaa" transparent opacity={0.12} />
    </mesh>
  );
}
