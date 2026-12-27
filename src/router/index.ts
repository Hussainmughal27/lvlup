import { useSyncExternalStore } from 'react';

// Tiny hash router (#/plan). No dependency, works on any static host,
// and the phone's back button behaves like a normal app.

export type RoutePath =
  | '/'
  | '/train'
  | '/routines'
  | '/build'
  | '/plan'
  | '/exercises'
  | '/analytics'
  | '/discover'
  | '/music'
  | '/profile'
  | '/nutrition'
  | '/food'
  | '/workout'
  | '/summary'
  | '/welcome';

export const KNOWN_PATHS: RoutePath[] = [
  '/',
  '/train',
  '/routines',
  '/build',
  '/plan',
  '/exercises',
  '/analytics',
  '/discover',
  '/music',
  '/profile',
  '/nutrition',
  '/food',
  '/workout',
  '/summary',
  '/welcome',
];

const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((fn) => fn());
}

function readPath(): RoutePath {
  const raw = window.location.hash.replace(/^#/, '').split('?')[0] || '/';
  const path = raw.startsWith('/') ? raw : `/${raw}`;
  // Old links
  if (path === '/explore') return '/train';
  if (path === '/progress') return '/analytics';
  return (KNOWN_PATHS as string[]).includes(path) ? (path as RoutePath) : '/';
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('hashchange', emit);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('hashchange', emit);
  };
}

export function navigate(path: RoutePath, opts?: { replace?: boolean }): void {
  if (opts?.replace) {
    window.location.replace(`#${path}`);
  } else {
    window.location.hash = path;
  }
  // location is already updated; notify now instead of waiting for hashchange
  emit();
}

export function useRoute(): RoutePath {
  return useSyncExternalStore(subscribe, readPath, () => '/' as RoutePath);
}
