// File: client/src/components/GuideCards/GuideCards.jsx
// Purpose: Three rounded how-it-works cards that guide new visitors through search, track, and alerts.

import { Link } from 'react-router-dom';
import Icon from '../Icon/Icon.jsx';
import './GuideCards.css';

const STEPS = [
  {
    icon: 'search',
    title: 'Search every source',
    text: 'One search checks MAL, AniList, MangaDex, MangaUpdates and Pornhwa DB, then ranks the best match.',
    to: '/search',
    cta: 'Start searching',
  },
  {
    icon: 'bookmark',
    title: 'Track what you love',
    text: 'Rate it, set your chapter, and press Track to include it in the daily check.',
    to: '/library',
    cta: 'Open library',
  },
  {
    icon: 'bell',
    title: 'Get new-chapter alerts',
    text: 'Tracked series are checked daily, and anything new is spotlighted right here on Home.',
  },
];

export default function GuideCards() {
  return (
    <section className="guide">
      <h2>How Mango Float works</h2>
      <div className="guide__grid">
        {STEPS.map((step) => (
        <article key={step.title} className="guide__card">
            <span className="guide__icon">
            <Icon name={step.icon} />
            </span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
            {step.to && <Link to={step.to}>{step.cta}</Link>}
        </article>
        ))}
      </div>
    </section>
  );
}