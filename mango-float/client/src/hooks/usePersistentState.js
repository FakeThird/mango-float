// File: client/src/hooks/usePersistentState.js
// Purpose: State saved in localStorage as JSON under a key, with an optional normalizer; falls back to memory when storage is blocked.

import { useEffect, useState } from 'react';

export function usePersistentState(key, initial, normalize = (value) => value) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? initial : normalize(JSON.parse(saved));
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable, the value stays in memory */
    }
  }, [key, value]);

  return [value, setValue];
}