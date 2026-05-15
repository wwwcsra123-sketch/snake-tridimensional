/**
 * Gamepad hook for controller input.
 * 
 * Connection flow:
 * 1. User clicks "Conectar Mando" → startWaiting()
 * 2. UI shows "Esperando... presiona un botón del mando"
 * 3. User presses any button → connected
 * 4. Gamepad input active across ALL screens
 * 5. User can manually disconnect → back to step 1
 * 
 * Screen awareness:
 * - MENU / PAUSE / GAME OVER: D-pad/stick navigates highlight (all 4 directions), CROSS confirms, TRIANGLE goes back
 * - PLAYING: D-pad/stick moves snake, CIRCLE pauses, TRIANGLE resets camera
 */
// Check browser compatibility
if (!navigator.getGamepads) {
  console.warn('Gamepad API not supported in this browser');
}
import { useEffect, useRef, useState, useCallback } from 'react';
import { Direction, GamepadType } from './types';
import { BUTTON, STICK_DEADZONE, CAMERA_DEADZONE } from './config';
import { getGamepadName, getGamepadType, getRightStick, isButtonJustPressed, getButtonMapping } from './utils/gamepad';

function isValidGamepad(gp: Gamepad | null | undefined): gp is Gamepad {
  return Boolean(gp && gp.buttons && gp.axes && gp.buttons.length >= 16 && gp.axes.length >= 4);
}

export type GamepadInputMode = 'dpad' | 'stick';
export type InputDevice = 'keyboard' | 'gamepad';

export interface GamepadState {
  connected: boolean;
  name: string;
  waiting: boolean;
  type: GamepadType;
}

interface UseGamepadOptions {
  onDirection: (dir: Direction) => void;
  onPause: () => void;
  onCameraReset: () => void;
  onNavigate: (dir: 'up' | 'down' | 'left' | 'right') => void;
  onConfirm: () => void;
  onBack: () => void;
  isGameOverRef: { current: boolean };
  isPausedRef: { current: boolean };
  isInMenuRef: { current: boolean };
  inputMode: GamepadInputMode;
}

export function useGamepad({
  onDirection,
  onPause,
  onCameraReset,
  onNavigate,
  onConfirm,
  onBack,
  isGameOverRef,
  isPausedRef,
  isInMenuRef,
  inputMode,
}: UseGamepadOptions) {
  const initialState: GamepadState = { connected: false, name: '', waiting: false, type: 'generic' };
  const [state, setState] = useState<GamepadState>(initialState);
  const [lastDevice, setLastDevice] = useState<InputDevice>('keyboard');

  const cameraValuesRef = useRef({ rx: 0, ry: 0, zoom: 0 });
  const prevButtons = useRef<boolean[]>([]);
  const prevStick = useRef({ x: 0, y: 0 });
  const rafRef = useRef(0);
  const gamepadIndexRef = useRef<number | null>(null);
  const buttonMappingRef = useRef<ReturnType<typeof getButtonMapping>>(BUTTON);
  const lastDirectionTimeRef = useRef(0);
  const lastNavTimeRef = useRef(0);
  const rawGamepadIdRef = useRef<string>('');

  const onDirectionRef = useRef(onDirection);
  const onPauseRef = useRef(onPause);
  const onCameraResetRef = useRef(onCameraReset);
  const onNavigateRef = useRef(onNavigate);
  const onConfirmRef = useRef(onConfirm);
  const onBackRef = useRef(onBack);
  const inputModeRef = useRef(inputMode);
  const stateRef = useRef(state);

  const setGamepadState = useCallback((patch: Partial<GamepadState>) => {
    setState(prev => ({ ...prev, ...patch }));
  }, []);

  const resetGamepadRefs = useCallback(() => {
    gamepadIndexRef.current = null;
    prevButtons.current = [];
    prevStick.current = { x: 0, y: 0 };
    cameraValuesRef.current = { rx: 0, ry: 0, zoom: 0 };
    buttonMappingRef.current = BUTTON;
    lastDirectionTimeRef.current = 0;
    lastNavTimeRef.current = 0;
    rawGamepadIdRef.current = '';
  }, []);

  useEffect(() => { onDirectionRef.current = onDirection; }, [onDirection]);
  useEffect(() => { onPauseRef.current = onPause; }, [onPause]);
  useEffect(() => { onCameraResetRef.current = onCameraReset; }, [onCameraReset]);
  useEffect(() => { onNavigateRef.current = onNavigate; }, [onNavigate]);
  useEffect(() => { onConfirmRef.current = onConfirm; }, [onConfirm]);
  useEffect(() => { onBackRef.current = onBack; }, [onBack]);
  useEffect(() => { inputModeRef.current = inputMode; }, [inputMode]);
  useEffect(() => { stateRef.current = state; }, [state]);

  const startWaiting = useCallback(() => {
    setGamepadState({ connected: false, name: '', waiting: true, type: 'generic' });
  }, [setGamepadState]);

  const disconnect = useCallback(() => {
    resetGamepadRefs();
    setState(initialState);
  }, [resetGamepadRefs]);

  const vibrate = useCallback((duration: number, strongMag: number, weakMag: number) => {
    if (gamepadIndexRef.current === null) return;
    const gp = navigator.getGamepads()[gamepadIndexRef.current];
    if (!gp?.vibrationActuator?.playEffect) return;
    try {
      gp.vibrationActuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration,
        strongMagnitude: strongMag,
        weakMagnitude: weakMag,
      });
    } catch (error) {
      console.warn('Vibration not supported:', error);
    }
  }, []);

  useEffect(() => {
    const setPcInput = () => { setLastDevice('keyboard'); };
    window.addEventListener('keydown', setPcInput);
    window.addEventListener('mousedown', setPcInput);
    window.addEventListener('wheel', setPcInput, { passive: true });
    window.addEventListener('touchstart', setPcInput, { passive: true });
    return () => {
      window.removeEventListener('keydown', setPcInput);
      window.removeEventListener('mousedown', setPcInput);
      window.removeEventListener('wheel', setPcInput);
      window.removeEventListener('touchstart', setPcInput);
    };
  }, []);

  useEffect(() => {
    const onPhysicalDisconnect = (e: GamepadEvent) => {
      if (gamepadIndexRef.current === e.gamepad.index) {
        resetGamepadRefs();
        setState(initialState);
      }
    };
    const onPhysicalConnect = (e: GamepadEvent) => {
      if (stateRef.current.connected && e.gamepad.id === rawGamepadIdRef.current) {
        gamepadIndexRef.current = e.gamepad.index;
        buttonMappingRef.current = getButtonMapping(e.gamepad.id);
        prevButtons.current = e.gamepad.buttons.map(b => b.pressed);
        prevStick.current = { x: 0, y: 0 };
        setState(prev => ({ ...prev, connected: true, type: getGamepadType(e.gamepad.id) }));
      }
    };
    window.addEventListener('gamepaddisconnected', onPhysicalDisconnect);
    window.addEventListener('gamepadconnected', onPhysicalConnect);
    return () => {
      window.removeEventListener('gamepaddisconnected', onPhysicalDisconnect);
      window.removeEventListener('gamepadconnected', onPhysicalConnect);
    };
  }, []);

  const poll = () => {
    rafRef.current = requestAnimationFrame(poll);
    const currentState = stateRef.current;
    if (!currentState.connected && !currentState.waiting) return;

    if (gamepadIndexRef.current === null) {
      cameraValuesRef.current = { rx: 0, ry: 0, zoom: 0 };
      if (!currentState.waiting) return;
      const gamepads = navigator.getGamepads();
      for (let i = 0; i < gamepads.length; i++) {
        const gp = gamepads[i];
        if (!isValidGamepad(gp)) continue;
        if (gp.buttons.some(b => b.pressed)) {
          gamepadIndexRef.current = gp.index;
          prevButtons.current = gp.buttons.map(b => b.pressed);
          prevStick.current = { x: 0, y: 0 };
          buttonMappingRef.current = getButtonMapping(gp.id);
          rawGamepadIdRef.current = gp.id;
          setState({ connected: true, name: getGamepadName(gp.id), waiting: false, type: getGamepadType(gp.id) });
          setLastDevice('gamepad');
          if (gp.vibrationActuator?.playEffect) {
            try {
              gp.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration: 200, strongMagnitude: 0.3, weakMagnitude: 0.3 });
            } catch (_) { /* ignore */ }
          }
          return;
        }
      }
      return;
    }

    const gp = navigator.getGamepads()[gamepadIndexRef.current];
    if (!isValidGamepad(gp)) {
      resetGamepadRefs();
      setState(initialState);
      return;
    }

    const { buttons } = gp;
    const prev = prevButtons.current;
    const isGameOver = isGameOverRef.current;
    const isPaused = isPausedRef.current;
    const isInMenu = isInMenuRef.current;
    const mode = inputModeRef.current;
    const stickDeadzone = STICK_DEADZONE;
    let activity = false;

    const rawSx = gp.axes[0] ?? 0;
    const rawSy = gp.axes[1] ?? 0;
    const sx = Math.abs(rawSx) > stickDeadzone ? rawSx : 0;
    const sy = Math.abs(rawSy) > stickDeadzone ? rawSy : 0;
    if (sx !== 0 || sy !== 0) activity = true;

    const { x: rx, y: ry } = getRightStick(gp, CAMERA_DEADZONE);
    if (rx !== 0 || ry !== 0) activity = true;

    const zoomVal = (buttons[buttonMappingRef.current.R1]?.pressed ? -1 : 0) + (buttons[buttonMappingRef.current.L1]?.pressed ? 1 : 0);
    if (zoomVal !== 0) activity = true;
    cameraValuesRef.current = { rx, ry, zoom: zoomVal };

    const buttonsPressed = buttons.some(b => b.pressed);
    if (buttonsPressed) activity = true;
    if (activity) setLastDevice('gamepad');

    const now = Date.now();

    // ── MENU → highlight navigation + back with △ ──
    if (isInMenu) {
      if (now - lastNavTimeRef.current > 180) {
        if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.DPAD_UP)) {
          onNavigateRef.current('up'); lastNavTimeRef.current = now;
        } else if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.DPAD_DOWN)) {
          onNavigateRef.current('down'); lastNavTimeRef.current = now;
        } else if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.DPAD_LEFT)) {
          onNavigateRef.current('left'); lastNavTimeRef.current = now;
        } else if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.DPAD_RIGHT)) {
          onNavigateRef.current('right'); lastNavTimeRef.current = now;
        }
      }
      if (now - lastNavTimeRef.current > 180) {
        if (Math.abs(sy) > stickDeadzone || Math.abs(sx) > stickDeadzone) {
          if (Math.abs(sy) > Math.abs(sx)) onNavigateRef.current(sy < 0 ? 'up' : 'down');
          else onNavigateRef.current(sx < 0 ? 'left' : 'right');
          lastNavTimeRef.current = now;
        }
      }
      if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.CROSS)) onConfirmRef.current();
      if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.TRIANGLE)) onBackRef.current();
      prevButtons.current = buttons.map(b => b.pressed);
      return;
    }

    // ── GAME OVER / PAUSED → highlight navigation, OPTIONS to unpause, no △ ──
    if (isGameOver || isPaused) {
      if (now - lastNavTimeRef.current > 180) {
        if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.DPAD_UP)) {
          onNavigateRef.current('up'); lastNavTimeRef.current = now;
        } else if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.DPAD_DOWN)) {
          onNavigateRef.current('down'); lastNavTimeRef.current = now;
        } else if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.DPAD_LEFT)) {
          onNavigateRef.current('left'); lastNavTimeRef.current = now;
        } else if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.DPAD_RIGHT)) {
          onNavigateRef.current('right'); lastNavTimeRef.current = now;
        }
      }
      if (now - lastNavTimeRef.current > 180) {
        if (Math.abs(sy) > stickDeadzone || Math.abs(sx) > stickDeadzone) {
          if (Math.abs(sy) > Math.abs(sx)) onNavigateRef.current(sy < 0 ? 'up' : 'down');
          else onNavigateRef.current(sx < 0 ? 'left' : 'right');
          lastNavTimeRef.current = now;
        }
      }
      if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.CROSS)) onConfirmRef.current();
      // OPTIONS/Start unpauses directly (same button that paused)
      if (isPaused && isButtonJustPressed(buttons, prev, buttonMappingRef.current.OPTIONS)) onPauseRef.current();
      prevButtons.current = buttons.map(b => b.pressed);
      return;
    }

    // ── PLAYING ──
    if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.OPTIONS)) onPauseRef.current();
    if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.TRIANGLE)) onCameraResetRef.current();

    if (mode === 'dpad') {
      if (now - lastDirectionTimeRef.current > 100) {
        if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.DPAD_UP)) {
          onDirectionRef.current('UP'); lastDirectionTimeRef.current = now;
        } else if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.DPAD_DOWN)) {
          onDirectionRef.current('DOWN'); lastDirectionTimeRef.current = now;
        } else if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.DPAD_LEFT)) {
          onDirectionRef.current('LEFT'); lastDirectionTimeRef.current = now;
        } else if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.DPAD_RIGHT)) {
          onDirectionRef.current('RIGHT'); lastDirectionTimeRef.current = now;
        }
      }
    } else {
      if (Math.abs(sx) > stickDeadzone || Math.abs(sy) > stickDeadzone) {
        if (now - lastDirectionTimeRef.current > 100) {
          if (Math.abs(sx) > Math.abs(sy)) onDirectionRef.current(sx > 0 ? 'RIGHT' : 'LEFT');
          else onDirectionRef.current(sy > 0 ? 'DOWN' : 'UP');
          lastDirectionTimeRef.current = now;
        }
      }
      prevStick.current = { x: sx, y: sy };
    }

    if (now - lastDirectionTimeRef.current > 100) {
      if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.L2)) {
        onDirectionRef.current('FORWARD'); lastDirectionTimeRef.current = now;
      } else if (isButtonJustPressed(buttons, prev, buttonMappingRef.current.R2)) {
        onDirectionRef.current('BACKWARD'); lastDirectionTimeRef.current = now;
      }
    }

    prevButtons.current = buttons.map(b => b.pressed);
  };

  const startPolling = useCallback(() => {
    if (!rafRef.current) rafRef.current = requestAnimationFrame(poll);
  }, []);

  const stopPolling = useCallback(() => {
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = 0; }
  }, []);

  useEffect(() => {
    if (state.waiting || state.connected) startPolling();
    else stopPolling();
    return stopPolling;
  }, [state.waiting, state.connected, startPolling, stopPolling]);

  return { state, startWaiting, disconnect, vibrate, cameraValuesRef, lastDevice };
}
