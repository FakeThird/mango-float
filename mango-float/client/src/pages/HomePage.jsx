// File: client/src/pages/HomePage.jsx
// Purpose: Dashboard front page: update status, spotlight, new-chapter and reading rails, shelf stats, and a how-it-works guide; every panel follows the adult toggle.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { usePersistentFlag } from '../hooks/usePersistentFlag.js';
import { useUpdateCheck } from '../hooks/useUpdateCheck.js';
import FloatLoader from '../components/FloatLoader/FloatLoader.jsx';
import AdultToggle from '../components/AdultToggle/AdultToggle.jsx';
import NewChapterBanner from '../components/NewChapterBanner/NewChapterBanner.jsx';
import SpotlightHero from '../components/SpotlightHero/SpotlightHero.jsx';
import CoverRail from '../components/CoverRail/CoverRail.jsx';
import ShelfStats from '../components/ShelfStats/ShelfStats.jsx';
import GuideCards from '../components/GuideCards/GuideCards.jsx';
import ShelfInsights from '../components/ShelfInsights/ShelfInsights.jsx';
import MediaDetails from '../components/MediaDetails/MediaDetails.jsx';
import './HomePage.css';

const READING_LIMIT = 20;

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

  // Adult entries stay out of every panel unless the adult toggle is on.
  const visible = useMemo(
    () => media.filter((item) => showAdult || !item.isAdult),
    [media, showAdult]
  );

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

  const fresh = visible.filter((item) => item.hasNewChapter);
  const reading = visible.filter((item) => item.readingStatus === 'continuing').slice(0, READING_LIMIT);
  const featured = fresh[0] ?? visible.find((item) => item.starred) ?? visible[0];

  return (
    <div className="home">
      <div className="home__toolbar">
        <NewChapterBanner
          status={check.status}
          running={check.running}
          error={check.error}
          onCheck={check.start}
        />
        <AdultToggle checked={showAdult} onChange={setShowAdult} />
      </div>

      {error && <p className="home__error">{error}</p>}
      {featured && <SpotlightHero media={featured} />}

      <div className="home__columns">
        <div className="home__main">
          <CoverRail
            title="Fresh chapters"
            items={fresh}
            busyId={busyId}
            onDetails={handleDetails}
            onMarkRead={handleMarkRead}
            empty="Nothing new yet. Track a series and the daily check will flag it here."
          />
          <CoverRail
            title="Continue reading"
            items={reading}
            busyId={busyId}
            onDetails={handleDetails}
            empty="No series marked as continuing yet."
          />
        </div>
        <aside className="home__side">
          <ShelfStats items={visible} />
          <ShelfInsights items={visible} />
        </aside>
      </div>

      <GuideCards />

      {viewing && <MediaDetails media={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}