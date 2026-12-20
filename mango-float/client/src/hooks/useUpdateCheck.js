// File: client/src/hooks/useUpdateCheck.js
// Purpose: Tracks the update-check run: loads its status, starts a check, polls while it runs, and calls back when it finishes.

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';

const POLL_MS = 2000;

export function useUpdateCheck(onFinished) {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const finishedRef = useRef(onFinished);

  useEffect(() => {
    finishedRef.current = onFinished;
  });

  const refresh = useCallback(async () => {
    try {
      const next = await api.updateStatus();
      setStatus(next);
      return next;
    } catch (err) {
      setError(err.message);
      return null;
    }
  }, []);

  const running = Boolean(status?.running);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!running) return undefined;

    const timer = setInterval(async () => {
      const next = await refresh();
      if (next && !next.running) finishedRef.current?.();
    }, POLL_MS);

    return () => clearInterval(timer);
  }, [running, refresh]);

  const start = useCallback(async () => {
    setError('');

    try {
      const response = await api.runUpdateCheck();
      setStatus(response.status);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  return { status, running, error, start };
}