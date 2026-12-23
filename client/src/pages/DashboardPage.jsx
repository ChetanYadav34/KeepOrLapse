import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDashboard, listSubscriptions } from '../api/subscriptions.js';
import { ChargesCard } from '../components/ChargesCard.jsx';
import { DecisionsCard } from '../components/DecisionsCard.jsx';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { NeedsDecisionCard } from '../components/NeedsDecisionCard.jsx';
import { RenewingSoonCard } from '../components/RenewingSoonCard.jsx';
import { SavingsCard } from '../components/SavingsCard.jsx';

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    // Both requests run at the same time, and the page waits for both.
    Promise.all([getDashboard(), listSubscriptions('view=needs-decision')])
      .then(([dashboard, needsDecision]) => !ignore && setData({ dashboard, needsDecision }))
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <>
      <h1>Dashboard</h1>
      <ErrorMessage message={error} />
      {!error && !data && <p className="empty">Loading dashboard…</p>}
      {data && <DashboardCards {...data} />}
    </>
  );
}

function DashboardCards({ dashboard, needsDecision }) {
  if (dashboard.activeCount === 0 && dashboard.yearlySavings === 0) {
    return (
      <div className="empty">
        <p>No subscriptions yet. Add the first tool your team pays for.</p>
        <Link to="/subscriptions/new" className="button">
          Add subscription
        </Link>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <ChargesCard
        monthlySpend={dashboard.monthlySpend}
        plannedMonthlySpend={dashboard.plannedMonthlySpend}
        charges={dashboard.upcomingCharges}
      />
      <DecisionsCard decisions={dashboard.decisions} activeCount={dashboard.activeCount} />
      <RenewingSoonCard renewingSoon={dashboard.renewingSoon} />
      <NeedsDecisionCard subscriptions={needsDecision} />
      <SavingsCard yearlySavings={dashboard.yearlySavings} history={dashboard.savingsHistory} />
    </div>
  );
}
