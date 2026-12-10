/** Small price curve for lists. Evenly spaced points, so it shows shape rather than exact timing. */
export function Spark({ points }: { points: number[] }) {
  if (points.length < 2) return <span className="spark" />;
  const logs = points.map(Math.log), lo = Math.min(...logs), hi = Math.max(...logs);
  const xy = logs.map((v, i) => `${((i / (logs.length - 1)) * 80).toFixed(1)},${(26 - ((v - lo) / (hi - lo || 1)) * 22).toFixed(1)}`).join(" ");
  const tone = hi === lo ? "none" : logs[logs.length - 1] >= logs[0] ? "green" : "red";
  return (
    <svg className={`spark ${tone}`} viewBox="0 0 80 30" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`0,30 ${xy} 80,30`} fill="var(--tone)" opacity=".14" />
      <polyline points={xy} fill="none" stroke="var(--tone)" strokeWidth="1.8" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
