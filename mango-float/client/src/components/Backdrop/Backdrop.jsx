// File: client/src/components/Backdrop/Backdrop.jsx
// Purpose: Fixed layer of graham-cracker shapes that drift as the page scrolls (CSS only).

import './Backdrop.css';

const CRACKERS = ['a', 'b', 'c', 'd'];

export default function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      {CRACKERS.map((name) => (
        <span key={name} className={`backdrop__cracker backdrop__cracker--${name}`}>
            <span className="backdrop__square" />
            <span className="backdrop__square" />
        </span>
        ))}
    </div>
  );
}