const COLUMNS = [
  ['Name', 'name'],
  ['Owner', 'owner'],
  ['Cost', 'cost'],
  ['Billing cycle', 'billingCycle'],
  ['Renewal date', 'renewalDate'],
  ['Purpose', 'purpose'],
  ['Decision', 'decision'],
  ['Ended at', 'endedAt'],
];

function escapeCell(value, isText = false) {
  let text = value == null ? '' : value instanceof Date ? value.toISOString() : String(value);
  if (isText && /^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function subscriptionsToCsv(subscriptions) {
  const header = COLUMNS.map(([label]) => escapeCell(label)).join(',');
  const rows = subscriptions.map((subscription) =>
    COLUMNS.map(([, field]) => escapeCell(subscription[field], field !== 'cost' && field !== 'endedAt')).join(','),
  );
  return [header, ...rows].join('\r\n') + '\r\n';
}
