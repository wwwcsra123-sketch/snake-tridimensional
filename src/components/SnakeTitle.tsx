import { useState, useEffect, useRef } from 'react';

/**
 * Animated title component featuring an interactive snake character that navigates
 * around the screen boundaries with seamless wrapping.
 *
 * The snake continuously tracks a center point and pathfinds around obstacles,
 * with AI that chooses between forward, left, and right directions.
 */
export default function SnakeTitle() {
  const segs = [
    { size: 30, fill: '#00cc88', stroke: '#55ffcc', op: 0.95 },
    { size: 28, fill: '#00bb7f', stroke: '#44eebb', op: 0.9 },
    { size: 25, fill: '#00aa76', stroke: '#33ddaa', op: 0.84 },
    { size: 22, fill: '#00996d', stroke: '#28cc99', op: 0.76 },
    { size: 19, fill: '#008862', stroke: '#22bb88', op: 0.66 },
    { size: 16, fill: '#007755', stroke: '#1aaa77', op: 0.54 },
  ];

  const [head, setHead] = useState({ x: 760, y: 110 });
  const [body, setBody] = useState<{ x: number; y: number }[]>(() =>
    segs.map((_, i) => ({ x: 760 + (i + 1) * 28, y: 110 })),
  );

  const headRef = useRef(head);
  const bodyRef = useRef(body);
  const historyRef = useRef<{ x: number; y: number }[]>([]);
  const dirRef = useRef({ x: -1, y: 0 });
  const targetDirRef = useRef({ x: -1, y: 0 });
  const nextTurnRef = useRef(0);
  const rafRef = useRef(0);
  const lastRef = useRef(0);

  useEffect(() => { headRef.current = head; }, [head]);
  useEffect(() => { bodyRef.current = body; }, [body]);

  const minX = 145;
  const maxX = 720;
  const minY = -80;
  const maxY = 210;
  const wrapWidth = maxX - minX;
  const wrapHeight = maxY - minY;

  useEffect(() => {
    const headRadius = 13;
    const gap = 12;
    const offsets: number[] = [];
    for (let i = 0; i < segs.length; i++) {
      if (i === 0) offsets[i] = headRadius + segs[i].size / 2 + gap;
      else offsets[i] = offsets[i - 1] + segs[i - 1].size / 2 + segs[i].size / 2 + gap;
    }

    historyRef.current = Array.from({ length: 260 }, (_, i) => ({ x: 760 + i * 3.2, y: 110 }));

    const samplePointAtDistance = (history: { x: number; y: number }[], distance: number) => {
      let covered = 0;
      for (let i = 0; i < history.length - 1; i++) {
        const a = history[i];
        const b = history[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const segLen = Math.hypot(dx, dy);
        if (covered + segLen >= distance) {
          const t = (distance - covered) / Math.max(segLen, 0.0001);
          return { x: a.x + dx * t, y: a.y + dy * t };
        }
        covered += segLen;
      }
      return history[history.length - 1] ?? history[0] ?? { x: 760, y: 110 };
    };

    const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

    const chooseNewDirection = (time: number) => {
      const centerX = 430;
      const centerY = 108;
      const centerAngle = Math.atan2(centerY - headRef.current.y, centerX - headRef.current.x);
      const currentAngle = Math.atan2(dirRef.current.y, dirRef.current.x);

      // Snake-like choices only: forward, forward-left, forward-right
      const candidates = [0, -0.55, 0.55].map(delta => currentAngle + delta);
      const scored = candidates.map(angle => ({
        angle,
        score: Math.abs(wrapAngle(centerAngle - angle)) + Math.random() * 0.35,
      }));
      scored.sort((a, b) => a.score - b.score);
      const pick = Math.random() < 0.78 ? scored[0] : scored[1] ?? scored[0];

      targetDirRef.current = { x: Math.cos(pick.angle), y: Math.sin(pick.angle) };
      nextTurnRef.current = time + 1000 + Math.random() * 1200;
    };

    chooseNewDirection(performance.now());

    const frame = (time: number) => {
      rafRef.current = requestAnimationFrame(frame);
      if (!lastRef.current) lastRef.current = time;
      const dt = Math.min(0.033, (time - lastRef.current) / 1000);
      lastRef.current = time;

      if (time > nextTurnRef.current) chooseNewDirection(time);

      dirRef.current.x += (targetDirRef.current.x - dirRef.current.x) * Math.min(1, dt * 0.95);
      dirRef.current.y += (targetDirRef.current.y - dirRef.current.y) * Math.min(1, dt * 0.95);
      const dLen = Math.hypot(dirRef.current.x, dirRef.current.y) || 1;
      dirRef.current.x /= dLen;
      dirRef.current.y /= dLen;

      const speed = 64;
      let nx = headRef.current.x + dirRef.current.x * speed * dt;
      let ny = headRef.current.y + dirRef.current.y * speed * dt;

      // Seamless screen wrapping: move the whole snake/history together
      let wrapDX = 0;
      let wrapDY = 0;
      if (nx < minX) wrapDX = wrapWidth;
      else if (nx > maxX) wrapDX = -wrapWidth;
      if (ny < minY) wrapDY = wrapHeight;
      else if (ny > maxY) wrapDY = -wrapHeight;

      if (wrapDX !== 0 || wrapDY !== 0) {
        nx += wrapDX;
        ny += wrapDY;
        historyRef.current = historyRef.current.map(p => ({ x: p.x + wrapDX, y: p.y + wrapDY }));
        bodyRef.current = bodyRef.current.map(p => ({ x: p.x + wrapDX, y: p.y + wrapDY }));
        headRef.current = { x: headRef.current.x + wrapDX, y: headRef.current.y + wrapDY };
      }

      const tooClose = bodyRef.current.some((p, i) => i > 1 && Math.hypot(nx - p.x, ny - p.y) < 22);
      if (tooClose) {
        const currentAngle = Math.atan2(dirRef.current.y, dirRef.current.x);
        const candidates = [0, -0.55, 0.55].map(delta => currentAngle + delta);
        const scored = candidates.map(angle => ({
          angle,
          score: bodyRef.current.reduce((acc, p, idx) => {
            if (idx <= 1) return acc;
            const testX = nx + Math.cos(angle) * 18;
            const testY = ny + Math.sin(angle) * 18;
            return acc + Math.hypot(testX - p.x, testY - p.y);
          }, 0),
        }));
        scored.sort((a, b) => b.score - a.score);
        targetDirRef.current = { x: Math.cos(scored[0].angle), y: Math.sin(scored[0].angle) };
        nextTurnRef.current = time + 800 + Math.random() * 500;
      }

      const newHead = { x: nx, y: ny };
      historyRef.current.unshift(newHead);
      while (historyRef.current.length > 700) historyRef.current.pop();
      const newBody = offsets.map(offset => samplePointAtDistance(historyRef.current, offset));

      headRef.current = newHead;
      bodyRef.current = newBody;
      setHead(newHead);
      setBody(newBody);
    };

    rafRef.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const wrapCopies = (() => {
    const copies: Array<{ dx: number; dy: number; key: string }> = [{ dx: 0, dy: 0, key: 'main' }];

    // Use the entire snake, not only the head, so the portal transition remains visible
    // until the whole body has crossed the boundary.
    const points = [head, ...body];
    const margin = 180;
    const nearLeft = points.some(p => p.x < minX + margin);
    const nearRight = points.some(p => p.x > maxX - margin);
    const nearTop = points.some(p => p.y < minY + margin);
    const nearBottom = points.some(p => p.y > maxY - margin);

    if (nearLeft) copies.push({ dx: wrapWidth, dy: 0, key: 'rightCopy' });
    if (nearRight) copies.push({ dx: -wrapWidth, dy: 0, key: 'leftCopy' });
    if (nearTop) copies.push({ dx: 0, dy: wrapHeight, key: 'bottomCopy' });
    if (nearBottom) copies.push({ dx: 0, dy: -wrapHeight, key: 'topCopy' });
    if (nearLeft && nearTop) copies.push({ dx: wrapWidth, dy: wrapHeight, key: 'rtCorner' });
    if (nearLeft && nearBottom) copies.push({ dx: wrapWidth, dy: -wrapHeight, key: 'rbCorner' });
    if (nearRight && nearTop) copies.push({ dx: -wrapWidth, dy: wrapHeight, key: 'ltCorner' });
    if (nearRight && nearBottom) copies.push({ dx: -wrapWidth, dy: -wrapHeight, key: 'lbCorner' });
    return copies;
  })();

  const renderSnakeCopy = (dx: number, dy: number, key: string) => (
    <g key={key}>
      <polyline
        points={[{ x: head.x + dx, y: head.y + dy }, ...body.map(p => ({ x: p.x + dx, y: p.y + dy }))].map(p => `${p.x},${p.y}`).join(' ')}
        fill="none"
        stroke="#00ffaa"
        strokeWidth="28"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter="url(#aura)"
        opacity="0.10"
      />
      {body.map((seg, i) => {
        const prev = i === 0 ? { x: head.x + dx, y: head.y + dy } : { x: body[i - 1].x + dx, y: body[i - 1].y + dy };
        return <line key={`conn-${key}-${i}`} x1={prev.x} y1={prev.y} x2={seg.x + dx} y2={seg.y + dy} stroke="#22cc99" strokeWidth="6" strokeLinecap="round" opacity="0.5" filter="url(#tsg)" />;
      })}
      {body.map((seg, i) => {
        const s = segs[i];
        const px = seg.x + dx;
        const py = seg.y + dy;
        const prev = i === 0 ? { x: head.x + dx, y: head.y + dy } : { x: body[i - 1].x + dx, y: body[i - 1].y + dy };
        const next = body[i + 1] ? { x: body[i + 1].x + dx, y: body[i + 1].y + dy } : { x: px, y: py };
        const angle = Math.atan2(prev.y - next.y, prev.x - next.x) * (180 / Math.PI);
        return (
          <g key={`seg-${key}-${i}`} transform={`translate(${px} ${py}) rotate(${angle})`}>
            <rect x={-s.size / 2} y={-s.size / 2} width={s.size} height={s.size} rx={3} fill={s.fill} stroke={s.stroke} strokeWidth="2" opacity={s.op} />
            <rect x={-s.size * 0.28} y={-s.size * 0.28} width={s.size * 0.56} height={s.size * 0.56} rx={2} fill="rgba(200,255,240,0.16)" />
          </g>
        );
      })}
      <g transform={`translate(${head.x + dx} ${head.y + dy}) rotate(${Math.atan2(head.y - (body[0]?.y ?? head.y), head.x - (body[0]?.x ?? head.x)) * (180 / Math.PI)})`}>
        <circle cx={0} cy={0} r="18" fill="#00ffaa" opacity="0.14" filter="url(#aura)" />
        <circle cx={0} cy={0} r="14" fill="none" stroke="rgba(205,255,235,0.95)" strokeWidth="2" />
        <circle cx={0} cy={0} r="13" fill="url(#head-grad)" />
        <circle cx={-4} cy={-3} r="2.8" fill="rgba(240,255,250,0.95)" />
        <circle cx={4} cy={-3} r="2.8" fill="rgba(240,255,250,0.95)" />
      </g>
    </g>
  );

  return (
    <div className="relative mb-8 select-none w-[420px] sm:w-[700px] lg:w-[820px]">
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-72 h-24 bg-cyan-400/8 rounded-full blur-3xl" />
        <div className="absolute w-64 h-20 bg-emerald-400/6 rounded-full blur-3xl" />
      </div>

      <div className="relative animate-[title-enter_900ms_cubic-bezier(0.2,0.9,0.2,1)_both]">
        <svg viewBox="0 0 900 220" className="w-full h-auto overflow-visible" aria-hidden="true">
          <defs>
            <clipPath id="snake-title-clip">
              <text x="50%" y="118" textAnchor="middle" fontSize="150" fontWeight="900" letterSpacing="-0.05em" fontFamily="ui-sans-serif, system-ui, sans-serif">SNAKE</text>
            </clipPath>
            <filter id="tsg" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="4" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <filter id="aura" x="-120%" y="-120%" width="340%" height="340%">
              <feGaussianBlur stdDeviation="12" />
            </filter>
            <radialGradient id="head-grad" cx="50%" cy="42%" r="52%">
              <stop offset="0%" stopColor="rgba(245,255,252,0.99)" />
              <stop offset="22%" stopColor="rgba(240,255,250,0.97)" />
              <stop offset="58%" stopColor="rgba(220,255,240,0.96)" />
              <stop offset="100%" stopColor="rgba(198,255,230,0.95)" />
            </radialGradient>
            <linearGradient id="title-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(220,252,255,1)" />
              <stop offset="28%" stopColor="rgba(170,245,245,0.96)" />
              <stop offset="60%" stopColor="rgba(70,230,220,0.90)" />
              <stop offset="100%" stopColor="rgba(20,185,205,0.78)" />
            </linearGradient>
            <linearGradient id="title-reflection" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(140,245,240,0.30)" />
              <stop offset="35%" stopColor="rgba(20,185,205,0.14)" />
              <stop offset="100%" stopColor="transparent" />
            </linearGradient>
          </defs>

          <text x="50%" y="118" textAnchor="middle" fontSize="150" fontWeight="900" letterSpacing="-0.05em" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="transparent" stroke="rgba(40,220,210,0.48)" strokeWidth="1.25" style={{ filter: 'drop-shadow(0 0 8px rgba(40,220,210,0.28)) drop-shadow(0 0 16px rgba(20,185,205,0.15))' }}>
            SNAKE
          </text>
          <text x="50%" y="118" textAnchor="middle" fontSize="150" fontWeight="900" letterSpacing="-0.05em" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="url(#title-fill)" style={{ filter: 'drop-shadow(0 0 25px rgba(40,220,210,0.14)) drop-shadow(0 0 45px rgba(20,185,205,0.06)) drop-shadow(0 2px 4px rgba(0,0,0,0.5))' }}>
            SNAKE
          </text>

          <g clipPath="url(#snake-title-clip)">
            {wrapCopies.map(copy => renderSnakeCopy(copy.dx, copy.dy, copy.key))}
          </g>

          <g transform="translate(0,232) scale(1,-1)" opacity="0.18">
            <text x="50%" y="0" textAnchor="middle" fontSize="150" fontWeight="900" letterSpacing="-0.05em" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="url(#title-reflection)" style={{ filter: 'blur(2px)' }}>
              SNAKE
            </text>
          </g>
        </svg>

        <div className="flex items-center gap-3 -mt-8 sm:-mt-10">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-teal-300/25 to-transparent" />
          <span className="text-[11px] sm:text-sm font-bold tracking-[0.4em] uppercase text-white/25">Tridimensional</span>
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-teal-300/25 to-transparent" />
        </div>

        <style>{`
          @keyframes title-enter {
            0% { opacity: 0; transform: translateY(16px) scale(1.04); filter: blur(8px); }
            100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
          }
        `}</style>
      </div>
    </div>
  );
}
