// File: client/src/components/FilterMenu/FilterMenu.jsx
// Purpose: Filter button with a dropdown panel for filter controls; shows the active filter count and a reset action; closes on outside click or Escape.

import { useEffect, useId, useRef, useState } from 'react';
import Icon from '../Icon/Icon.jsx';
import './FilterMenu.css';

export default function FilterMenu({ activeCount = 0, onReset, children }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return undefined;

    const handlePointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);

    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div className="filter-menu" ref={rootRef}>
      <button
        type="button"
        className="filter-menu__button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        <Icon name="filter" />
        Filter
        {activeCount > 0 && <span className="filter-menu__count">{activeCount}</span>}
      </button>

      {open && (
        <div className="filter-menu__panel" id={panelId} role="group" aria-label="Filters">
          {children}
          {onReset && (
            <div className="filter-menu__footer">
              <button
                type="button"
                className="filter-menu__reset"
                disabled={activeCount === 0}
                onClick={onReset}
              >
                Reset filters
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}