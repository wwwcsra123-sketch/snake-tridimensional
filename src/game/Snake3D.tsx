/**
 * 3D Snake renderer with segments, connectors, and trail effects.
 * 
 * Performance optimizations:
 * - Shared geometries via useMemo (body segments reuse same box/icosahedron)
 * - Pre-allocated temp vectors to avoid GC pressure in useFrame
 * - React.memo on SnakeSegment and SnakeConnector to prevent unnecessary re-renders
 * - Memoized connector array to avoid .slice() creating new arrays each render
 */
import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Vec3 } from './types';

interface Snake3DProps {
  segments: Vec3[];
}

// ── Reusable temporary objects (avoid GC pressure in useFrame) ──
const _tempQuat = new THREE.Quaternion();
const _upVec = new THREE.Vector3(0, 1, 0);
const _forwardVec = new THREE.Vector3(0, 0, 1);

// ── Shared geometries (created once, reused by all segments) ──
const HEAD_GEOMETRY = new THREE.IcosahedronGeometry(0.88 * 0.6, 1);
const HEAD_GLOW_GEOMETRY = new THREE.SphereGeometry(0.55, 16, 16);
const TRAIL_GEOMETRY = new THREE.SphereGeometry(0.5, 8, 8);
const EYE_GEOMETRY = new THREE.SphereGeometry(0.055, 10, 10);

/**
 * Calculate organic wave offset for body segments.
 */
function getWaveOffset(out: THREE.Vector3, time: number, index: number, total: number, isHead: boolean) {
  if (isHead || total < 3) {
    return out.set(0, 0, 0);
  }
  const normalized = index / Math.max(total - 1, 1);
  const amplitude = 0.04 + normalized * 0.06;
  const phase = time * 4.5 - index * 1.1;
  return out.set(
    Math.sin(phase) * amplitude * 0.45,
    Math.cos(phase * 1.08 + 0.6) * amplitude * 0.25,
    Math.sin(phase * 0.82 + 1.2) * amplitude * 0.45,
  );
}

function getSegmentScale(index: number, total: number, isHead: boolean): number {
  if (isHead) return 0.88;
  const t = index / Math.max(total - 1, 1);
  return 0.82 - Math.pow(t, 1.55) * 0.34;
}

function getSegmentColor(index: number, total: number, isHead: boolean): string {
  if (isHead) return '#00ffaa';
  const t = index / Math.max(total - 1, 1);
  const r = Math.floor(0 + t * 10);
  const g = Math.floor(255 - t * 100);
  const b = Math.floor(170 - t * 60);
  return `rgb(${r},${g},${b})`;
}

// Shared visual positions array so connectors can read segment positions
const segmentVisualPositions: THREE.Vector3[] = [];

/**
 * Individual snake segment with smooth position interpolation and head orientation.
 * Memoized — position changes are handled imperatively via useFrame, not React re-renders.
 */
const SnakeSegment = React.memo(function SnakeSegment({
  position,
  nextPosition,
  index,
  total,
}: {
  position: Vec3;
  nextPosition?: Vec3;
  index: number;
  total: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const poseRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const eyeGlowRef = useRef<THREE.PointLight>(null);
  const isHead = index === 0;
  const t = index / Math.max(total - 1, 1);

  const smoothPos = useRef(new THREE.Vector3(position.x, position.y, position.z));
  const smoothQuat = useRef(new THREE.Quaternion());
  const lastTargetDir = useRef(new THREE.Vector3(0, 0, 1));
  const turnPulse = useRef(0);

  // Per-segment reusable temp vectors
  const _segTarget = useRef(new THREE.Vector3());
  const _segDir = useRef(new THREE.Vector3());
  const _segWave = useRef(new THREE.Vector3());

  const color = useMemo(() => getSegmentColor(index, total, isHead), [index, total, isHead]);
  const scale = getSegmentScale(index, total, isHead);

  // Pre-compute body geometry for this segment's scale (shared across renders)
  const bodyGeometry = useMemo(() => {
    if (isHead) return null; // head uses shared HEAD_GEOMETRY
    return new THREE.BoxGeometry(scale, scale, scale);
  }, [scale, isHead]);

  const wireGeometry = useMemo(() => {
    if (isHead) return null;
    return new THREE.BoxGeometry(scale * 1.01, scale * 1.01, scale * 1.01);
  }, [scale, isHead]);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;

    const segmentDelay = isHead ? 0.00002 : 0.00006 + t * t * 0.0004;
    const lerpSpeed = 1 - Math.pow(segmentDelay, delta);
    _segTarget.current.set(position.x, position.y, position.z);
    smoothPos.current.lerp(_segTarget.current, lerpSpeed);

    getWaveOffset(_segWave.current, time, index, total, isHead);
    const visualX = smoothPos.current.x + _segWave.current.x;
    const visualY = smoothPos.current.y + _segWave.current.y;
    const visualZ = smoothPos.current.z + _segWave.current.z;

    if (!segmentVisualPositions[index]) {
      segmentVisualPositions[index] = new THREE.Vector3();
    }
    segmentVisualPositions[index].set(visualX, visualY, visualZ);

    if (groupRef.current) {
      groupRef.current.position.set(visualX, visualY, visualZ);
    }

    if (isHead && poseRef.current) {
      _segDir.current.set(0, 0, 1);
      if (nextPosition) {
        _segDir.current.set(
          position.x - nextPosition.x,
          position.y - nextPosition.y,
          position.z - nextPosition.z,
        );
        if (_segDir.current.lengthSq() > 0.0001) {
          _segDir.current.normalize();
        }
      }

      const alignment = THREE.MathUtils.clamp(lastTargetDir.current.dot(_segDir.current), -1, 1);
      if (alignment < 0.98) {
        turnPulse.current = Math.max(turnPulse.current, (1 - alignment) * 1.35);
      }
      lastTargetDir.current.copy(_segDir.current);

      _tempQuat.setFromUnitVectors(_forwardVec, _segDir.current);
      const rotSpeed = 1 - Math.pow(0.00008, delta);
      smoothQuat.current.slerp(_tempQuat, rotSpeed);
      poseRef.current.quaternion.copy(smoothQuat.current);

      turnPulse.current = Math.max(0, turnPulse.current - delta * 2.4);
      const tp = turnPulse.current;
      poseRef.current.scale.set(1 + tp * 0.16, 1 - tp * 0.08, 1 + tp * 0.26);

      if (meshRef.current) {
        meshRef.current.rotation.x = Math.sin(time * 4) * 0.05 + tp * 0.08;
        meshRef.current.rotation.y = Math.sin(time * 3.3) * 0.05;
        meshRef.current.rotation.z = Math.sin(time * 2.7) * 0.03;
      }

      if (glowRef.current) {
        glowRef.current.scale.setScalar(1 + Math.sin(time * 5) * 0.1 + tp * 0.18);
      }

      if (eyeGlowRef.current) {
        eyeGlowRef.current.intensity = 0.8 + Math.sin(time * 6) * 0.08 + tp * 0.9;
      }
    }

    if (!isHead && meshRef.current) {
      const wobble = 1 + Math.sin(time * 5.2 - index * 0.7) * 0.04 * (1 - t * 0.3);
      meshRef.current.scale.setScalar(wobble);
    }
  });

  const tailCurve = Math.pow(t, 1.55);
  const isTail = index >= total - 2;
  const showFin = !isHead && !isTail && index % 2 === 1;
  const finHeight = (0.18 - tailCurve * 0.08) * scale;
  const showPlates = !isHead && !isTail && index % 3 === 0;
  const plateSize = scale * 0.22;

  return (
    <group ref={groupRef}>
      <group ref={poseRef}>
        {/* Main body segment — head uses shared geometry, body uses per-scale geometry */}
        <mesh ref={meshRef} geometry={isHead ? HEAD_GEOMETRY : (bodyGeometry ?? undefined)}>
          <meshStandardMaterial
            color={color} emissive={color}
            emissiveIntensity={isHead ? 1.05 : 0.42 - t * 0.22}
            metalness={0.2} roughness={0.3}
            transparent opacity={isHead ? 1 : 1 - tailCurve * 0.4}
          />
        </mesh>

        {/* Wireframe overlay */}
        {!isHead && wireGeometry && (
          <mesh geometry={wireGeometry}>
            <meshBasicMaterial color={color} wireframe transparent opacity={0.12 - tailCurve * 0.06} />
          </mesh>
        )}

        {/* Dorsal fin */}
        {showFin && (
          <mesh position={[0, scale * 0.5 + finHeight * 0.45, 0]}>
            <coneGeometry args={[0.04, finHeight, 3]} />
            <meshStandardMaterial
              color={color} emissive={color} emissiveIntensity={0.5}
              metalness={0.3} roughness={0.25} transparent opacity={0.7 - tailCurve * 0.25}
            />
          </mesh>
        )}

        {/* Side plates */}
        {showPlates && (
          <>
            <mesh position={[scale * 0.5 + plateSize * 0.3, 0, 0]} rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[plateSize, plateSize, plateSize * 0.35]} />
              <meshStandardMaterial
                color={color} emissive={color} emissiveIntensity={0.35}
                metalness={0.4} roughness={0.3} transparent opacity={0.55 - tailCurve * 0.2}
              />
            </mesh>
            <mesh position={[-scale * 0.5 - plateSize * 0.3, 0, 0]} rotation={[0, 0, -Math.PI / 4]}>
              <boxGeometry args={[plateSize, plateSize, plateSize * 0.35]} />
              <meshStandardMaterial
                color={color} emissive={color} emissiveIntensity={0.35}
                metalness={0.4} roughness={0.3} transparent opacity={0.55 - tailCurve * 0.2}
              />
            </mesh>
          </>
        )}

        {isHead && (
          <>
            <mesh ref={glowRef} geometry={HEAD_GLOW_GEOMETRY}>
              <meshStandardMaterial color="#00ffaa" emissive="#00ffaa" emissiveIntensity={0.4} transparent opacity={0.15} />
            </mesh>
            <mesh position={[0, 0.32, -0.02]} rotation={[0.15, 0, 0]}>
              <coneGeometry args={[0.06, 0.22, 4]} />
              <meshStandardMaterial color="#7dfff0" emissive="#30ffd9" emissiveIntensity={1.1} metalness={0.3} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.28, -0.14]} rotation={[0.3, 0, 0]}>
              <coneGeometry args={[0.045, 0.16, 4]} />
              <meshStandardMaterial color="#5df0d8" emissive="#25e8c0" emissiveIntensity={0.8} metalness={0.3} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0, 0.28]} rotation={[-Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.085, 0.2, 5]} />
              <meshStandardMaterial color="#7dfff0" emissive="#30ffd9" emissiveIntensity={0.9} metalness={0.25} roughness={0.2} />
            </mesh>
            <mesh position={[-0.12, 0.08, 0.22]} geometry={EYE_GEOMETRY}>
              <meshStandardMaterial color="#f2ffff" emissive="#9ffff6" emissiveIntensity={2.2} metalness={0.2} roughness={0.15} />
            </mesh>
            <mesh position={[0.12, 0.08, 0.22]} geometry={EYE_GEOMETRY}>
              <meshStandardMaterial color="#f2ffff" emissive="#9ffff6" emissiveIntensity={2.2} metalness={0.2} roughness={0.15} />
            </mesh>
            <pointLight ref={eyeGlowRef} color="#9ffff6" intensity={0.8} distance={1.4} position={[0, 0.08, 0.24]} />
          </>
        )}
      </group>
      {isHead && <pointLight color="#00ffaa" intensity={1.5} distance={3} />}
    </group>
  );
});

/**
 * Cylindrical connector between adjacent segments.
 * Memoized — visual updates happen imperatively in useFrame.
 */
const SnakeConnector = React.memo(function SnakeConnector({ index, total }: { index: number; total: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const t = index / Math.max(total - 1, 1);

  const color = useMemo(() => getSegmentColor(index, total, false), [index, total]);
  const tailCurve = Math.pow(t, 1.45);
  const radius = 0.155 - tailCurve * 0.08;

  // Per-connector reusable vectors
  const _connDir = useRef(new THREE.Vector3());
  const _connMid = useRef(new THREE.Vector3());
  const _connQuat = useRef(new THREE.Quaternion());

  // Scaled connector geometry
  const connGeometry = useMemo(
    () => new THREE.CylinderGeometry(radius, radius, 1, 6),
    [radius],
  );

  useFrame(() => {
    if (!ref.current) return;
    const a = segmentVisualPositions[index];
    const b = segmentVisualPositions[index + 1];
    if (!a || !b) return;

    _connDir.current.subVectors(b, a);
    const length = _connDir.current.length();
    if (length < 0.01) return;

    const segScaleA = getSegmentScale(index, total, index === 0) * (index === 0 ? 0.42 : 0.5);
    const segScaleB = getSegmentScale(index + 1, total, false) * 0.5;
    const gapLength = Math.max(0.05, length - segScaleA - segScaleB);

    _connDir.current.normalize();
    _connQuat.current.setFromUnitVectors(_upVec, _connDir.current);
    _connMid.current.copy(_connDir.current).multiplyScalar(segScaleA + gapLength * 0.5).add(a);

    ref.current.position.copy(_connMid.current);
    ref.current.quaternion.copy(_connQuat.current);
    ref.current.scale.set(1, gapLength, 1);
  });

  return (
    <mesh ref={ref} geometry={connGeometry}>
      <meshStandardMaterial
        color={color} emissive={color}
        emissiveIntensity={0.26 - tailCurve * 0.14}
        metalness={0.15} roughness={0.45}
        transparent opacity={0.8 - tailCurve * 0.28}
      />
    </mesh>
  );
});

const TRAIL_COUNT = 5;

function SnakeTrail({ segments }: { segments: Vec3[] }) {
  const trailRefs = useRef<(THREE.Mesh | null)[]>([]);
  const history = useRef<THREE.Vector3[]>([]);
  const smoothHead = useRef(new THREE.Vector3(segments[0].x, segments[0].y, segments[0].z));
  const frameCounter = useRef(0);
  const _trailTarget = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    const head = segments[0];
    const lerpSpeed = 1 - Math.pow(0.00002, delta);
    _trailTarget.current.set(head.x, head.y, head.z);
    smoothHead.current.lerp(_trailTarget.current, lerpSpeed);

    frameCounter.current++;
    if (frameCounter.current % 3 === 0) {
      history.current.unshift(smoothHead.current.clone());
      if (history.current.length > TRAIL_COUNT * 3) {
        history.current.length = TRAIL_COUNT * 3;
      }
    }

    for (let i = 0; i < TRAIL_COUNT; i++) {
      const mesh = trailRefs.current[i];
      if (!mesh) continue;
      const histIndex = (i + 1) * 3;
      if (histIndex < history.current.length) {
        mesh.position.copy(history.current[histIndex]);
        mesh.visible = true;
        (mesh.material as THREE.MeshBasicMaterial).opacity = (1 - (i + 1) / (TRAIL_COUNT + 1)) * 0.12;
        mesh.scale.setScalar(Math.max(0.1, 0.4 - i * 0.04));
      } else {
        mesh.visible = false;
      }
    }
  });

  return (
    <>
      {Array.from({ length: TRAIL_COUNT }).map((_, i) => (
        <mesh
          key={`trail-${i}`}
          ref={(el) => { trailRefs.current[i] = el; }}
          visible={false}
          geometry={TRAIL_GEOMETRY}
        >
          <meshBasicMaterial color="#00ffaa" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}

export default function Snake3D({ segments }: Snake3DProps) {
  segmentVisualPositions.length = segments.length;

  // Memoize connector count to avoid .slice() creating new array each render
  const connectorCount = segments.length - 1;

  return (
    <group>
      <SnakeTrail segments={segments} />
      {segments.map((seg, i) => (
        <SnakeSegment
          key={`segment-${i}`}
          position={seg}
          nextPosition={segments[i + 1]}
          index={i}
          total={segments.length}
        />
      ))}
      {Array.from({ length: connectorCount }).map((_, i) => (
        <SnakeConnector key={`connector-${i}`} index={i} total={segments.length} />
      ))}
    </group>
  );
}
