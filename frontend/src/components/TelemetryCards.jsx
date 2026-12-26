/**
 * Signature editorial telemetry cards mirroring the reference visual language:
 * 1. Dual-line comparison chart (orange primary progress vs violet baseline)
 * 2. Radial completion/intensity ring (violet stroke + crisp delta pill)
 */
export function DualCurveCard({
  label = 'VARIED TRAINING',
  delta = '+25%',
  primaryLabel = 'PROGRESS',
  secondaryLabel = 'OLD HABITS',
  primaryPath = 'M 8 64 C 48 34, 88 86, 134 52 C 178 20, 214 68, 256 42',
  secondaryPath = 'M 8 74 C 52 46, 86 92, 134 78 C 178 64, 210 38, 256 62',
}) {
  return (
    <div className="telemetry-card">
      <div className="telemetry-top">
        <span className="telemetry-label">{label}</span>
        <span className="delta-badge">{delta}</span>
      </div>

      <svg
        viewBox="0 0 264 102"
        width="100%"
        height="94"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`${label} curve chart`}
      >
        <line x1="8" y1="30" x2="256" y2="30" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        <line x1="8" y1="60" x2="256" y2="60" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        <line x1="8" y1="90" x2="256" y2="90" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />

        <path
          d={secondaryPath}
          stroke="#8247E5"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={primaryPath}
          stroke="#F26430"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div className="telemetry-legend">
        <span className="legend-item">
          <span className="legend-dot orange" />
          {primaryLabel}
        </span>
        <span className="legend-item">
          <span className="legend-dot violet" />
          {secondaryLabel}
        </span>
      </div>
    </div>
  );
}

export function RadialMetricCard({
  label = 'TRAINING INTENSITY',
  value = 92,
  unit = '%',
  footerLabel = 'PROGRESS',
  delta = '+20%',
}) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - clamped / 100);

  return (
    <div className="telemetry-card">
      <div className="telemetry-top">
        <span className="telemetry-label">{label}</span>
      </div>

      <div className="radial-wrap">
        <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.09)"
            strokeWidth="5.5"
          />
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="#8247E5"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 48 48)"
            style={{ transition: 'stroke-dashoffset 0.5s ease' }}
          />
        </svg>
        <div className="radial-value">
          {Math.round(clamped)}
          <span>{unit}</span>
        </div>
      </div>

      <div className="telemetry-legend">
        <span className="legend-item">{footerLabel}</span>
        <span className="delta-badge">{delta}</span>
      </div>
    </div>
  );
}

/**
 * Generates an SVG smooth polyline path from numeric values (e.g. recent energy/RPE logs).
 */
export function buildSmoothPath(values = [], width = 264, height = 102, padX = 8, padY = 14) {
  if (!Array.isArray(values) || values.length < 2) return null;
  const min = Math.min(...values, 1);
  const max = Math.max(...values, 10);
  const range = Math.max(max - min, 1);
  const stepX = (width - padX * 2) / (values.length - 1);

  const pts = values.map((v, i) => ({
    x: padX + i * stepX,
    y: height - padY - ((v - min) / range) * (height - padY * 2),
  }));

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i += 1) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const cpX = (prev.x + curr.x) / 2;
    d += ` C ${cpX.toFixed(1)} ${prev.y.toFixed(1)}, ${cpX.toFixed(1)} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }
  return d;
}
