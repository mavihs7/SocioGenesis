interface PopChartProps {
  history: number[];
  color: string;
  h?: number;
}

export function PopChart({ history, color, h = 46 }: PopChartProps) {
  if (!history || history.length < 2) {
    return <svg className="chart" width="100%" height={h} />;
  }

  const w = 300;
  let max = 1, min = Infinity;
  for (const v of history) {
    if (v > max) max = v;
    if (v < min) min = v;
  }
  min = Math.max(0, Math.min(min, max - 4));
  const range = Math.max(1, max - min);
  const n = history.length;

  const pts = history.map((v, i) => [
    (i / (n - 1)) * w,
    h - 4 - ((v - min) / range) * (h - 8),
  ]);

  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${w} ${h} L0 ${h} Z`;
  const gid  = `g${color.replace(/[^a-z0-9]/gi, '')}`;

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      width="100%"
      height={h}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
