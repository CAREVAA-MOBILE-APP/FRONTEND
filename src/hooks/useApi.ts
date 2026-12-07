import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

// Loads data from the backend and keeps loading / error / pull-to-refresh state.
// refetchOnFocus reloads quietly when the screen is shown again (e.g. after booking or cancelling).
export function useApi<T>(fn: () => Promise<T>, deps: unknown[] = [], { refetchOnFocus = false, enabled = true } = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(enabled);
  const [refreshing, setRefreshing] = useState(false);
  const alive = useRef(true);
  const seq = useRef(0);
  const first = useRef(true);
  const fnRef = useRef(fn);
  useEffect(() => { fnRef.current = fn; });

  const run = useCallback(async (mode: 'load' | 'refresh' | 'quiet') => {
    const n = ++seq.current;
    if (mode === 'load') setLoading(true);
    if (mode === 'refresh') setRefreshing(true);
    try {
      const r = await fnRef.current();
      if (alive.current && n === seq.current) { setData(r); setError(null); }
    } catch (e) {
      if (alive.current && n === seq.current && mode !== 'quiet') setError(e);
    } finally {
      if (alive.current && n === seq.current) { setLoading(false); setRefreshing(false); }
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data is the purpose of this hook
    if (enabled) run('load');
    return () => { alive.current = false; };
  }, [enabled, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps

  useFocusEffect(useCallback(() => {
    if (first.current) { first.current = false; return; }
    if (refetchOnFocus && enabled) run('quiet');
  }, [refetchOnFocus, enabled, run]));

  return { data, setData, error, loading, refreshing, reload: () => run('load'), refresh: () => run('refresh') };
}
