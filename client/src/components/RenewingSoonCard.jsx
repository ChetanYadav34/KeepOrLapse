import { Card } from './Card.jsx';

export function RenewingSoonCard({ renewingSoon }) {
  const { pastDue, thisWeek, thisMonth } = renewingSoon;

  return (
    <Card title="Renewing soon" subtitle="Subscriptions by time left">
      <ul className="bubbles">
        <li className="bubble bubble-week">
          <strong>{thisWeek}</strong>
          within 7 days
        </li>
        <li className="bubble bubble-past">
          <strong>{pastDue}</strong>
          past due
        </li>
        <li className="bubble bubble-month">
          <strong>{thisMonth}</strong>8 to 30 days
        </li>
      </ul>
    </Card>
  );
}
