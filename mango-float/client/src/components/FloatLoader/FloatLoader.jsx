// File: client/src/components/FloatLoader/FloatLoader.jsx
// Purpose: Waiting animation of a glass layering graham, cream, and mango while data loads.

import './FloatLoader.css';

export default function FloatLoader({ label = 'Layering your float' }) {
  return (
    <div className="float-loader" role="status" aria-live="polite">
        <div className="float-loader__glass">
            <span className="float-loader__layer float-loader__layer--graham" />
            <span className="float-loader__layer float-loader__layer--cream" />
            <span className="float-loader__layer float-loader__layer--mango" />
        </div>
        <p className="float-loader__label">
        {label}
        <span className="float-loader__dots" />
        </p>
    </div>
  );
}