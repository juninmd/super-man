import { memo, useLayoutEffect, useRef, useState } from 'react';
import { CELL, layoutGrid } from '../lib/lifeGrid';

const PAST = '#27272a';
const FUTURE = 'rgba(255, 255, 255, 0.1)';

const paint = (canvas: HTMLCanvasElement, width: number, lived: number, total: number) => {
  const { height, position } = layoutGrid(total, width);
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.style.height = `${height}px`;

  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(scale, scale);
  for (let week = 0; week < total; week++) {
    if (week === lived) continue;
    const { x, y } = position(week);
    context.fillStyle = week < lived ? PAST : FUTURE;
    context.beginPath();
    context.roundRect(x, y, CELL, CELL, CELL / 2);
    context.fill();
  }
};

/** One square per week of life. A canvas, because 4174 elements make the whole page heavier. */
const LifeGrid = memo(({ lived, total }: { lived: number; total: number }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const canvas = canvasRef.current!;
    const observer = new ResizeObserver(() => setWidth(canvas.clientWidth));
    observer.observe(canvas);
    setWidth(canvas.clientWidth);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (width > 0) paint(canvasRef.current!, width, lived, total);
  }, [width, lived, total]);

  const thisWeek = width > 0 && lived < total ? layoutGrid(total, width).position(lived) : null;

  return (
    <div
      role="img"
      aria-label={`${lived} of ${total} weeks lived`}
      className="opacity-80 mb-8 p-4 bg-black/40 rounded-2xl border border-white/5"
    >
      <div className="relative">
        <canvas ref={canvasRef} className="block w-full" />
        {thisWeek && (
          <div
            title="This Week"
            className="absolute w-1.5 h-1.5 rounded-sm bg-primary animate-pulse shadow-[0_0_8px_var(--primary-color)] scale-125"
            style={{ left: thisWeek.x, top: thisWeek.y }}
          />
        )}
      </div>
    </div>
  );
});

export default LifeGrid;
