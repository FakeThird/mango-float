// File: client/src/components/StarRating/StarRating.jsx
// Purpose: Editable 1-10 star rating; clicking the current value clears it to 0.

import './StarRating.css';
import Icon from '../Icon/Icon.jsx';

const MAX_STARS = 10;

export default function StarRating({ value, onChange }) {
  return (
    <div className="star-rating" role="group" aria-label={`Rating ${value} of ${MAX_STARS}`}>
      {Array.from({ length: MAX_STARS }, (_, index) => {
        const star = index + 1;
        const className =
          star <= value ? 'star-rating__star star-rating__star--on' : 'star-rating__star';

        return (
          <button
            key={star}
            type="button"
            className={className}
            aria-label={`${star} stars`}
            onClick={() => onChange(star === value ? 0 : star)}
          >
            <Icon name="star" filled={star <= value} />
          </button>
        );
      })}
    </div>
  );
}