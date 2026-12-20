// File: client/src/components/Panel/Panel.jsx
// Purpose: Titled graham-framed panel used in the Home side column.

import './Panel.css';

export default function Panel({ title, children }) {
  return (
    <section className="panel">
      <h2 className="panel__title">{title}</h2>
      <div className="panel__body">{children}</div>
    </section>
  );
}