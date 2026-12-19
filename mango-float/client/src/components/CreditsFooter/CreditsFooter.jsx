// File: client/src/components/CreditsFooter/CreditsFooter.jsx
// Purpose: Footer crediting the metadata providers, as their terms require.

import './CreditsFooter.css';

const CREDITS = [
  { name: 'MyAnimeList', url: 'https://myanimelist.net' },
  { name: 'AniList', url: 'https://anilist.co' },
  { name: 'MangaDex', url: 'https://mangadex.org' },
  { name: 'MangaUpdates', url: 'https://www.mangaupdates.com' },
  { name: 'Pornhwa Database', url: 'https://pornhwadb.com' },
];

export default function CreditsFooter() {
  return (
    <footer className="credits">
      <span>Metadata from</span>
      {CREDITS.map((credit) => (
        <a key={credit.name} href={credit.url} target="_blank" rel="noopener noreferrer">
          {credit.name}
        </a>
      ))}
    </footer>
  );
}