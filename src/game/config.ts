/**
 * Centralised game configuration.
 * Update values here to adjust game behaviour across the entire application.
 */

// Grid and arena
export const GRID_SIZE = 15;

// Snake speed and difficulty
export const INITIAL_SPEED = 450; // milliseconds per tick
export const SPEED_INCREMENT = 4; // ms to decrease per food eaten
export const MIN_SPEED = 120; // fastest speed (ms)

// Input timing
export const INPUT_WINDOW_RATIO = 0.94; // % of tick where first input commits; after this, inputs go to next-tick buffer

// Gamepad button mapping (standard Gamepad API)
export const BUTTON = {
  CROSS: 0,
  CIRCLE: 1,
  TRIANGLE: 3,
  L1: 4,
  R1: 5,
  L2: 6,
  R2: 7,
  SELECT: 8,
  OPTIONS: 9, // Start / Options / Menu
  DPAD_UP: 12,
  DPAD_DOWN: 13,
  DPAD_LEFT: 14,
  DPAD_RIGHT: 15,
} as const;

// Alternative mappings for different controllers
export const BUTTON_MAPPINGS = {
  standard: BUTTON, // PlayStation style
  xbox: {
    CROSS: 0, // A
    CIRCLE: 1, // B
    TRIANGLE: 3, // Y
    L1: 4,
    R1: 5,
    L2: 6,
    R2: 7,
    SELECT: 8,
    OPTIONS: 9, // Menu
    DPAD_UP: 12,
    DPAD_DOWN: 13,
    DPAD_LEFT: 14,
    DPAD_RIGHT: 15,
  },
  nintendo: {
    CROSS: 1, // B
    CIRCLE: 0, // A
    TRIANGLE: 2, // X
    L1: 4,
    R1: 5,
    L2: 6,
    R2: 7,
    SELECT: 8,
    OPTIONS: 9, // +
    DPAD_UP: 12,
    DPAD_DOWN: 13,
    DPAD_LEFT: 14,
    DPAD_RIGHT: 15,
  },
} as const;

// Gamepad analog stick and trigger thresholds
export const STICK_DEADZONE = 0.4; // movement stick deadzone
export const CAMERA_DEADZONE = 0.22; // camera stick deadzone (higher to prevent right-stick drift)

// Camera settings
export const CAMERA_INITIAL_POSITION = { x: 0, y: 10, z: 22 };

// Game config interface for type safety
export interface GameConfig {
  gridSize: number;
  initialSpeed: number;
  speedIncrement: number;
  minSpeed: number;
  inputWindowRatio: number;
  stickDeadzone: number;
  cameraDeadzone: number;
}

/**
 * Get current game configuration as an object.
 */
export function getGameConfig(): GameConfig {
  return {
    gridSize: GRID_SIZE,
    initialSpeed: INITIAL_SPEED,
    speedIncrement: SPEED_INCREMENT,
    minSpeed: MIN_SPEED,
    inputWindowRatio: INPUT_WINDOW_RATIO,
    stickDeadzone: STICK_DEADZONE,
    cameraDeadzone: CAMERA_DEADZONE,
  };
}
