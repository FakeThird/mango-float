// File: client/src/components/Modal/Modal.jsx
// Purpose: Overlay dialog with a title bar; closes on Escape, close button, or overlay click.

import { useEffect } from 'react';
import Icon from '../Icon/Icon.jsx';
import './Modal.css';

export default function Modal({ title, onClose, children }) {
  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="modal__overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal__panel">
        <header className="modal__header">
          <h2 className="modal__title">{title}</h2>
          <button type="button" className="modal__close" aria-label="Close" onClick={onClose}>
            <button type="button" className="modal__close" aria-label="Close" onClick={onClose}>
              <Icon name="x" />
            </button>
          </button>
        </header>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  );
}