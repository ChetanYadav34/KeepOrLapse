import { Link } from 'react-router-dom';
import { describeDaysLeft, formatMoney } from '../utils/format.js';
import { Avatar } from './Avatar.jsx';
import { Card } from './Card.jsx';

const MAX_ROWS = 4;

export function NeedsDecisionCard({ subscriptions }) {
  return (
    <Card
      title="Need a decision"
      subtitle="Renewing within 30 days"
      action={
        <Link to="/subscriptions?view=needs-decision" className="button button-small">
          View all ({subscriptions.length})
        </Link>
      }
    >
      {subscriptions.length === 0 ? (
        <p className="empty">Nothing to decide right now.</p>
      ) : (
        <ul className="mini-list">
          {subscriptions.slice(0, MAX_ROWS).map(({ _id, name, owner, cost, daysLeft }) => (
            <li key={_id}>
              <Link to={`/subscriptions/${_id}`}>
                <Avatar name={name} />
                <span className="row-main">
                  {name}
                  <span className={daysLeft < 0 ? 'overdue' : 'muted'}>
                    {describeDaysLeft(daysLeft)}, {owner} decides
                  </span>
                </span>
                <span>{formatMoney(cost)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
