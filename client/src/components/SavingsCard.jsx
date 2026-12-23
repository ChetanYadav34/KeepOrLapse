import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { COLORS } from '../utils/colors.js';
import { formatMoney, formatMonth, formatShortMoney } from '../utils/format.js';
import { Card } from './Card.jsx';
import { ChartTooltip } from './ChartTooltip.jsx';

export function SavingsCard({ yearlySavings, history }) {
  return (
    <Card
      title="Saved per year"
      table={{
        columns: ['Month', 'Saved per year'],
        rows: history.map((entry) => [
          formatMonth(entry.month, { withYear: true }),
          formatMoney(entry.yearlySavings),
        ]),
      }}
    >
      <p className="headline">{formatMoney(yearlySavings)}</p>
      <p className="muted">Yearly cost of everything you ended</p>

      <h3>Total over the last 6 months</h3>
      <div className="chart">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={history} margin={{ left: 0, right: 12, top: 8 }}>
            <CartesianGrid vertical={false} stroke={COLORS.grid} strokeDasharray="4 4" />
            <XAxis
              dataKey="month"
              tickFormatter={(month) => formatMonth(month)}
              axisLine={false}
              tickLine={false}
              padding={{ left: 14, right: 4 }}
            />
            <YAxis
              tickCount={4}
              tickFormatter={formatShortMoney}
              axisLine={false}
              tickLine={false}
              width={52}
            />
            <Tooltip
              content={
                <ChartTooltip
                  formatLabel={(month) => formatMonth(month, { withYear: true })}
                  formatValue={formatMoney}
                />
              }
            />
            <Line
              dataKey="yearlySavings"
              name="Saved per year"
              stroke={COLORS.main}
              strokeWidth={2}
              dot={{ r: 4, fill: COLORS.main, stroke: '#fff', strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
