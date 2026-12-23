import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { COLORS } from '../utils/colors.js';
import { Card } from './Card.jsx';
import { ChartTooltip } from './ChartTooltip.jsx';

const LABELS = { undecided: 'Undecided', keep: 'Keep', cancel: 'Cancel' };

export function DecisionsCard({ decisions, activeCount }) {
  const slices = Object.keys(LABELS).map((id) => ({ id, name: LABELS[id], count: decisions[id] }));

  return (
    <Card title="Decisions" subtitle="All active subscriptions">
      <div className="chart">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="count"
              innerRadius="66%"
              outerRadius="96%"
              startAngle={90}
              endAngle={-270}
              stroke="#fff"
              strokeWidth={2}
            >
              {slices.map(({ id }) => (
                <Cell key={id} fill={COLORS[id]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip formatValue={(count) => count} />} />
          </PieChart>
        </ResponsiveContainer>
        <p className="donut-total">
          <strong>{activeCount}</strong>
          active
        </p>
      </div>
      <ul className="legend legend-columns">
        {slices.map(({ id, name, count }) => (
          <li key={id} style={{ '--dot': COLORS[id] }}>
            {name}
            <strong>{count}</strong>
          </li>
        ))}
      </ul>
    </Card>
  );
}
