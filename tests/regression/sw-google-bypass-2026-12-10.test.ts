/**
 * r21 production verification 2026-12-10 (prod-c-accept-all): after the CSP allowed www.google.com and
 * www.google.co.ke, the Google Ads audience pixel /pagead/1p-user-list/<id>/ went through public/sw.js as an
 * image request and was cached (cacheFirst into IMAGES_CACHE). The worker must leave every Google host to the
 * browser: it must not call event.respondWith for them. Our own requests must still be handled.
 * The real sw.js is executed in a sandbox with a fake service-worker global.
 */
import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import vm from 'vm';

type Listener = (event: unknown) => void;

function loadWorker() {
  const listeners: Record<string, Listener[]> = {};
  const self = {
    addEventListener: (type: string, fn: Listener) => { (listeners[type] ||= []).push(fn); },
    location: { origin: 'https://www.emersoneims.com' },
    clients: { matchAll: async () => [], claim: async () => undefined },
    skipWaiting: async () => undefined,
    registration: { showNotification: async () => undefined },
  };
  const caches = { open: async () => ({ match: async () => undefined, put: async () => undefined, addAll: async () => undefined }), keys: async () => [], match: async () => undefined, delete: async () => true };
  const sandbox = { self, caches, URL, Response, Request, Headers, fetch: async () => new Response(''), console, setTimeout, clearTimeout, Promise, Date, Math, JSON };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(process.cwd(), 'public/sw.js'), 'utf8'), sandbox);
  return listeners.fetch?.[0];
}

function handled(fetchListener: Listener, url: string, destination = 'image', mode = 'no-cors') {
  let responded = false;
  const request = { url, method: 'GET', destination, mode, referrer: 'https://www.emersoneims.com/', headers: new Headers() };
  fetchListener({ request, respondWith: (p: Promise<unknown>) => { responded = true; Promise.resolve(p).catch(() => undefined); }, waitUntil: () => undefined });
  return responded;
}

describe('service worker leaves every Google host to the browser', () => {
  const fetchListener = loadWorker();

  it('registers a fetch listener', () => {
    expect(typeof fetchListener).toBe('function');
  });

  const googleUrls = [
    'https://www.google.com/pagead/1p-user-list/16547857525/?random=1&en=gtag.config',
    'https://www.google.co.ke/pagead/1p-user-list/16547857525/?random=1',
    'https://www.google.de/pagead/1p-user-list/16547857525/',
    'https://www.googletagmanager.com/gtag/js?id=G-1YQPD7PN51',
    'https://www.google-analytics.com/g/collect?v=2',
    'https://region1.analytics.google.com/g/collect?v=2',
    'https://googleads.g.doubleclick.net/pagead/viewthroughconversion/16547857525/',
    'https://td.doubleclick.net/td/rul/16547857525',
    'https://pagead2.googlesyndication.com/ccm/collect?tid=AW-16547857525',
    'https://www.googleadservices.com/pagead/conversion/16547857525/',
  ];
  for (const u of googleUrls) {
    it(`does not intercept ${new URL(u).hostname}${new URL(u).pathname}`, () => {
      expect(handled(fetchListener!, u)).toBe(false);
      expect(handled(fetchListener!, u, 'script')).toBe(false);
    });
  }

  it('still handles our own images and static chunks', () => {
    expect(handled(fetchListener!, 'https://www.emersoneims.com/images/logo.png')).toBe(true);
    expect(handled(fetchListener!, 'https://www.emersoneims.com/_next/static/chunks/a.js', 'script')).toBe(true);
  });

  it('does not treat look-alike hosts as Google', () => {
    // the bypass must not widen to unrelated hosts by accident: a look-alike image host is still handled
    expect(handled(fetchListener!, 'https://notgoogle.com/photo.png')).toBe(true);
    expect(handled(fetchListener!, 'https://google.com.example.org/photo.png')).toBe(true);
  });
});
