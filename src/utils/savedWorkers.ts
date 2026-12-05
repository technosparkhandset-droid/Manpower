import { useState, useEffect, useCallback } from 'react';
import { Profile } from '../types';

export const SAVED_WORKERS_KEY = 'mph_saved_workers_v1';
const SAVED_WORKERS_EVENT = 'saved-workers-changed';
const MAX_SAVED_WORKERS = 15;

export interface SavedWorkerItem {
  id: string;
  slug: string;
  userId: string;
  fullName: string;
  primaryCategory: string;
  district?: string;
  serviceArea?: string;
  startingPrice?: number;
  rating: number;
  experienceYears: number;
  jobsCompleted: number;
  verified: boolean;
  profilePhoto?: string;
  phone?: string;
  savedAt: string;
}

export function loadSavedWorkers(): SavedWorkerItem[] {
  try {
    const raw = localStorage.getItem(SAVED_WORKERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedWorkerItem =>
        Boolean(item && typeof item.id === 'string' && typeof item.slug === 'string')
    );
  } catch {
    return [];
  }
}

export function persistSavedWorkers(items: SavedWorkerItem[]): void {
  try {
    localStorage.setItem(SAVED_WORKERS_KEY, JSON.stringify(items.slice(0, MAX_SAVED_WORKERS)));
    window.dispatchEvent(new CustomEvent(SAVED_WORKERS_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function toSavedWorkerItem(p: Partial<Profile> & { id: string; slug: string; fullName?: string; name?: string; userId?: string; verified?: boolean; numericRating?: number }): SavedWorkerItem {
  const hasReviews = Array.isArray(p.reviews) ? p.reviews.length > 0 : true;
  const resolvedRating = !hasReviews
    ? 0
    : typeof p.rating === 'number' && p.rating > 0
      ? p.rating
      : typeof p.numericRating === 'number' && p.numericRating > 0
        ? p.numericRating
        : 0;
  return {
    id: p.id,
    slug: p.slug,
    userId: p.user || p.userId || '',
    fullName: p.fullName || p.name || 'Worker',
    primaryCategory: p.primaryCategory || 'electrician',
    district: p.district || '',
    serviceArea: p.serviceArea || p.thana || '',
    startingPrice: typeof p.startingPrice === 'number' ? p.startingPrice : undefined,
    rating: resolvedRating,
    experienceYears: Number(p.experienceYears || 0),
    jobsCompleted: Number(p.jobsCompleted || 0),
    verified: Boolean(p.verified || p.verification?.nidVerified || p.verification?.approved),
    profilePhoto: p.profilePhoto || '',
    phone: p.phone,
    savedAt: new Date().toISOString(),
  };
}

export function toggleSavedWorker(item: SavedWorkerItem): SavedWorkerItem[] {
  const existing = loadSavedWorkers();
  const exists = existing.some((w) => w.id === item.id || w.slug === item.slug);
  const next = exists
    ? existing.filter((w) => w.id !== item.id && w.slug !== item.slug)
    : [item, ...existing].slice(0, MAX_SAVED_WORKERS);
  persistSavedWorkers(next);
  return next;
}

export function clearSavedWorkers(): void {
  persistSavedWorkers([]);
}

export function useSavedWorkers() {
  const [savedWorkers, setSavedWorkers] = useState<SavedWorkerItem[]>(() => loadSavedWorkers());

  useEffect(() => {
    const sync = () => setSavedWorkers(loadSavedWorkers());
    window.addEventListener(SAVED_WORKERS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SAVED_WORKERS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isSaved = useCallback(
    (idOrSlug: string) =>
      savedWorkers.some((w) => w.id === idOrSlug || w.slug === idOrSlug),
    [savedWorkers]
  );

  const toggle = useCallback(
    (
      item: Parameters<typeof toSavedWorkerItem>[0]
    ) => {
      const next = toggleSavedWorker(toSavedWorkerItem(item));
      setSavedWorkers(next);
      return next;
    },
    []
  );

  const remove = useCallback((idOrSlug: string) => {
    const next = loadSavedWorkers().filter((w) => w.id !== idOrSlug && w.slug !== idOrSlug);
    persistSavedWorkers(next);
    setSavedWorkers(next);
  }, []);

  const clear = useCallback(() => {
    clearSavedWorkers();
    setSavedWorkers([]);
  }, []);

  return {
    savedWorkers,
    savedCount: savedWorkers.length,
    isSaved,
    toggle,
    remove,
    clear,
  };
}
