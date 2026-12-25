import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { listSubscriptions } from '../api/subscriptions.js';
import { Avatar } from '../components/Avatar.jsx';
import { DecisionBadge } from '../components/DecisionBadge.jsx';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { describeDaysLeft, formatDateTime, formatMoney } from '../utils/format.js';
import { VIEWS } from '../utils/views.js';

export function ListPage() {
  // The view and search live in the URL, so a filtered list survives a refresh and can be shared.
  const [searchParams] = useSearchParams();
  const [subscriptions, setSubscriptions] = useState(null);
  const [error, setError] = useState(null);

  const queryString = searchParams.toString();
  const search = searchParams.get('search');
  const view = VIEWS.find(({ id }) => id === searchParams.get('view'));

  useEffect(() => {
    // If the user moves to another view while a request is running, ignore its late answer.
    let ignore = false;
    setSubscriptions(null);
    setError(null);
    listSubscriptions(queryString)
      .then((result) => !ignore && setSubscriptions(result))
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, [queryString]);

  return (
    <>
      <div className="page-head">
        <h1>{view ? view.title : 'Subscriptions'}</h1>
        <a href={`/api/subscriptions/export?${queryString}`} className="button" download="subscriptions.csv">
          Export CSV
        </a>
      </div>
      {search && (
        <p className="muted">
          Results for “{search}”.{' '}
          <Link to={view ? `/subscriptions?view=${view.id}` : '/subscriptions'}>Clear search</Link>
        </p>
      )}

      <ErrorMessage message={error} />
      {!error && !subscriptions && <p className="empty">Loading subscriptions…</p>}
      {subscriptions?.length === 0 && (
        <p className="empty">
          {view || search
            ? 'No subscriptions here.'
            : 'No active subscriptions. Add the first tool your team pays for.'}
        </p>
      )}
      {subscriptions?.length > 0 && (
        <ul className="list">
          {subscriptions.map((subscription) => (
            <li key={subscription._id}>
              <SubscriptionRow subscription={subscription} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function SubscriptionRow({ subscription }) {
  const { _id, name, owner, cost, billingCycle, daysLeft, endedAt } = subscription;
  const isOverdue = !endedAt && daysLeft < 0;

  return (
    <Link to={`/subscriptions/${_id}`} className="row">
      <Avatar name={name} />
      <span className="row-main">
        <strong>{name}</strong>
        <span className="muted">Owner: {owner}</span>
      </span>
      <span className="row-main row-renewal">
        <span className={isOverdue ? 'overdue' : undefined}>
          {endedAt ? `Ended ${formatDateTime(endedAt)}` : describeDaysLeft(daysLeft)}
        </span>
        <span className="muted">
          {formatMoney(cost)} {billingCycle}
        </span>
      </span>
      <DecisionBadge subscription={subscription} />
    </Link>
  );
}
