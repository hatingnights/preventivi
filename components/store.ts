'use client';

// The saved data, shared by every page of the app, plus the short messages shown to the user.
import { useSyncExternalStore } from 'react';
import { emptyState, normalizeState } from '../lib/data';
import type { State } from '../lib/types';

const KEY = 'preventivi:v2';

let cache: State | null = null;
let broken = false;
const listeners = new Set<() => void>();

function load(): State {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    return raw === null ? emptyState() : normalizeState(JSON.parse(raw));
  } catch {
    // Keep the unreadable text aside instead of overwriting it at the next save.
    try { if (raw !== null) localStorage.setItem(`${KEY}:illeggibile`, raw); } catch { /* storage blocked */ }
    return emptyState();
  }
}

const getState = () => (cache ??= load());

// Reads the saved data again before changing it, so another open tab is not overwritten.
export function update(change: (state: State) => State) {
  cache = change(broken ? getState() : load());
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
    broken = false;
  } catch {
    broken = true;
    notify('Non riesco a salvare: lo spazio del browser è pieno o bloccato. Esporta un backup.', true);
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    cache = load();
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

// null while the page is being built and before the browser has read its storage.
export const useStore = () => useSyncExternalStore(subscribe, getState, () => null);

export interface Notice { id: number; text: string; error: boolean }

let notice: Notice | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const noticeListeners = new Set<() => void>();
const publish = (next: Notice | null) => {
  notice = next;
  noticeListeners.forEach((listener) => listener());
};

export function notify(text: string, error = false) {
  clearTimeout(timer);
  publish({ id: Date.now(), text, error });
  timer = setTimeout(() => publish(null), 4500);
}

export const useNotice = () => useSyncExternalStore(
  (listener) => {
    noticeListeners.add(listener);
    return () => noticeListeners.delete(listener);
  },
  () => notice,
  () => null,
);
