const LABELS = { undecided: 'Undecided', keep: 'Keep', cancel: 'Cancel', ended: 'Ended' };

export function DecisionBadge({ subscription }) {
  const state = subscription.endedAt ? 'ended' : subscription.decision;
  return <span className={`badge badge-${state}`}>{LABELS[state]}</span>;
}
