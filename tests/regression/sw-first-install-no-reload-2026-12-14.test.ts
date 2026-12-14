/**
 * CA-53 root cause, 2026-12-14: on a FIRST service-worker install, sw.js's
 * clients.claim() fires controllerchange in every open tab of the site. The
 * registration used to reload each tab, and the reloaded tab re-read the
 * stored cookie choice, so an Accept in tab 1 started Google tags in tab 2.
 * A first install must not reload; a genuine update reloads once (visible
 * tabs at once, hidden tabs when they become visible).
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createControllerChangeHandler } from '@/components/pwa/ServiceWorkerRegistration';

function fakeDoc(state: 'visible' | 'hidden') {
  const listeners = new Set<() => void>();
  return {
    visibilityState: state as DocumentVisibilityState,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    fire() { for (const fn of [...listeners]) fn(); },
    listeners,
  };
}

describe('service worker controllerchange (first install vs update)', () => {
  it('first install (page was not controlled): never reloads, visible or hidden', () => {
    for (const state of ['visible', 'hidden'] as const) {
      const doc = fakeDoc(state);
      const reload = vi.fn();
      const h = createControllerChangeHandler({ hadController: false, reload, doc: doc as never });
      h.onControllerChange();
      h.onControllerChange();
      doc.visibilityState = 'visible';
      doc.fire();
      expect(reload).not.toHaveBeenCalled();
      expect(doc.listeners.size).toBe(0);
    }
  });

  it('update in a visible tab: reloads exactly once', () => {
    const doc = fakeDoc('visible');
    const reload = vi.fn();
    const h = createControllerChangeHandler({ hadController: true, reload, doc: doc as never });
    h.onControllerChange();
    h.onControllerChange();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('update in a hidden tab: waits, then reloads once when it becomes visible', () => {
    const doc = fakeDoc('hidden');
    const reload = vi.fn();
    const h = createControllerChangeHandler({ hadController: true, reload, doc: doc as never });
    h.onControllerChange();
    expect(reload).not.toHaveBeenCalled();
    doc.fire(); // still hidden
    expect(reload).not.toHaveBeenCalled();
    doc.visibilityState = 'visible';
    doc.fire();
    doc.fire();
    expect(reload).toHaveBeenCalledTimes(1);
    expect(doc.listeners.size).toBe(0);
  });

  it('dispose removes a pending visibility listener', () => {
    const doc = fakeDoc('hidden');
    const reload = vi.fn();
    const h = createControllerChangeHandler({ hadController: true, reload, doc: doc as never });
    h.onControllerChange();
    h.dispose();
    doc.visibilityState = 'visible';
    doc.fire();
    expect(reload).not.toHaveBeenCalled();
  });

  it('component captures the controller BEFORE register() and uses the handler', () => {
    const src = readFileSync(path.join(process.cwd(), 'components/pwa/ServiceWorkerRegistration.tsx'), 'utf8');
    const capture = src.indexOf('hadController: !!navigator.serviceWorker.controller');
    const register = src.indexOf(".register('/sw.js')");
    expect(capture).toBeGreaterThan(0);
    expect(register).toBeGreaterThan(capture);
    // the only reload call in the component is the one passed to the handler
    expect(src.match(/window\.location\.reload\(\)/g)?.length).toBe(1);
  });
});
