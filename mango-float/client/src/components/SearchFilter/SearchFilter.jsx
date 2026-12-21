// File: client/src/components/SearchFilter/SearchFilter.jsx
// Purpose: Search filter controls: which providers to use, and whether to use smart (AI) matching or show raw per-provider results.

import { PROVIDER_OPTIONS } from '../../constants/providers.js';
import './SearchFilter.css';

export default function SearchFilter({ options, onChange }) {
  function toggleProvider(key) {
    const selected = options.providers.includes(key)
      ? options.providers.filter((entry) => entry !== key)
      : [...options.providers, key];

    onChange({
      ...options,
      providers: PROVIDER_OPTIONS.map((provider) => provider.key).filter((entry) =>
        selected.includes(entry)
      ),
    });
  }

  return (
    <div className="search-filter">
      <fieldset className="search-filter__group">
        <legend>Providers</legend>
        {PROVIDER_OPTIONS.map((provider) => (
          <label key={provider.key} className="search-filter__option">
            <input
              type="checkbox"
              checked={options.providers.includes(provider.key)}
              onChange={() => toggleProvider(provider.key)}
            />
            {provider.label}
          </label>
        ))}
      </fieldset>

      <fieldset className="search-filter__group">
        <legend>Results</legend>
        <label className="search-filter__option">
          <input
            type="checkbox"
            checked={options.smart}
            onChange={(event) => onChange({ ...options, smart: event.target.checked })}
          />
          Smart match (AI ranking and merging)
        </label>
        <p className="search-filter__hint">
          Off: no AI, matching or merging. Each provider's results are listed separately.
        </p>
      </fieldset>
    </div>
  );
}