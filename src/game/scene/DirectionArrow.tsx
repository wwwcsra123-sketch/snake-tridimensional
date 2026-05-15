/**
 * Direction arrow indicator that floats above the snake head.
 * Shows which direction the snake is currently moving with smooth rotation transitions.
 * Neon magenta metallic style with holographic/X-ray rendering for visibility.
 *
 * Visual contact response:
 * When the arrow gets too close to the snake body, it becomes more muted/opaco
 * instead of disappearing — less neon, less emissive, less glow.
 */
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GameState } from '../types';

// Same hue at full and faded states — just lighter/softer versions
const CONE_COLOR = new THREE.Color('#ff22dd');
const CONE_COLOR_GHOST = new THREE.Color('#ff55e8');
const CONE_EMISSIVE = new THREE.Color('#ff00cc');
const CONE_EMISSIVE_GHOST = new THREE.Color('#ff33dd');

const SHAFT_COLOR = new THREE.Color('#dd11bb');
const SHAFT_COLOR_GHOST = new THREE.Color('#ee44cc');
const SHAFT_EMISSIVE = new THREE.Color('#cc00aa');
const SHAFT_EMISSIVE_GHOST = new THREE.Color('#dd33bb');

export default function DirectionArrow({ gameState }: { gameState: GameState }) {
  const arrowRef = useRef<THREE.Group>(null);
  const coneRef = useRef<THREE.Mesh>(null);
  const shaftRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const outerGlowRef = useRef<THREE.Mesh>(null);
  const wireRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const head = gameState.snake[0];
  const smoothPos = useRef(new THREE.Vector3(head.x, head.y, head.z));
  const smoothQuat = useRef(new THREE.Quaternion());
  const contactMixRef = useRef(0);

  const _lerpTarget = useRef(new THREE.Vector3());
  const _targetQuat = useRef(new THREE.Quaternion());
  const _targetEuler = useRef(new THREE.Euler());
  const _coneWorld = useRef(new THREE.Vector3());
  const _shaftWorld = useRef(new THREE.Vector3());
  const _bodyWorld = useRef(new THREE.Vector3());

  const directionRotation = useMemo(() => {
    switch (gameState.direction) {
      case 'RIGHT': return [0, 0, -Math.PI / 2];
      case 'LEFT': return [0, 0, Math.PI / 2];
      case 'UP': return [0, 0, 0];
      case 'DOWN': return [Math.PI, 0, 0];
      case 'FORWARD': return [-Math.PI / 2, 0, 0];
      case 'BACKWARD': return [Math.PI / 2, 0, 0];
    }
  }, [gameState.direction]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    if (arrowRef.current) {
      const lerpSpeed = 1 - Math.pow(0.0001, delta);
      _lerpTarget.current.set(head.x, head.y, head.z);
      smoothPos.current.lerp(_lerpTarget.current, lerpSpeed);
      arrowRef.current.position.copy(smoothPos.current);

      _targetEuler.current.set(directionRotation[0], directionRotation[1], directionRotation[2]);
      _targetQuat.current.setFromEuler(_targetEuler.current);
      smoothQuat.current.slerp(_targetQuat.current, lerpSpeed);
      arrowRef.current.quaternion.copy(smoothQuat.current);
    }

    // Detect visual contact with body segments
    let minDist = Infinity;
    if (coneRef.current && shaftRef.current) {
      coneRef.current.getWorldPosition(_coneWorld.current);
      shaftRef.current.getWorldPosition(_shaftWorld.current);

      for (let i = 2; i < gameState.snake.length; i++) {
        const seg = gameState.snake[i];
        _bodyWorld.current.set(seg.x, seg.y, seg.z);
        minDist = Math.min(
          minDist,
          _bodyWorld.current.distanceTo(_coneWorld.current),
          _bodyWorld.current.distanceTo(_shaftWorld.current),
        );
      }
    }

    const targetContactMix = Number.isFinite(minDist)
      ? 1 - THREE.MathUtils.clamp((minDist - 0.52) / (0.95 - 0.52), 0, 1)
      : 0;

    const contactLerp = 1 - Math.pow(0.002, delta);
    contactMixRef.current += (targetContactMix - contactMixRef.current) * contactLerp;
    const contactMix = contactMixRef.current;

    const pulse = 0.85 + Math.sin(t * 6) * 0.15;
    const breathe = 1 + Math.sin(t * 4) * 0.08;

    // Ghost factor: 0 = solid arrow, 1 = fully ghosted (body shows through)
    const ghost = contactMix;

    if (coneRef.current) {
      const mat = coneRef.current.material as THREE.MeshStandardMaterial;
      mat.color.copy(CONE_COLOR).lerp(CONE_COLOR_GHOST, ghost);
      mat.emissive.copy(CONE_EMISSIVE).lerp(CONE_EMISSIVE_GHOST, ghost);
      mat.emissiveIntensity = 1.8 * pulse * (1 - ghost * 0.55);
      mat.opacity = 0.72 - ghost * 0.48;
      coneRef.current.scale.setScalar(0.96 * breathe);
    }

    if (shaftRef.current) {
      const mat = shaftRef.current.material as THREE.MeshStandardMaterial;
      mat.color.copy(SHAFT_COLOR).lerp(SHAFT_COLOR_GHOST, ghost);
      mat.emissive.copy(SHAFT_EMISSIVE).lerp(SHAFT_EMISSIVE_GHOST, ghost);
      mat.emissiveIntensity = 1.2 * pulse * (1 - ghost * 0.55);
      mat.opacity = 0.6 - ghost * 0.38;
    }

    if (glowRef.current) {
      const mat = glowRef.current.material as THREE.MeshBasicMaterial;
      glowRef.current.scale.setScalar(1.1 + Math.sin(t * 5) * 0.15);
      mat.opacity = (0.18 + Math.sin(t * 6) * 0.08) * (1 - ghost * 0.7);
    }

    if (outerGlowRef.current) {
      const mat = outerGlowRef.current.material as THREE.MeshBasicMaterial;
      outerGlowRef.current.scale.setScalar(1.4 + Math.sin(t * 3) * 0.2);
      mat.opacity = (0.06 + Math.sin(t * 4) * 0.04) * (1 - ghost * 0.8);
    }

    if (wireRef.current) {
      const mat = wireRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (0.25 + Math.sin(t * 5) * 0.05) * (1 - ghost * 0.5);
    }

    if (lightRef.current) {
      lightRef.current.intensity = (2 + Math.sin(t * 6) * 0.25) * (1 - ghost * 0.6);
    }
  });

  return (
    <group ref={arrowRef} renderOrder={1000}>
      {/* Outer glow halo */}
      <mesh ref={outerGlowRef} position={[0, 1.07, 0]} renderOrder={1000}>
        <sphereGeometry args={[0.385, 12, 12]} />
        <meshBasicMaterial
          color="#ff00ff"
          transparent
          opacity={0.06}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          depthTest={false}
        />
      </mesh>

      {/* Inner glow sphere */}
      <mesh ref={glowRef} position={[0, 1.07, 0]} renderOrder={1001}>
        <sphereGeometry args={[0.245, 12, 12]} />
        <meshBasicMaterial
          color="#ff44ff"
          transparent
          opacity={0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          depthTest={false}
        />
      </mesh>

      {/* Arrow cone head */}
      <mesh ref={coneRef} position={[0, 1.18, 0]} renderOrder={1002}>
        <coneGeometry args={[0.162, 0.4, 8]} />
        <meshStandardMaterial
          color="#ff22dd"
          emissive="#ff00cc"
          emissiveIntensity={1.8}
          metalness={0.85}
          roughness={0.1}
          transparent
          opacity={0.72}
          depthWrite={false}
          depthTest={false}
        />
      </mesh>

      {/* Arrow shaft */}
      <mesh ref={shaftRef} position={[0, 0.9, 0]} renderOrder={1001}>
        <cylinderGeometry args={[0.045, 0.045, 0.385, 6]} />
        <meshStandardMaterial
          color="#dd11bb"
          emissive="#cc00aa"
          emissiveIntensity={1.2}
          metalness={0.8}
          roughness={0.15}
          transparent
          opacity={0.6}
          depthWrite={false}
          depthTest={false}
        />
      </mesh>

      {/* Wireframe overlay for extra edge definition */}
      <mesh ref={wireRef} position={[0, 1.18, 0]} renderOrder={1003}>
        <coneGeometry args={[0.182, 0.42, 8]} />
        <meshBasicMaterial
          color="#ff88ff"
          wireframe
          transparent
          opacity={0.25}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          depthTest={false}
        />
      </mesh>

      {/* Point light for neon glow cast */}
      <pointLight
        ref={lightRef}
        color="#ff33dd"
        intensity={2}
        distance={3.5}
        position={[0, 1.07, 0]}
      />
    </group>
  );
}
