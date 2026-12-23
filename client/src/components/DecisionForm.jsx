import { useState } from 'react';

// Both buttons send the same reason, so this uses clicks instead of a form submit.
export function DecisionForm({ decision, busy, onDecide }) {
  const [reason, setReason] = useState('');

  const handleDecide = async (choice) => {
    const saved = await onDecide(choice, reason);
    if (saved) setReason('');
  };

  return (
    <section className="panel form" aria-label="Decision">
      <h2>{decision === 'undecided' ? 'Keep it or cancel it?' : 'Change the decision'}</h2>
      <div className="field">
        <label htmlFor="reason">Reason (optional)</label>
        <input
          id="reason"
          maxLength={300}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Who still uses it, and for what?"
        />
      </div>
      <div className="actions">
        {decision !== 'keep' && (
          <button className="button button-keep" disabled={busy} onClick={() => handleDecide('keep')}>
            Keep
          </button>
        )}
        {decision !== 'cancel' && (
          <button className="button button-cancel" disabled={busy} onClick={() => handleDecide('cancel')}>
            Mark to cancel
          </button>
        )}
      </div>
    </section>
  );
}
