// File: client/src/hooks/usePersistentFlag.js
// Purpose: Boolean state saved in localStorage under a key; falls back to memory when storage is blocked.

import { useEffect, useState } from 'react';

export function usePersistentFlag(key, initial = false) {
  const [flag, setFlag] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? initial : saved === '1';
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, flag ? '1' : '0');
    } catch {
      /* storage unavailable, the flag stays in memory */
    }
  }, [key, flag]);

  return [flag, setFlag];
}