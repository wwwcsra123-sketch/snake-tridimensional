import { GameState, Direction } from './types';

const DIR_ICONS: Record<Direction, string> = {
  UP: '↑Y',
  DOWN: '↓Y',
  LEFT: '←X',
  RIGHT: '→X',
  FORWARD: '↗Z',
  BACKWARD: '↙Z',
};

const DIR_COLORS: Record<Direction, string> = {
  UP: 'text-green-400',
  DOWN: 'text-green-400',
  LEFT: 'text-cyan-400',
  RIGHT: 'text-cyan-400',
  FORWARD: 'text-purple-400',
  BACKWARD: 'text-purple-400',
};

interface HUDProps {
  gameState: GameState;
}

export default function HUD({ gameState }: HUDProps) {
  const { score, snake, direction } = gameState;
  const head = snake[0];

  return (
    <div className="flex items-center justify-center gap-3 sm:gap-5 text-white flex-wrap">
      {/* Score */}
      <div className="bg-black/40 backdrop-blur border border-white/10 rounded-2xl px-4 py-2 sm:px-5 sm:py-2.5 min-h-[43px] sm:min-h-[48px] flex items-center gap-2.5">
        <span className="text-[12px] sm:text-sm text-white/50 uppercase tracking-wide">Pts</span>
        <span className="text-xl sm:text-2xl font-bold text-green-400 tabular-nums leading-none">{score}</span>
      </div>

      {/* Length */}
      <div className="bg-black/40 backdrop-blur border border-white/10 rounded-2xl px-4 py-2 sm:px-5 sm:py-2.5 min-h-[43px] sm:min-h-[48px] flex items-center gap-2.5">
        <span className="text-[12px] sm:text-sm text-white/50 uppercase tracking-wide">Len</span>
        <span className="text-xl sm:text-2xl font-bold text-blue-400 tabular-nums leading-none">{snake.length}</span>
      </div>

      {/* Direction */}
      <div className="bg-black/40 backdrop-blur border border-white/10 rounded-2xl px-4 py-2 sm:px-5 sm:py-2.5 min-h-[43px] sm:min-h-[48px] flex items-center gap-2.5">
        <span className="text-[12px] sm:text-sm text-white/50 uppercase tracking-wide">Dir</span>
        <span className={`text-xl sm:text-2xl font-bold leading-none ${DIR_COLORS[direction]}`}>
          {DIR_ICONS[direction]}
        </span>
      </div>

      {/* Position */}
      <div className="bg-black/40 backdrop-blur border border-white/10 rounded-2xl px-4 py-2 sm:px-5 sm:py-2.5 min-h-[43px] sm:min-h-[48px] flex items-center gap-2.5">
        <span className="text-[12px] sm:text-sm text-white/50 uppercase tracking-wide">Pos</span>
        <span className="font-mono text-lg sm:text-xl leading-none">
          <span className="text-cyan-400">{head?.x}</span>
          <span className="text-white/20">,</span>
          <span className="text-green-400">{head?.y}</span>
          <span className="text-white/20">,</span>
          <span className="text-purple-400">{head?.z}</span>
        </span>
      </div>
    </div>
  );
}
