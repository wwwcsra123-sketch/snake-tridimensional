export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'FORWARD' | 'BACKWARD';

export type GamepadType = 'ps' | 'xbox' | 'nintendo' | 'generic';

export interface GameState {
  snake: Vec3[];
  direction: Direction;
  food: Vec3;
  score: number;
  gameOver: boolean;
  isPaused: boolean;
  speed: number;
  gridSize: number;
}

export const DIRECTION_VECTORS: Record<Direction, Vec3> = {
  UP: { x: 0, y: 1, z: 0 },
  DOWN: { x: 0, y: -1, z: 0 },
  LEFT: { x: -1, y: 0, z: 0 },
  RIGHT: { x: 1, y: 0, z: 0 },
  FORWARD: { x: 0, y: 0, z: -1 },
  BACKWARD: { x: 0, y: 0, z: 1 },
};

export const OPPOSITE_DIRECTIONS: Record<Direction, Direction> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
  FORWARD: 'BACKWARD',
  BACKWARD: 'FORWARD',
};

/**
 * Camera values exposed by gamepad for scene camera control.
 */
export interface CameraValues {
  rx: number;
  ry: number;
  zoom: number;
}

/**
 * Shared gamepad props interface used across App, StartScreen, and GameScreenConnected.
 */
export interface GamepadProps {
  gpState: { connected: boolean; name: string; waiting: boolean; type: GamepadType };
  inputMode: 'dpad' | 'stick';
  setInputMode: (mode: 'dpad' | 'stick') => void;
  startWaiting: () => void;
  disconnect: () => void;
  lastDevice: 'keyboard' | 'gamepad';
  cameraValuesRef: React.RefObject<CameraValues>;
  vibrate: (duration: number, strongMag: number, weakMag: number) => void;
}
