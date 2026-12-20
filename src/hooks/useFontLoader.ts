import { useEffect, useMemo, useRef, useState } from 'react';
import { buildGoogleFontsUrl, fontRequestsForSystem, mergeFontRequests as mergeFontRequestsFromEngine, type FontFaceRequest } from '../engine/export';
import type { FontRecord, GeneratedSystem } from '../engine/types';

/* -------------------------------------------------------------------------- */
/*  Google Fonts dynamic stylesheet loader                                    */
/* -------------------------------------------------------------------------- */

type LinkStatus = 'loading' | 'loaded' | 'error';

interface ManagedLink {
  url: string;
  element: HTMLLinkElement;
  status: LinkStatus;
  listeners: Set<(status: LinkStatus) => void>;
}

const registry = new Map<string, ManagedLink>();

function ensureLink(url: string, onChange: (status: LinkStatus) => void): () => void {
  let entry = registry.get(url);
  if (!entry) {
    const element = document.createElement('link');
    element.rel = 'stylesheet';
    element.href = url;
    element.dataset.kernelFonts = 'true';
    entry = { url, element, status: 'loading', listeners: new Set() };
    const current = entry;
    element.addEventListener('load', () => {
      current.status = 'loaded';
      current.listeners.forEach((listener) => listener('loaded'));
    });
    element.addEventListener('error', () => {
      current.status = 'error';
      current.listeners.forEach((listener) => listener('error'));
    });
    document.head.appendChild(element);
    registry.set(url, current);
  }
  entry.listeners.add(onChange);
  onChange(entry.status);
  return () => {
    entry?.listeners.delete(onChange);
  };
}

function pruneLinks(activeUrl: string): void {
  for (const [url, entry] of registry) {
    if (url === activeUrl) continue;
    entry.element.remove();
    registry.delete(url);
  }
}

export interface FontLoadState {
  status: 'loading' | 'loaded' | 'error' | 'idle';
  url: string;
}

/**
 * Loads exactly the fonts the UI needs right now. One stylesheet per active
 * view, deduped and pruned when the active system changes.
 */
export function useFontLoader(requests: FontFaceRequest[]): FontLoadState {
  const url = useMemo(() => buildGoogleFontsUrl(requests), [requests]);
  const [state, setState] = useState<FontLoadState>({ status: url ? 'loading' : 'idle', url });
  const urlRef = useRef(url);

  useEffect(() => {
    urlRef.current = url;
    if (!url) {
      setState({ status: 'idle', url: '' });
      pruneLinks('');
      return;
    }
    setState({ status: registry.get(url)?.status ?? 'loading', url });
    const detach = ensureLink(url, (status) => {
      if (urlRef.current === url) setState({ status, url });
      if (status === 'loaded' && urlRef.current === url) pruneLinks(url);
    });
    return detach;
  }, [url]);

  return state;
}

export function mergeFontRequests(requests: FontFaceRequest[]): FontFaceRequest[] {
  return mergeFontRequestsFromEngine(requests);
}

/* -------------------------------------------------------------------------- */
/*  Request builders                                                          */
/* -------------------------------------------------------------------------- */

export function requestsForSystem(system: GeneratedSystem): FontFaceRequest[] {
  return mergeFontRequests(fontRequestsForSystem(system));
}

export function requestsForFont(font: FontRecord): FontFaceRequest[] {
  return [{ font, weights: [...font.weights], italic: font.hasItalic }];
}

export function requestsForSystems(systems: GeneratedSystem[]): FontFaceRequest[] {
  return mergeFontRequests(systems.flatMap((system) => fontRequestsForSystem(system)));
}
