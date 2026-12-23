import { formatMoney } from '../utils/format.js';

export function Stats({ stats }) {
  const items = [
    ['Need a decision', stats.needsDecision],
    ['Active', stats.activeCount],
    ['Spend per month', formatMoney(stats.monthlySpend)],
    ['Saved per year', formatMoney(stats.yearlySavings)],
  ];

  return (
    <dl className="stats">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
