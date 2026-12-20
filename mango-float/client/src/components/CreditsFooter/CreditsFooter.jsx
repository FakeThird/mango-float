// File: client/src/components/CreditsFooter/CreditsFooter.jsx
// Purpose: Graham-band footer with the brand and linked credits for each metadata provider, as their terms require.

import Icon from '../Icon/Icon.jsx';
import './CreditsFooter.css';

const CREDITS = [
  { name: 'MyAnimeList', url: 'https://myanimelist.net', note: 'Synopsis, scores, dates' },
  { name: 'AniList', url: 'https://anilist.co', note: 'Tags, staff, source material' },
  { name: 'MangaDex', url: 'https://mangadex.org', note: 'Alternative titles, chapters' },
  { name: 'MangaUpdates', url: 'https://www.mangaupdates.com', note: 'Latest chapters, publishers' },
  { name: 'Pornhwa Database', url: 'https://pornhwadb.com', note: 'Adult series data' },
];

export default function CreditsFooter() {
  return (
    <footer className="credits">
      <div className="credits__inner container">
        <div className="credits__brand">
          <span className="credits__logo">
            <Icon name="layers" />
          </span>
          <div>
            <p className="credits__name">Mango Float</p>
            <p className="credits__tagline">Every chapter, one layer at a time.</p>
          </div>
        </div>

        <div>
          <h2 className="credits__heading">Metadata from</h2>
          <ul className="credits__list">
            {CREDITS.map((credit) => (
              <li key={credit.name}>
                <a className="credits__link" href={credit.url} target="_blank" rel="noopener noreferrer">
                  <span className="credits__source">{credit.name}</span>
                  <span className="credits__note">{credit.note}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="credits__legal container">
        A personal project, not affiliated with any provider above. Data and covers belong to their sources.
      </p>
    </footer>
  );
}