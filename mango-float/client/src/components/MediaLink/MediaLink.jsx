// File: client/src/components/MediaLink/MediaLink.jsx
// Purpose: Link to a series' chapter source (new tab) or bookmark, falling back to the library when neither exists.

import { Link } from 'react-router-dom';

export default function MediaLink({ item, className, children, ...rest }) {
  const href = item.latestSourceUrl || item.bookmarkUrl;

  if (href) {
    return (
      <a className={className} href={href} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
      </a>
    );
  }

  return (
    <Link className={className} to="/library" {...rest}>
      {children}
    </Link>
  );
}