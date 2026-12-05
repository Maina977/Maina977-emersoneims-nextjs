/**
 * Speed fix 2026-12-05 (website audit, fix #5): less main-thread JavaScript on
 * first load, no feature removed. Source-level checks.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { onIdleAfterInteraction, INTERACTION_FALLBACK_MS } from '@/lib/loading/idleInteraction';

const read = (f: string) => readFileSync(join(__dirname, '..', '..', f), 'utf8');

describe('site-wide widgets', () => {
  const csc = read('components/layout/ClientSideComponents.tsx');
  const deferred = read('components/layout/DeferredComponents.tsx');
  const layout = read('app/layout.tsx');

  it('both widget hosts are still mounted by the root layout', () => {
    expect(layout).toMatch(/<ClientSideComponents \/>/);
    expect(layout).toMatch(/<DeferredComponents \/>/);
  });

  it('CookieConsent and WhatsApp still load at tier 1 (1 s idle), unchanged', () => {
    expect(csc).toMatch(/timers\.push\(scheduleIdle\(\(\) => setTier1\(true\), 1000\)\);/);
    expect(csc).toMatch(/\{tier1 && \(\s*<>\s*<CookieConsent \/>\s*\{!hideWhatsApp && <ClientWhatsApp \/>\}\s*<\/>\s*\)\}/);
  });

  it('protection layers and the PWA prompt wait for interaction + idle (tier 3)', () => {
    expect(csc).toMatch(/import \{ onIdleAfterInteraction \} from '@\/lib\/loading\/idleInteraction';/);
    expect(csc).toMatch(/onIdleAfterInteraction\(\(\) => setTier3\(true\)\)/);
    const block = csc.slice(csc.indexOf('{tier3 && !isHub && ('));
    expect(block.indexOf('{tier3 && !isHub && (')).toBe(0);
    const end = block.indexOf('</>');
    const tier3Block = block.slice(0, end);
    for (const w of ['<ContentProtection />', '<DMCAProtection', '<PWAInstallPrompt />']) {
      expect(tier3Block, w).toContain(w);
    }
  });

  it('the accessibility toolbar is still on every page: tier 1 with saved settings, else tier 3', () => {
    expect(csc).toContain("window.localStorage.getItem('accessibility-settings') !== null");
    expect(csc).toContain('const showA11y = (tier1 && a11ySaved) || tier3;');
    expect(csc).toContain('{showA11y && <AccessibilityWidget />}');
    // Alt+A before the widget loads still opens it.
    expect(csc).toContain('pendingA11yOpen.current = true;');
    expect(csc).toContain('btn.click()');
  });

  it('no widget was deleted: every dynamic import is still declared', () => {
    for (const p of [
      '@/components/security/ContentProtection',
      '@/components/security/DMCAProtection',
      '@/components/compliance/CookieConsent',
      '@/components/chat/ClientWhatsApp',
      '@/components/pwa/PWAInstallPrompt',
      '@/components/AccessibilityWidget',
      '@/components/pwa/ServiceWorkerRegistration',
    ]) {
      expect(csc, p).toContain(`dynamic(() => import('${p}'), { ssr: false })`);
    }
    expect(csc).toContain('{tier2 && <ServiceWorkerRegistration />}');
  });

  it('analytics stay as they were: layout trackers mounted, SEOEventTracker at tier 4', () => {
    expect(layout).toMatch(/import AnalyticsTracker from '@\/components\/AnalyticsTracker';/);
    expect(layout).toMatch(/import GoogleTags from '@\/components\/analytics\/GoogleTags';/);
    expect(layout).toMatch(/import WebVitalsReporter from '@\/components\/analytics\/WebVitalsReporter';/);
    expect(layout).toMatch(/<AnalyticsTracker/);
    expect(layout).toMatch(/<GoogleTags/);
    expect(layout).toMatch(/<WebVitalsReporter/);
    expect(deferred).toMatch(/timers\.push\(scheduleIdle\(\(\) => setTier4\(true\), 6000\)\);/);
    expect(deferred).toMatch(/\{tier4 && \(\s*<>\s*<SEOEventTracker \/>/);
  });
});

describe('onIdleAfterInteraction', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('does nothing before an interaction, then runs once after it (idle)', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const cancel = onIdleAfterInteraction(fn);
    vi.advanceTimersByTime(1000);
    expect(fn).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('keydown'));
    vi.advanceTimersByTime(3000);
    expect(fn).toHaveBeenCalledTimes(1);
    cancel();
  });

  it('runs after the fallback timeout with no interaction', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const cancel = onIdleAfterInteraction(fn);
    vi.advanceTimersByTime(INTERACTION_FALLBACK_MS - 1);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(3000);
    expect(fn).toHaveBeenCalledTimes(1);
    cancel();
  });

  it('cancel stops a pending run', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const cancel = onIdleAfterInteraction(fn);
    cancel();
    window.dispatchEvent(new Event('pointerdown'));
    vi.advanceTimersByTime(INTERACTION_FALLBACK_MS + 5000);
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('/aquascan-pro-v3', () => {
  const page = read('app/aquascan-pro-v3/page.tsx');
  const tool = read('app/aquascan-pro-v3/AquaScanProTool.tsx');
  const engine = read('external/borehole-ai-engine/src/index.tsx');

  it('the page is a server component; only the tool loader is client', () => {
    expect(page).not.toMatch(/^\s*['"]use client['"]/m);
    expect(tool).toMatch(/^'use client';/);
    expect(tool).toContain("() => import('@/components/aquascan-modules/AquaScanProV2')");
    expect(page).toContain("import AquaScanProV2 from './AquaScanProTool';");
    // Same visible pieces, same order.
    const order = ['<h1', '<AquaScanProV2 />', '<B2BCommercialBand profile={B2B_PROFILES.aquascanPro} />', '<ToolSeoContent tool="aquascan-pro-v3" headingLevel="h2" />'];
    const idx = order.map((s) => page.indexOf(s));
    idx.forEach((i, n) => expect(i, order[n]).toBeGreaterThan(-1));
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    expect(page).toContain('AquaScan Pro — free borehole pre-screen for Kenya');
    expect(page).toContain("import '@/external/borehole-ai-engine/src/styles.css';");
  });

  it('the analyzer still initialises on mount, unchanged (the form is enabled when it is ready)', () => {
    expect(engine).toMatch(/^import \{ BoreholeAnalyzer \} from '\.\/boreholeAnalyzer';/m);
    expect(engine).toMatch(/const ba = new BoreholeAnalyzer\(\);\s*await ba\.initialize\(\);/);
  });

  it('view-only panels are next/dynamic imports (ssr:false)', () => {
    expect(engine).toMatch(/^import dynamic from 'next\/dynamic';/m);
    for (const m of ['FieldEvidencePanel', 'SitePhotoWorkflow']) {
      expect(engine, m).not.toMatch(new RegExp(`^import \\{ ${m} \\} from`, 'm'));
      expect(engine, m).toMatch(new RegExp(`const ${m} = dynamic\\(\\s*\\(\\) => importWithRetry\\(\\(\\) => import\\('\\./${m}'\\)\\)\\.then\\(\\(m\\) => m\\.${m}\\),\\s*\\{ ssr: false, loading: panelPlaceholder \\}`));
    }
  });

  it('the pump-test time-series view is a static import (part of the result; exports read its rows)', () => {
    expect(engine).toMatch(/^import \{ PumpTestTimeSeriesView \} from '\.\/PumpTestTimeSeriesView';/m);
    expect(engine).not.toMatch(/const PumpTestTimeSeriesView = dynamic\(/);
    expect(engine).not.toMatch(/from '\.\/terrainMapper'/);
  });
});

describe('/services/[service] (motor-rewinding and the other service pages)', () => {
  const client = read('app/services/[service]/ServiceDetailClient.tsx');
  const diag = read('components/services/ServiceDiagnosticsPanel.tsx');
  const bible = read('components/services/ServiceBiblePanel.tsx');

  it('the hero text is not server-rendered at opacity 0', () => {
    const hero = client.slice(client.indexOf('{/* Hero Section */}'), client.indexOf('{/* Tab Content'));
    expect(hero).not.toMatch(/initial=\{\{\s*opacity:\s*0/);
    expect((hero.match(/<motion\.div\s+initial=\{false\}/g) || []).length).toBe(2);
    expect(client).toContain('<AnimatePresence mode="wait" initial={false}>');
  });

  it('the calculator and bible diagrams are next/dynamic and load when visible', () => {
    expect(diag).toContain("'motor-rewinding': dynamic(() => import('@/components/calculators/AdvancedMotorRewindingCalculator'), { ssr: false");
    expect(diag).toMatch(/<LazyOnVisible minHeight="min-h-\[600px\]" rootMargin="800px">\s*<Calculator \/>\s*<\/LazyOnVisible>/);
    expect(bible).toContain("const BibleDiagram = dynamic(() => import('./BibleDiagrams'), { ssr: false });");
    expect(bible).toMatch(/<LazyOnVisible minHeight="min-h-\[400px\]" rootMargin="800px">\s*<div className="grid md:grid-cols-2 gap-5">\s*\{bible\.diagrams\.map/);
  });
});

describe('/generators', () => {
  const g = read('app/generators/GeneratorsPageClient.tsx');

  it('no longer imports the components/generators barrel', () => {
    expect(g).not.toMatch(/from ["']@\/components\/generators["']/);
    expect(g).toContain('import SectionLead from "@/components/generators/SectionLead";');
    expect(g).toContain('import GeneratorCalculator from "@/components/generators/generatorscalculator";');
  });

  it('charts, calculators, the education panel and WebGL decorations are dynamic and mount when visible', () => {
    for (const [name, path] of [
      ['MTBFChart', '@/components/generators/MTBFChart'],
      ['ErrorFrequencyChart', '@/components/generators/ErrorFrequencyChart'],
      ['GeneratorSizingCalculator', '@/components/calculators/GeneratorSizingCalculator'],
      ['GeneratorSalesBooster', '@/components/generators/GeneratorSalesBooster'],
      ['SizingCalculatorNew', '@/components/generators/GeneratorSizingCalculator'],
      ['GeneratorEducationPanel', '@/components/generators/GeneratorEducationPanel'],
    ]) {
      expect(g, name).toContain(`const ${name} = dynamic(() => import('${path}')`);
    }
    expect(g).toMatch(/<LazyOnVisible[^>]*>\s*<div className="space-y-8">\s*<MTBFChart \/>\s*<ErrorFrequencyChart \/>/);
    expect(g).toMatch(/<LazyOnVisible[^>]*>\s*<GeneratorSizingCalculator \/>/);
    expect(g).toMatch(/<LazyOnVisible[^>]*>\s*<div className="grid lg:grid-cols-2 gap-8">\s*<GeneratorSalesBooster \/>\s*<SizingCalculatorNew \/>/);
    expect(g).toMatch(/<LazyOnVisible[^>]*>\s*<GeneratorEducationPanel \/>/);
    expect(g).toMatch(/<LazyOnVisible[^>]*>\s*<Suspense fallback=\{null\}>\s*<ErrorBoundary fallback=\{null\}>\s*<InteractiveBlobs/);
    expect(g).toMatch(/<LazyOnVisible[^>]*>\s*<Suspense fallback=\{null\}>\s*<ErrorBoundary fallback=\{null\}>\s*<AbstractFloatingShapes/);
  });

  it('the hero slideshow is untouched (owner rule)', () => {
    expect(g).toMatch(/GENERATOR_HERO_IMAGES\.map\(\(src, i\) => \(/);
    expect(g).toMatch(/setInterval\(\(\) => setIndex\(\(i\) => \(i \+ 1\) % GENERATOR_HERO_IMAGES\.length\), 4000\)/);
    expect(g).toContain('<GeneratorHeroSlides />');
    expect(g).not.toMatch(/<LazyOnVisible[^>]*>\s*<GeneratorHeroSlides/);
  });
});
