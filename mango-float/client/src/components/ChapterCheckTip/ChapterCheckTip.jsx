// File: client/src/components/ChapterCheckTip/ChapterCheckTip.jsx
// Purpose: Quiet "did you know" strip that reports the update-check status and offers a small "Check now" action.

import Icon from '../Icon/Icon.jsx';
import ProgressBar from '../ProgressBar/ProgressBar.jsx';
import './ChapterCheckTip.css';

function formatRun(isoDate) {
  return new Date(isoDate).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

function describe(status, running) {
  if (running) {
    return `Checking ${status?.done ?? 0} of ${status?.total || '–'} tracked series for new chapters.`;
  }

  const lastRun = status?.lastRun;
  if (!lastRun) {
    return 'Tracked series are checked for new chapters every day. No check has run yet.';
  }

  const failed = lastRun.failed > 0 ? `, ${lastRun.failed} failed` : '';
  return `Tracked series are checked every day. Last check ${formatRun(lastRun.at)}: ${lastRun.checked} checked, ${lastRun.flagged} with new chapters${failed}.`;
}

export default function ChapterCheckTip({ status, running, error, onCheck }) {
  return (
    <div className="chapter-tip" aria-live="polite">
      <div className="chapter-tip__row">
        <span className="chapter-tip__icon">
          <Icon name="bell" />
        </span>

        <p className="chapter-tip__text">
          <strong>Did you know?</strong> {describe(status, running)}
        </p>

        <button type="button" className="chapter-tip__button" disabled={running} onClick={onCheck}>
          <Icon name="refresh" /> {running ? 'Checking...' : 'Check now'}
        </button>
      </div>

      {running && (
        <ProgressBar
          variant="strip"
          value={status?.done ?? 0}
          max={status?.total || 1}
          label="Update check progress"
        />
      )}

      {error && <p className="chapter-tip__error">{error}</p>}
    </div>
  );
}