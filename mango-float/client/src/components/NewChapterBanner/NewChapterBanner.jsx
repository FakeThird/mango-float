// File: client/src/components/NewChapterBanner/NewChapterBanner.jsx
// Purpose: Shows the update-check status (progress or last run summary) and the "Check now" button.

import './NewChapterBanner.css';

function describeStatus(status, running) {
  if (running) return `Checking ${status.done} of ${status.total}...`;

  const lastRun = status?.lastRun;
  if (!lastRun) return 'No check has run yet.';

  return [
    `Last check ${new Date(lastRun.at).toLocaleString()}`,
    `${lastRun.checked} checked`,
    `${lastRun.flagged} with new chapters`,
    lastRun.failed > 0 ? `${lastRun.failed} failed` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

export default function NewChapterBanner({ status, running, error, onCheck }) {
  return (
    <div className="new-banner">
      <div>
        <p className="new-banner__text">{describeStatus(status, running)}</p>
        {error && <p className="new-banner__error">{error}</p>}
      </div>
      <button type="button" className="btn-primary" disabled={running} onClick={onCheck}>
        {running ? 'Checking...' : 'Check now'}
      </button>
    </div>
  );
}