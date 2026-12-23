import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { COLORS } from '../utils/colors.js';
import { formatMoney, formatMonth, formatShortMoney } from '../utils/format.js';
import { Card } from './Card.jsx';
import { ChartTooltip } from './ChartTooltip.jsx';

export function ChargesCard({ monthlySpend, plannedMonthlySpend, charges }) {
  const planned = monthlySpend - plannedMonthlySpend;

  return (
    <Card
      title="Average spend per month"
      className="card-wide"
      table={{
        columns: ['Month', 'After planned cancellations', 'If everything renews'],
        rows: charges.map((entry) => [
          formatMonth(entry.month, { withYear: true }),
          formatMoney(entry.planned),
          formatMoney(entry.ifAllRenew),
        ]),
      }}
    >
      <p className="headline">{formatMoney(monthlySpend)}</p>
      <p className="muted">
        {planned > 0 ? (
          <>
            <strong className="good">↓ {formatMoney(planned)}</strong> less once planned cancellations are
            done
          </>
        ) : (
          'No cancellations planned'
        )}
      </p>

      <h3>Charges in the next 12 months</h3>
      <div className="chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={charges} barGap={2} barCategoryGap="28%" margin={{ left: 0, right: 0, top: 8 }}>
            <CartesianGrid vertical={false} stroke={COLORS.grid} strokeDasharray="4 4" />
            <XAxis
              dataKey="month"
              tickFormatter={(month) => formatMonth(month)}
              axisLine={false}
              tickLine={false}
            />
            <YAxis tickFormatter={formatShortMoney} axisLine={false} tickLine={false} width={52} />
            <Tooltip
              cursor={{ fill: COLORS.hover }}
              content={
                <ChartTooltip
                  formatLabel={(month) => formatMonth(month, { withYear: true })}
                  formatValue={formatMoney}
                />
              }
            />
            <Bar
              dataKey="planned"
              name="After planned cancellations"
              fill={COLORS.main}
              radius={[4, 4, 0, 0]}
              maxBarSize={12}
            />
            <Bar
              dataKey="ifAllRenew"
              name="If everything renews"
              fill={COLORS.context}
              radius={[4, 4, 0, 0]}
              maxBarSize={12}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="legend">
        <li style={{ '--dot': COLORS.main }}>After planned cancellations</li>
        <li style={{ '--dot': COLORS.context }}>If everything renews</li>
      </ul>
    </Card>
  );
}
