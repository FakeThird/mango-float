// File: client/src/pages/HomePage.jsx
// Purpose: Dashboard front page: adult toggle, spotlight carousel with the chapter-check tip, new-chapter and reading rails, shelf stats, and a how-it-works guide; 18+ covers blur instead of disappearing.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { usePersistentFlag } from '../hooks/usePersistentFlag.js';
import { useUpdateCheck } from '../hooks/useUpdateCheck.js';
import FloatLoader from '../components/FloatLoader/FloatLoader.jsx';
import AdultToggle from '../components/AdultToggle/AdultToggle.jsx';
import SpotlightHero from '../components/SpotlightHero/SpotlightHero.jsx';
import CoverRail from '../components/CoverRail/CoverRail.jsx';
import ShelfStats from '../components/ShelfStats/ShelfStats.jsx';
import GuideCards from '../components/GuideCards/GuideCards.jsx';
import ShelfInsights from '../components/ShelfInsights/ShelfInsights.jsx';
import MediaDetails from '../components/MediaDetails/MediaDetails.jsx';
import './HomePage.css';

const READING_LIMIT = 20;
const SPOTLIGHT_LIMIT = 6;

// New chapters first, then tracked series, then the rest; each series once.
function pickSpotlight(items) {
  const ranked = [
    ...items.filter((item) => item.hasNewChapter),
    ...items.filter((item) => item.starred),
    ...items,
  ];

  return [...new Map(ranked.map((item) => [item.id, item])).values()].slice(0, SPOTLIGHT_LIMIT);
}

export default function HomePage() {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [viewing, setViewing] = useState(null);
  const [showAdult, setShowAdult] = usePersistentFlag('mangoFloat.showAdult', false);

  const loadHome = useCallback(async () => {
    try {
      const data = await api.home();
      setMedia(data.items);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const check = useUpdateCheck(loadHome);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const spotlight = useMemo(() => pickSpotlight(media), [media]);

  async function handleMarkRead(item) {
    setBusyId(item.id);
    setError('');

    try {
      const updated = await api.updateMedia(item.id, { currentChapter: item.latestKnownChapter });
      setMedia((list) => list.map((entry) => (entry.id === updated.id ? updated : entry)));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  async function handleDetails(item) {
    setBusyId(item.id);
    setError('');

    try {
      setViewing(await api.getMedia(item.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  if (loading) return <FloatLoader label="Pouring your shelf" />;

  const fresh = media.filter((item) => item.hasNewChapter);
  const reading = media.filter((item) => item.readingStatus === 'continuing').slice(0, READING_LIMIT);

  return (
    <div className="home">
      <div className="home__toolbar">
        <AdultToggle checked={showAdult} onChange={setShowAdult} />
      </div>

      {error && <p className="home__error">{error}</p>}

      <SpotlightHero
        items={spotlight}
        showAdult={showAdult}
        check={{
          status: check.status,
          running: check.running,
          error: check.error,
          onCheck: check.start,
        }}
      />

      <div className="home__columns">
        <div className="home__main">
          <CoverRail
            title="Fresh chapters"
            items={fresh}
            showAdult={showAdult}
            busyId={busyId}
            onDetails={handleDetails}
            onMarkRead={handleMarkRead}
            empty="Nothing new yet. Track a series and the daily check will flag it here."
          />
          <CoverRail
            title="Continue reading"
            items={reading}
            showAdult={showAdult}
            busyId={busyId}
            onDetails={handleDetails}
            empty="No series marked as continuing yet."
          />
        </div>
        <aside className="home__side">
          <ShelfStats items={media} />
          <ShelfInsights items={media} />
        </aside>
      </div>

      <GuideCards />

      {viewing && (
        <MediaDetails media={viewing} showAdult={showAdult} onClose={() => setViewing(null)} />
      )}
    </div>
  );
}