import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  decide,
  deleteSubscription,
  endSubscription,
  getSubscription,
  renewSubscription,
  updateSubscription,
} from '../api/subscriptions.js';
import { DecisionBadge } from '../components/DecisionBadge.jsx';
import { DecisionForm } from '../components/DecisionForm.jsx';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { SubscriptionForm } from '../components/SubscriptionForm.jsx';
import { describeDaysLeft, formatDateTime, formatDay, formatMoney } from '../utils/format.js';

export function DetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [subscription, setSubscription] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    let ignore = false;
    getSubscription(id)
      .then((result) => !ignore && setSubscription(result))
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, [id]);

  // Runs a button's request, blocks double clicks and shows any error.
  // Returns true when the request worked.
  const runAction = async (action) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleDecide = (decision, reason) =>
    runAction(async () => setSubscription(await decide(id, decision, reason)));
  const handleRenew = () => runAction(async () => setSubscription(await renewSubscription(id)));
  const handleEnd = () => runAction(async () => setSubscription(await endSubscription(id)));
  const handleDelete = () =>
    runAction(async () => {
      await deleteSubscription(id);
      navigate('/subscriptions');
    });

  // The form shows its own errors, so this lets them through.
  const handleEdit = async (values) => {
    setSubscription(await updateSubscription(id, values));
    setEditing(false);
  };

  if (!subscription) {
    return (
      <>
        <BackLink />
        {error ? <ErrorMessage message={error} /> : <p className="empty">Loading subscription…</p>}
      </>
    );
  }

  const { name, owner, cost, billingCycle, renewalDate, purpose, decision, daysLeft, endedAt } = subscription;

  if (editing) {
    return (
      <div className="form-page">
        <h1>Edit {name}</h1>
        <SubscriptionForm
          initialValues={{ name, owner, cost, billingCycle, renewalDate, purpose }}
          submitLabel="Save changes"
          onSubmit={handleEdit}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  const isActive = !endedAt;
  const canRenew = isActive && decision !== 'cancel' && daysLeft <= 0;
  const canEnd = isActive && decision === 'cancel';

  return (
    <>
      <BackLink />
      <div className="detail-heading">
        <h1>{name}</h1>
        <DecisionBadge subscription={subscription} />
      </div>

      <div className="detail-columns">
        <div>
          <dl className="card facts">
            <div>
              <dt>{isActive ? 'Next renewal' : 'Ended'}</dt>
              <dd>
                {isActive
                  ? `${formatDay(renewalDate)} (${describeDaysLeft(daysLeft)})`
                  : formatDateTime(endedAt)}
              </dd>
            </div>
            <div>
              <dt>Cost</dt>
              <dd>
                {formatMoney(cost)} {billingCycle}
              </dd>
            </div>
            <div>
              <dt>Owner</dt>
              <dd>{owner}</dd>
            </div>
            {purpose && (
              <div>
                <dt>Used for</dt>
                <dd>{purpose}</dd>
              </div>
            )}
          </dl>

          <ErrorMessage message={error} />

          {canRenew && (
            <NextStep
              text="The renewal date has arrived. Were you charged for the next period?"
              buttonLabel="Record renewal"
              busy={busy}
              onClick={handleRenew}
            />
          )}
          {canEnd && (
            <NextStep
              text="Cancel it on the vendor's website, then confirm it here."
              buttonLabel="I have cancelled it"
              busy={busy}
              onClick={handleEnd}
            />
          )}
          {isActive && <DecisionForm decision={decision} busy={busy} onDecide={handleDecide} />}

          <div className="actions">
            {isActive && (
              <button className="button" disabled={busy} onClick={() => setEditing(true)}>
                Edit details
              </button>
            )}
            {confirmingDelete ? (
              <>
                <button className="button button-cancel" disabled={busy} onClick={handleDelete}>
                  Delete permanently
                </button>
                <button className="button" disabled={busy} onClick={() => setConfirmingDelete(false)}>
                  Don't delete
                </button>
              </>
            ) : (
              <button className="button" disabled={busy} onClick={() => setConfirmingDelete(true)}>
                Delete record
              </button>
            )}
          </div>
        </div>

        <section className="card">
          <h2>History</h2>
          <ol className="history">
            {subscription.history.map((entry) => (
              <li key={entry._id}>
                <p>{entry.message}</p>
                <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}

function NextStep({ text, buttonLabel, busy, onClick }) {
  return (
    <div className="next-step">
      <p>{text}</p>
      <button className="button button-primary" disabled={busy} onClick={onClick}>
        {buttonLabel}
      </button>
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/subscriptions" className="back-link">
      ← All subscriptions
    </Link>
  );
}
