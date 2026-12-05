import { useState, useEffect, useCallback } from 'react';

export interface SearchHistoryItem {
  query: string;
  updatedAt: number;
}

export const DEFAULT_SEARCH_HISTORY_KEY = 'mph_search_history_v1';
const SEARCH_HISTORY_EVENT = 'mph-search-history-updated';
const MAX_HISTORY_ITEMS = 8;

const canUseStorage = (): boolean => {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
};

export const loadSearchHistory = (
  storageKey: string = DEFAULT_SEARCH_HISTORY_KEY
): SearchHistoryItem[] => {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const valid: SearchHistoryItem[] = [];

    for (const entry of parsed) {
      const q =
        typeof entry === 'string'
          ? entry.trim()
          : entry && typeof entry.query === 'string'
          ? entry.query.trim()
          : '';
      if (!q) continue;
      const lower = q.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      valid.push({
        query: q,
        updatedAt:
          typeof entry?.updatedAt === 'number' && !Number.isNaN(entry.updatedAt)
            ? entry.updatedAt
            : Date.now(),
      });
      if (valid.length >= MAX_HISTORY_ITEMS) break;
    }

    return valid;
  } catch {
    return [];
  }
};

const persistSearchHistory = (
  items: SearchHistoryItem[],
  storageKey: string = DEFAULT_SEARCH_HISTORY_KEY
): SearchHistoryItem[] => {
  const sliced = items.slice(0, MAX_HISTORY_ITEMS);
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(sliced));
      window.dispatchEvent(
        new CustomEvent(SEARCH_HISTORY_EVENT, { detail: { storageKey, items: sliced } })
      );
    } catch {
      // Ignore storage quota or private-mode errors gracefully
    }
  }
  return sliced;
};

export const saveSearchQuery = (
  rawQuery: string,
  storageKey: string = DEFAULT_SEARCH_HISTORY_KEY
): SearchHistoryItem[] => {
  const trimmed = rawQuery.trim().replace(/\s+/g, ' ');
  if (!trimmed) return loadSearchHistory(storageKey);

  const existing = loadSearchHistory(storageKey);
  const filtered = existing.filter(
    (item) => item.query.toLowerCase() !== trimmed.toLowerCase()
  );
  const next: SearchHistoryItem[] = [
    { query: trimmed, updatedAt: Date.now() },
    ...filtered,
  ];
  return persistSearchHistory(next, storageKey);
};

export const removeSearchQuery = (
  queryToRemove: string,
  storageKey: string = DEFAULT_SEARCH_HISTORY_KEY
): SearchHistoryItem[] => {
  const target = queryToRemove.trim().toLowerCase();
  const existing = loadSearchHistory(storageKey);
  const next = existing.filter((item) => item.query.toLowerCase() !== target);
  return persistSearchHistory(next, storageKey);
};

export const clearSearchHistory = (
  storageKey: string = DEFAULT_SEARCH_HISTORY_KEY
): SearchHistoryItem[] => {
  return persistSearchHistory([], storageKey);
};

export const useSearchHistory = (storageKey: string = DEFAULT_SEARCH_HISTORY_KEY) => {
  const [history, setHistory] = useState<SearchHistoryItem[]>(() =>
    loadSearchHistory(storageKey)
  );

  useEffect(() => {
    setHistory(loadSearchHistory(storageKey));

    const handleCustomSync = (ev: Event) => {
      const detail = (ev as CustomEvent<{ storageKey?: string; items?: SearchHistoryItem[] }>).detail;
      if (!detail || !detail.storageKey || detail.storageKey === storageKey) {
        setHistory(detail?.items || loadSearchHistory(storageKey));
      }
    };

    const handleStorageSync = (ev: StorageEvent) => {
      if (ev.key === storageKey || ev.key === null) {
        setHistory(loadSearchHistory(storageKey));
      }
    };

    window.addEventListener(SEARCH_HISTORY_EVENT, handleCustomSync);
    window.addEventListener('storage', handleStorageSync);
    return () => {
      window.removeEventListener(SEARCH_HISTORY_EVENT, handleCustomSync);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, [storageKey]);

  const addQuery = useCallback(
    (query: string) => {
      const next = saveSearchQuery(query, storageKey);
      setHistory(next);
    },
    [storageKey]
  );

  const removeQuery = useCallback(
    (query: string) => {
      const next = removeSearchQuery(query, storageKey);
      setHistory(next);
    },
    [storageKey]
  );

  const clearHistory = useCallback(() => {
    const next = clearSearchHistory(storageKey);
    setHistory(next);
  }, [storageKey]);

  return { history, addQuery, removeQuery, clearHistory };
};
