/**
 * Gamepad status panel.
 * Shows connection flow: Disconnected → Waiting → Connected.
 * Supports sub-highlight navigation for gamepad input mode and disconnect.
 */
import { GamepadState, GamepadInputMode } from './useGamepad';

interface GamepadPanelProps {
  state: GamepadState;
  inputMode: GamepadInputMode;
  onConnect: () => void;
  onDisconnect: () => void;
  onInputModeChange: (mode: GamepadInputMode) => void;
  compact?: boolean;
  subHighlightIndex?: number;
}

export default function GamepadPanel({
  state,
  inputMode,
  onConnect,
  onDisconnect,
  onInputModeChange,
  compact = false,
  subHighlightIndex = -1,
}: GamepadPanelProps) {
  if (compact) {
    if (state.waiting) {
      return (
        <div className="flex items-center gap-2.5 text-sm px-4 py-3 rounded-xl bg-white/5 border border-white/10">
          <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-cyan-400">Esperando mando...</span>
          <button onClick={onDisconnect} className="text-white/35 text-[11px] hover:text-white/55 cursor-pointer ml-1">
            Cancelar
          </button>
        </div>
      );
    }

    if (state.connected) {
      return (
        <div className="flex items-center justify-center gap-2.5 text-sm px-4 py-3 rounded-xl bg-white/5 border border-white/10">
          <span className="text-green-400">🎮 {state.name}</span>
          <span className="text-[11px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-full">
            {inputMode === 'dpad' ? 'D-Pad' : 'Stick Izq.'}
          </span>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2.5 text-sm px-4 py-3 rounded-xl bg-white/5 border border-white/10">
        <span className="text-white/35">🎮 Sin mando</span>
        <button onClick={onConnect} className="text-cyan-400/70 text-[11px] hover:text-cyan-400 cursor-pointer ml-1">
          Conectar
        </button>
      </div>
    );
  }

  // Highlight style helper
  const hlClass = (idx: number) =>
    subHighlightIndex === idx
      ? 'ring-2 ring-cyan-400/80 shadow-[0_0_12px_rgba(0,220,255,0.25)]'
      : '';

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 w-full max-w-md">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white/85 font-bold text-base sm:text-lg flex items-center gap-2">
          🎮 Mando
        </h3>
        {state.connected && (
          <span className="text-[11px] bg-green-500/20 text-green-400 px-2.5 py-0.5 rounded-full">
            Conectado
          </span>
        )}
      </div>

      {state.waiting ? (
        <div className="flex flex-col items-center gap-2 py-3">
          <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-cyan-400 text-xs animate-pulse">Presiona cualquier botón del mando...</p>
          <button
            onClick={onDisconnect}
            className="text-white/30 text-[10px] hover:text-white/50 cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      ) : state.connected ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-green-400 text-sm">✅ {state.name}</span>
          </div>

          <div>
            <p className="text-white/45 text-[11px] mb-2 uppercase tracking-wider">Modo de control</p>
            <div className="flex gap-2.5">
              <button
                onClick={() => onInputModeChange('dpad')}
                className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all
                  ${inputMode === 'dpad'
                    ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                    : 'bg-white/5 border border-white/10 text-white/40 hover:text-white/60'
                  }
                  ${hlClass(0)}
                `}
              >
                D-Pad
              </button>
              <button
                onClick={() => onInputModeChange('stick')}
                className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all
                  ${inputMode === 'stick'
                    ? 'bg-cyan-500/20 border border-cyan-500/40 text-cyan-300'
                    : 'bg-white/5 border border-white/10 text-white/40 hover:text-white/60'
                  }
                  ${hlClass(1)}
                `}
              >
                Stick Izq.
              </button>
            </div>
          </div>

          <button
            onClick={onDisconnect}
            className={`
              w-full py-2.5 px-4 rounded-lg cursor-pointer select-none
              flex items-center justify-center gap-2
              text-[11px] font-bold tracking-wider uppercase
              text-red-400/70 hover:text-red-300
              bg-red-950/20 hover:bg-red-900/30
              border border-red-500/15 hover:border-red-400/40
              hover:shadow-[0_0_12px_rgba(248,113,113,0.12)]
              active:scale-[0.97]
              transition-all duration-200
              ${hlClass(2)}
            `}
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
              <line x1="12" y1="2" x2="12" y2="12" />
            </svg>
            Desconectar
          </button>


        </div>
      ) : (
        <button
          onClick={onConnect}
          className="w-full py-2.5 rounded-lg bg-white/5 border border-white/10 text-white/50 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all text-sm cursor-pointer active:scale-95"
        >
          Conectar Mando
        </button>
      )}
    </div>
  );
}
