import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getStats, listSubscriptions } from '../api/subscriptions.js';
import { DecisionBadge } from '../components/DecisionBadge.jsx';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { Stats } from '../components/Stats.jsx';
import { describeDaysLeft, formatDateTime, formatMoney } from '../utils/format.js';

const SEARCH_DELAY_MS = 300;

export function ListPage() {
  // Filters live in the URL, so a filtered view survives a refresh and can be shared.
  const [searchParams, setSearchParams] = useSearchParams();
  const [subscriptions, setSubscriptions] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  const queryString = searchParams.toString();
  const hasFilters = queryString !== '';

  useEffect(() => {
    // The stats are extra, so the page still works if this request fails.
    getStats().then(setStats).catch(() => {});
  }, []);

  useEffect(() => {
    // If the filters change while a request is running, ignore its late answer.
    let ignore = false;

    const load = async () => {
      try {
        const result = await listSubscriptions(queryString);
        if (!ignore) {
          setSubscriptions(result);
          setError(null);
        }
      } catch (err) {
        if (!ignore) setError(err.message);
      }
    };

    // Wait until typing pauses so we don't send a request per key press.
    const timer = setTimeout(load, hasFilters ? SEARCH_DELAY_MS : 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [queryString, hasFilters]);

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value);
    else next.delete(name);
    setSearchParams(next, { replace: true });
  };

  return (
    <>
      <h1>Subscriptions</h1>
      {stats && <Stats stats={stats} />}

      <div className="filters">
        <input
          type="search"
          name="search"
          aria-label="Search by tool or owner"
          placeholder="Search by tool or owner"
          value={searchParams.get('search') ?? ''}
          onChange={handleFilterChange}
        />
        <select
          name="view"
          aria-label="Show"
          value={searchParams.get('view') ?? ''}
          onChange={handleFilterChange}
        >
          <option value="">All active</option>
          <option value="needs-decision">Need a decision</option>
          <option value="keep">Marked keep</option>
          <option value="cancel">Marked cancel</option>
          <option value="ended">Ended</option>
        </select>
      </div>

      <ErrorMessage message={error} />
      {!error && !subscriptions && <p className="empty">Loading subscriptions…</p>}
      {!error && subscriptions?.length === 0 && (
        <p className="empty">
          {hasFilters
            ? 'No subscriptions match these filters.'
            : 'No active subscriptions. Add the first tool your team pays for.'}
        </p>
      )}
      {!error && subscriptions?.length > 0 && (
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
      <span className="row-main">
        <strong>{name}</strong>
        <span className="muted">Owner: {owner}</span>
      </span>
      <span className="row-renewal">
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
