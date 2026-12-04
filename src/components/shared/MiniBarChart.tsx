interface MiniBarPoint {
  label: string;
  value: number;
}

interface MiniBarChartProps {
  title: string;
  description: string;
  points: MiniBarPoint[];
  formatValue?: (value: number) => string;
}

export function MiniBarChart({ title, description, points, formatValue = (value) => value.toLocaleString() }: MiniBarChartProps) {
  const max = Math.max(1, ...points.map((point) => Number.isFinite(point.value) ? point.value : 0));
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
      {points.length ? (
        <div className="mt-4 space-y-3">
          {points.map((point, index) => {
            const value = Number.isFinite(point.value) ? Math.max(0, point.value) : 0;
            return <div key={point.label + '-' + index}>
              <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                <span className="min-w-0 truncate text-slate-600">{point.label}</span>
                <strong className="shrink-0 font-mono text-slate-900">{formatValue(value)}</strong>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-blue-600" style={{ width: (value / max * 100) + '%' }} />
              </div>
            </div>;
          })}
        </div>
      ) : (
        <p className="mt-4 rounded-lg bg-slate-50 p-4 text-xs text-slate-500">Chart data will appear here when records are added.</p>
      )}
    </section>
  );
}
