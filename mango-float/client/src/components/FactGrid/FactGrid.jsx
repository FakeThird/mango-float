// File: client/src/components/FactGrid/FactGrid.jsx
// Purpose: Label-over-value cells divided like a cracker sheet; shared by search results and library cards.

import './FactGrid.css';

export default function FactGrid({ facts, columns = 2 }) {
  return (
    <dl className={`fact-grid fact-grid--${columns}`}>
      {facts.map((fact) => (
        <div key={fact.label} className="fact-grid__cell">
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}