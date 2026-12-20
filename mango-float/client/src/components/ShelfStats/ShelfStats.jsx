// File: client/src/components/ShelfStats/ShelfStats.jsx
// Purpose: Side panel of floating stat bubbles summarizing the library.

import { buildShelfStats } from '../../utils/shelfStats.js';
import Panel from '../Panel/Panel.jsx';
import './ShelfStats.css';

export default function ShelfStats({ items }) {
  const stats = buildShelfStats(items);

  return (
    <Panel title="Your shelf">
        <ul className="shelf-stats__grid">
        {stats.map((stat) => (
            <li key={stat.label} className="shelf-stats__tile">
            <strong>{stat.value}</strong>
            <span>{stat.label}</span>
            </li>
        ))}
        </ul>
    </Panel>
    );
}