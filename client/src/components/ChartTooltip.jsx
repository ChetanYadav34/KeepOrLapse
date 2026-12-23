// Recharts passes "active", "label" and "payload" for the point under the mouse.
export function ChartTooltip({ active, label, payload, formatLabel, formatValue }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="tooltip">
      {formatLabel && <p>{formatLabel(label)}</p>}
      {payload.map(({ name, value }) => (
        <p key={name}>
          {name}: <strong>{formatValue(value)}</strong>
        </p>
      ))}
    </div>
  );
}
