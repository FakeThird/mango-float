// File: client/src/components/ShelfInsights/ShelfInsights.jsx
// Purpose: Side panels under the shelf stats: reading mix, top genres, and top-rated series.

import Icon from '../Icon/Icon.jsx';
import Panel from '../Panel/Panel.jsx';
import { buildTopGenres, buildTopRated } from '../../utils/shelfStats.js';
import './ShelfInsights.css';

export default function ShelfInsights({ items }) {
  const genres = buildTopGenres(items);
  const topRated = buildTopRated(items);

  return (
    <>
      <Panel title="Top genres">
        {genres.length > 0 ? (
          <ul className="insights__genres">
            {genres.map((genre) => (
              <li key={genre.name} className="insights__genre">
                {genre.name}
                <span>{genre.count}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="insights__empty">Genres appear once series have metadata.</p>
        )}
      </Panel>

      <Panel title="Top rated">
        {topRated.length > 0 ? (
          <ol className="insights__ranked">
            {topRated.map((item, index) => (
              <li key={item.id} className="insights__ranked-row">
                <span className="insights__rank">{index + 1}</span>
                <span className="insights__name" title={item.title}>{item.title}</span>
                <span className="insights__score">
                  <Icon name="star" filled />
                  {item.rating}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="insights__empty">Rate a series to see it here.</p>
        )}
      </Panel>
    </>
  );
}