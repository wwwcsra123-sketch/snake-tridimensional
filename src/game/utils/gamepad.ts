import { GamepadType } from '../types';

/**
 * Gamepad utility functions for parsing input and identifying devices.
 */

/**
 * Identify the gamepad device name based on its ID string.
 */
export function getGamepadName(id: string): string {
  if (id.includes('DualShock') || id.includes('054c') || id.includes('Wireless Controller')) {
    return 'DualShock 4';
  }
  if (id.includes('Xbox') || id.includes('045e')) {
    return 'Xbox Controller';
  }
  if (id.includes('Nintendo') || id.includes('057e')) {
    return 'Nintendo Switch Pro';
  }
  if (id.includes('Steam') || id.includes('28de')) {
    return 'Steam Controller';
  }
  return id.split('(')[0].trim() || 'Gamepad';
}

/**
 * Get the appropriate button mapping based on gamepad ID.
 */
export function getGamepadType(id: string): GamepadType {
  if (id.includes('Xbox') || id.includes('045e')) {
    return 'xbox';
  }
  if (id.includes('Nintendo') || id.includes('057e')) {
    return 'nintendo';
  }
  if (id.includes('DualShock') || id.includes('054c') || id.includes('Wireless Controller') || id.includes('DualSense')) {
    return 'ps';
  }
  return 'generic';
}

export function getButtonMapping(id: string) {
  if (id.includes('Xbox') || id.includes('045e')) {
    return {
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
    };
  }
  if (id.includes('Nintendo') || id.includes('057e')) {
    return {
      CROSS: 1, // B
      CIRCLE: 0, // A
      TRIANGLE: 2, // X
      L1: 4,
      R1: 5,
      L2: 6,
      R2: 7,
      SELECT: 8, // -
      OPTIONS: 9, // +
      DPAD_UP: 12,
      DPAD_DOWN: 13,
      DPAD_LEFT: 14,
      DPAD_RIGHT: 15,
    };
  }
  // Default to standard (PlayStation style)
  console.warn('Unknown gamepad type, using default mapping:', id);
  return {
    CROSS: 0,
    CIRCLE: 1,
    TRIANGLE: 3,
    L1: 4,
    R1: 5,
    L2: 6,
    R2: 7,
    SELECT: 8,
    OPTIONS: 9,
    DPAD_UP: 12,
    DPAD_DOWN: 13,
    DPAD_LEFT: 14,
    DPAD_RIGHT: 15,
  };
}

export function getGamepadActionLabel(type: GamepadType, action: 'confirm' | 'pause' | 'cameraReset' | 'start'): string {
  const labels: Record<GamepadType, Record<string, string>> = {
    ps: {
      confirm: '✕',
      pause: 'OPTIONS',
      cameraReset: '△',
      start: '✕',
    },
    xbox: {
      confirm: 'A',
      pause: 'MENU',
      cameraReset: 'Y',
      start: 'A',
    },
    nintendo: {
      confirm: 'A',
      pause: '+',
      cameraReset: 'X',
      start: 'A',
    },
    generic: {
      confirm: 'A',
      pause: 'START',
      cameraReset: 'Y',
      start: 'A',
    },
  };

  return labels[type]?.[action] ?? labels.generic[action];
}

/**
 * Parse left analog stick (axes 0-1) with deadzone filtering.
 */
export function getLeftStick(gp: Gamepad, deadzone: number): { x: number; y: number } {
  const x = gp.axes[0] ?? 0;
  const y = gp.axes[1] ?? 0;

  const magnitude = Math.sqrt(x * x + y * y);
  if (magnitude < deadzone) {
    return { x: 0, y: 0 };
  }

  return { x, y };
}

/**
 * Parse right analog stick (axes 2-3) with radial deadzone filtering.
 * Values outside the deadzone are re-normalized so camera control stays smooth
 * while small stick drift is fully suppressed.
 */
export function getRightStick(gp: Gamepad, deadzone: number): { x: number; y: number } {
  const x = gp.axes[2] ?? 0;
  const y = gp.axes[3] ?? 0;

  const magnitude = Math.sqrt(x * x + y * y);
  if (magnitude < deadzone) {
    return { x: 0, y: 0 };
  }

  const normalizedMagnitude = Math.min(1, (magnitude - deadzone) / (1 - deadzone));
  const scale = normalizedMagnitude / magnitude;

  return {
    x: x * scale,
    y: y * scale,
  };
}

/**
 * Check if a button was just pressed (transitioned from not pressed to pressed).
 */
export function isButtonJustPressed(
  buttons: readonly GamepadButton[],
  prevButtons: readonly boolean[],
  index: number,
): boolean {
  const now = buttons[index]?.pressed ?? false;
  const prev = prevButtons[index] ?? false;
  return now && !prev;
}
