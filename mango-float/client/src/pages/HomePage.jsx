// File: client/src/pages/HomePage.jsx
// Purpose: Dashboard front page: spotlight, new-chapter and reading rails, shelf stats, and a how-it-works guide.

import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { usePersistentFlag } from '../hooks/usePersistentFlag.js';
import FloatLoader from '../components/FloatLoader/FloatLoader.jsx';
import SpotlightHero from '../components/SpotlightHero/SpotlightHero.jsx';
import CoverRail from '../components/CoverRail/CoverRail.jsx';
import ShelfStats from '../components/ShelfStats/ShelfStats.jsx';
import GuideCards from '../components/GuideCards/GuideCards.jsx';
import ShelfInsights from '../components/ShelfInsights/ShelfInsights.jsx';
import './HomePage.css';

export default function HomePage() {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAdult] = usePersistentFlag('mangoFloat.showAdult', false);

  useEffect(() => {
    api
      .listMedia()
      .then(setMedia)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  // Adult entries stay off the front page unless the adult toggle is on.
  const visible = useMemo(
    () => media.filter((item) => showAdult || !item.isAdult),
    [media, showAdult]
  );

  const fresh = visible.filter((item) => item.hasNewChapter);
  const reading = visible.filter((item) => item.readingStatus === 'continuing').slice(0, 20);
  const featured = fresh[0] ?? visible.find((item) => item.starred) ?? visible[0];

  if (loading) return <FloatLoader label="Pouring your shelf" />;

  return (
    <div className="home">
      {error && <p className="home__error">{error}</p>}
      {featured && <SpotlightHero media={featured} />}

      <div className="home__columns">
        <div className="home__main">
          <CoverRail
            title="Fresh chapters"
            items={fresh}
            empty="Nothing new yet. Track a series and the daily check will flag it here."
          />
          <CoverRail
            title="Continue reading"
            items={reading}
            empty="No series marked as continuing yet."
          />
        </div>
        <aside className="home__side">
          <ShelfStats items={media} />
          <ShelfInsights items={visible} />
        </aside>
      </div>

      <GuideCards />
    </div>
  );
}