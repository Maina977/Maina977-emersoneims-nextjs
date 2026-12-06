'use client';

/**
 * Generator Oracle Showcase Section
 * Premium promotional section highlighting key features
 * Showcases advanced diagnostic capabilities
 *
 * DISCLAIMER: Generator Oracle is an independently developed diagnostic tool.
 * NOT affiliated with, endorsed by, or sponsored by any controller manufacturer.
 * All brand names are trademarks of their respective owners.
 */

import { useState, useEffect } from 'react';
import { m, AnimatePresence, LazyMotion, domAnimation } from 'framer-motion';
import Link from 'next/link';
import OracleDemoVideo from '@/components/generator-oracle/OracleDemoVideo';
import LiveBackendStatus, { useBackendHealth } from '@/components/generator-oracle/LiveBackendStatus';
import LiveFaultLookup from '@/components/generator-oracle/LiveFaultLookup';

// Advanced Features
const ADVANCED_FEATURES = [
  {
    icon: '🤖',
    /*
     * WAS: 'AI Predictive Failure' / 'Predicts component failures before
     * they happen' / 'Hours-to-failure prediction'. Nothing in this
     * repository predicts a time-to-failure, nothing has been validated
     * against field outcomes, and the ECM panels run in acknowledged
     * simulation mode. Presenting a demonstration as a live prediction is
     * the first thing an engineer would test us on. Replaced with what the
     * tool genuinely does.
     */
    title: 'Fault Code Diagnosis',
    description: 'Matches symptoms and codes against our hand-written alarm guides and the J1939 engine-code reference',
    stats: 'Cause and checks per code',
    color: '#06b6d4',
    benefit: 'Reduce unexpected downtime',
  },
  /*
   * The next three are TRAINING VIEWS. A website cannot read a customer's
   * engine, so they run on simulated values and must say so (2026-10-18 audit:
   * they were described as "real-time" tracking and analysis).
   */
  {
    icon: '🎮',
    title: '3D Engine Visualization',
    description: 'Animated engine with exterior, cutaway and X-ray views',
    stats: 'Training view',
    color: '#8b5cf6',
    benefit: 'See where each component sits',
  },
  {
    icon: '🌡️',
    title: 'Thermal Map',
    description: 'Shows where heat builds up in a running generator and why',
    stats: 'Training view, simulated values',
    color: '#ef4444',
    benefit: 'Know where to check first when it overheats',
  },
  {
    icon: '📊',
    title: 'Vibration Guide',
    description: 'Explains what each vibration frequency usually points to',
    stats: 'Training view, simulated spectrum',
    color: '#22c55e',
    benefit: 'Recognise bearing and alignment faults',
  },
  {
    icon: '🔮',
    title: 'Parts Finder',
    description: 'The parts usually involved in each fault',
    stats: 'We confirm price and availability',
    color: '#f59e0b',
    benefit: 'Find the right part quickly',
  },
  {
    icon: '📐',
    title: 'Professional Schematics',
    description: 'IEEE/IEC animated wiring diagrams',
    stats: '21 controllers, 7 circuit types',
    color: '#3b82f6',
    benefit: 'Clear electrical reference',
  },
];

// Core Features
const CORE_FEATURES = [
  /*
   * stat is filled from the live health response at render time. It briefly
   * held the literal string 'curated' after a bulk count removal, which put a
   * word in a tile sitting beside '10', '100%' and '7+'. A dash until the
   * fetch lands is honest; a word in a number slot is just broken.
   */
  { icon: '🔍', stat: null, label: 'OEM Controller Alarms', desc: 'Cited to maker documents' },
  { icon: '⚡', stat: '10', label: 'Controller Brands', desc: 'Wide compatibility' },
  { icon: '🔢', stat: 'J1939', label: 'Engine Codes', desc: 'SPN / FMI decoded' },
  /* "Offline Ready · 100% · No internet required" was removed (2026-10-18):
     sw-oracle.js caches only the page shell; fault lookups need the server. */
  { icon: '🌍', stat: '7+', label: 'Languages', desc: 'Including Arabic RTL' },
  { icon: '📱', stat: 'PWA', label: 'Install as App', desc: 'Phone, tablet, desktop' },
];

// Feature Highlights
const FEATURE_HIGHLIGHTS = [
  { feature: 'Multi-brand compatibility', description: 'Compatible with DSE, ComAp, Woodward, SmartGen, CAT PowerWizard, Datakom, Lovato, Siemens, ENKO and Volvo Penta VODIA controllers' },
  { feature: 'Plain-English alarm guides', description: 'Each controller alarm explained by our engineers, with likely causes and what to check, plus J1939 SPN/FMI engine codes decoded from the standard' },
  { feature: 'A real engineer behind it', description: 'Every result has a one-tap WhatsApp or phone route to an EmersonEIMS engineer' },
  { feature: 'Professional pricing', description: 'KES 20,000/year subscription with full support & updates' },
];

// Compatible controller models across the 10 supported brands.
// DISCLAIMER: Not affiliated with any manufacturer.
const COMPATIBLE_CONTROLLERS = [
  // DSE
  'DSE 4510', 'DSE 4610', 'DSE 5110', 'DSE 5210', 'DSE 7320', 'DSE 7510', 'DSE 7560', 'DSE 8610', 'DSE 8660',
  // ComAp
  'InteliLite IL-NT AMF25', 'InteliGen NTC', 'InteliSys NTC', 'InteliDrive',
  // Woodward
  'easYgen 3000', 'easYgen 3500', 'LS-5 Load Share', 'GCP-30',
  // SmartGen
  'HGM6100', 'HGM9500', 'HGM420', 'HGM5310',
  // CAT PowerWizard
  'PowerWizard 1.0', 'PowerWizard 2.0', 'PowerWizard 4.1',
  // Datakom
  'DKG-109', 'DKG-307', 'DKG-509', 'D-500', 'D-700',
  // Lovato
  'RGK600', 'RGK800', 'ATL600', 'ATL900',
  // Siemens
  'SICAM A8000', 'SIPROTEC 7SJ', 'SIPROTEC 7UT', 'SENTRON PAC',
  // ENKO
  'GCU-100', 'GCU-300', 'GCU-500', 'AMF-100', 'SYNC-100',
  // Volvo Penta VODIA
  'VODIA5', 'VODIA6', 'TAD730', 'TAD1640', 'D13', 'D16',
];

// Animated Counter Component
function AnimatedCounter({ value, suffix = '' }: { value: string; suffix?: string }) {
  const [displayValue, setDisplayValue] = useState('0');

  useEffect(() => {
    const numericPart = value.replace(/[^0-9]/g, '');
    const target = parseInt(numericPart) || 0;
    const duration = 2000;
    const steps = 60;
    const increment = target / steps;
    let current = 0;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current = Math.min(Math.round(increment * step), target);
      setDisplayValue(current.toLocaleString() + (value.includes('+') ? '+' : '') + suffix);

      if (step >= steps) clearInterval(timer);
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value, suffix]);

  return <span>{displayValue}</span>;
}

// Feature Card
function FeatureCard({ feature, index }: { feature: typeof ADVANCED_FEATURES[0]; index: number }) {
  return (
    <m.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1 }}
      className="relative group"
    >
      {/* Glow effect */}
      <div
        className="absolute -inset-1 rounded-2xl blur-xl opacity-0 group-hover:opacity-60 transition-opacity duration-500"
        style={{ backgroundColor: `${feature.color}30` }}
      />

      <div className="relative bg-slate-900/80 border border-slate-700 rounded-2xl p-6 hover:border-opacity-50 transition-all duration-300 h-full"
        style={{ borderColor: `${feature.color}50` }}
      >
        {/* Icon */}
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mb-4"
          style={{ backgroundColor: `${feature.color}20` }}
        >
          {feature.icon}
        </div>

        {/* Content */}
        <h4 className="text-xl font-bold text-white mb-2">{feature.title}</h4>
        <p className="text-slate-400 text-sm mb-3">{feature.description}</p>
        <p className="text-sm font-medium mb-4" style={{ color: feature.color }}>{feature.stats}</p>

        {/* Benefit */}
        <div className="pt-4 border-t border-slate-800">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-green-400">Benefit:</span>
            <span className="text-slate-400">{feature.benefit}</span>
          </div>
        </div>
      </div>
    </m.div>
  );
}

function GeneratorOracleShowcaseInner() {
  const [activeTab, setActiveTab] = useState<'features' | 'comparison'>('features');
  const health = useBackendHealth();

  // Stats are read from the live /api/generator-oracle/health response. They
  // are exact counts, so no "+" is appended; a dash shows until they load.
  const liveStats = health.status === 'connected' && health.totals
    ? [
        // Independent audit 2026-12-06 (O2/D1): cited counts only; the hand-written alarm rows are not served as meanings.
        { value: `${(health.totals.citedControllerAlarms ?? 0).toLocaleString('en-US')}`, label: 'OEM controller alarms (cited)', color: '#06b6d4' },
        { value: `${(health.totals.citedSpns ?? 0).toLocaleString('en-US')}`, label: 'J1939 SPNs (cited)', color: '#22c55e' },
        { value: `${health.totals.models}`, label: 'Controller models', color: '#f59e0b' },
        { value: `${health.totals.brands}`, label: 'Controller brands', color: '#8b5cf6' },
      ]
    : [
        { value: '—', label: 'OEM controller alarms (cited)', color: '#06b6d4' },
        { value: '—', label: 'J1939 SPNs (cited)', color: '#22c55e' },
        { value: '—', label: 'Controller models', color: '#f59e0b' },
        { value: '10', label: 'Controller brands', color: '#8b5cf6' },
      ];

  return (
    <section className="py-24 sm:py-32 bg-gradient-to-b from-black via-slate-950 to-black relative overflow-hidden">
      {/* Epic Animated Background */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Cyber grid */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(6,182,212,0.5) 1px, transparent 1px),
              linear-gradient(90deg, rgba(6,182,212,0.5) 1px, transparent 1px)
            `,
            backgroundSize: '80px 80px',
          }}
        />

        {/* Radial glows */}
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[150px]" />
        <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-amber-500/10 rounded-full blur-[150px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-purple-500/5 rounded-full blur-[200px]" />
      </div>

      <div className="max-w-7xl mx-auto px-6 sm:px-12 relative">
        {/* HERO HEADER - Market Dominance Statement */}
        <m.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          {/* Badge */}
          <m.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-3 px-6 py-3 mb-8 rounded-full bg-gradient-to-r from-amber-500/20 via-cyan-500/20 to-amber-500/20 border border-amber-500/50"
          >
            <span className="text-2xl">🔮</span>
            <span className="text-amber-400 text-lg font-black uppercase tracking-wider">
              Professional Diagnostic Tool
            </span>
          </m.div>

          <h2 className="text-5xl sm:text-6xl lg:text-7xl font-black text-white mb-6">
            <span className="text-transparent bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500 bg-clip-text">
              Generator Oracle
            </span>
          </h2>

          <p className="text-2xl sm:text-3xl text-slate-300 max-w-4xl mx-auto mb-6 font-light">
            Complete Generator Diagnostic Suite
          </p>

          <p className="text-lg text-slate-400 max-w-3xl mx-auto">
            Look up controller alarms and{' '}
            <span className="text-amber-400 font-bold">J1939 engine fault codes</span>, read the likely causes and
            what to check, and reach one of our engineers in one tap, across{' '}
            <span className="text-white font-bold">10 controller brands</span>.
          </p>

          {/* Live backend status — proves the engine is reachable */}
          <div className="max-w-2xl mx-auto mt-6">
            <LiveBackendStatus variant="banner" />
          </div>
        </m.div>

        {/* MASSIVE STATS ROW */}
        <m.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-20"
        >
          {liveStats.map((stat, idx) => (
            <m.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1 }}
              className="text-center p-6 bg-slate-900/50 rounded-2xl border border-slate-800"
            >
              <div className="text-4xl sm:text-5xl font-black mb-2" style={{ color: stat.color }}>
                {/^[\d,]+\+?$/.test(stat.value) ? (
                  <AnimatedCounter value={stat.value} />
                ) : (
                  stat.value
                )}
              </div>
              <div className="text-slate-400 text-sm font-medium">{stat.label}</div>
            </m.div>
          ))}
        </m.div>

        {/* CINEMATIC DEMO */}
        <m.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-20"
        >
          <div className="text-center mb-8">
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 border border-purple-500/30 rounded-full text-purple-400 text-sm font-bold">
              <m.span
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="w-3 h-3 bg-purple-500 rounded-full"
              />
              WATCH: See It In Action
            </span>
          </div>
          <OracleDemoVideo autoPlay={true} />
        </m.div>

        {/* LIVE FAULT-CODE LOOKUP — proves the backend is wired */}
        <m.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-20"
        >
          <div className="text-center mb-6">
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500/15 border border-cyan-500/30 rounded-full text-cyan-300 text-sm font-bold">
              <span className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" />
              TRY IT NOW · Live fault-code lookup
            </span>
            <p className="text-slate-400 text-sm mt-3 max-w-2xl mx-auto">
              Hits the same endpoint the diagnostic UI uses. Every result is read from the
              server-side fault index — no static lists, no demo data.
            </p>
          </div>
          <div className="max-w-4xl mx-auto">
            <LiveFaultLookup />
          </div>
        </m.div>

        {/* TAB NAVIGATION */}
        <div className="flex justify-center mb-12">
          <div className="inline-flex bg-slate-900/80 rounded-xl p-1 border border-slate-700">
            {[
              { id: 'features', label: 'Key Features', icon: '🚀' },
              { id: 'comparison', label: 'Why Choose Us', icon: '✓' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-6 py-3 rounded-lg font-bold text-sm transition-all ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* FEATURES GRID */}
        <AnimatePresence mode="wait">
          {activeTab === 'features' && (
            <m.div
              key="features"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16"
            >
              {ADVANCED_FEATURES.map((feature, idx) => (
                <FeatureCard key={feature.title} feature={feature} index={idx} />
              ))}
            </m.div>
          )}

          {activeTab === 'comparison' && (
            <m.div
              key="comparison"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-16"
            >
              <div className="grid md:grid-cols-2 gap-6">
                {FEATURE_HIGHLIGHTS.map((item, idx) => (
                  <m.div
                    key={item.feature}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="p-6 bg-slate-900/50 rounded-xl border border-slate-700"
                  >
                    <div className="flex items-start gap-4">
                      <span className="text-green-400 text-2xl">✓</span>
                      <div>
                        <h4 className="text-white font-bold mb-2">{item.feature}</h4>
                        <p className="text-slate-400 text-sm">{item.description}</p>
                      </div>
                    </div>
                  </m.div>
                ))}
              </div>

              {/* Value Statement */}
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="mt-8 p-6 bg-gradient-to-r from-cyan-500/10 via-purple-500/10 to-amber-500/10 border border-cyan-500/30 rounded-2xl text-center"
              >
                <p className="text-xl text-white font-bold mb-2">
                  Built for Professional Technicians
                </p>
                <p className="text-slate-400">
                  Generator Oracle combines fault-code lookup, step-by-step diagnostic guides and direct access to our engineers to help you troubleshoot faster.
                </p>
              </m.div>
            </m.div>
          )}
        </AnimatePresence>

        {/* CORE FEATURES ROW */}
        <m.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-16"
        >
          {CORE_FEATURES.map((feature, idx) => (
            <m.div
              key={feature.label}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.05 }}
              className="text-center p-4 bg-slate-900/50 rounded-xl border border-slate-800 hover:border-cyan-500/50 transition-colors"
            >
              <span className="text-2xl mb-2 block">{feature.icon}</span>
              {/*
                A null stat means "fill from live health" — currently only the
                fault-code tile. Renders a dash until the fetch resolves rather
                than a placeholder that could go stale.
              */}
              <div className="text-xl font-black text-cyan-400">
                {feature.stat ??
                  (health.status === 'connected' && health.totals
                    ? `${(health.totals.citedControllerAlarms ?? 0).toLocaleString('en-US')}`
                    : '—')}
              </div>
              <div className="text-white text-sm font-medium">{feature.label}</div>
              <div className="text-slate-500 text-xs">{feature.desc}</div>
            </m.div>
          ))}
        </m.div>

        {/* COMPATIBLE CONTROLLERS */}
        <m.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-16"
        >
          <h3 className="text-center text-lg font-bold text-white mb-6">
            {health.status === 'connected' && health.totals
              ? `${health.totals.models} Controller Models Across ${health.totals.brands} Brands`
              : 'Controller Models We Cover'}
          </h3>
          <div className="flex flex-wrap justify-center gap-2">
            {COMPATIBLE_CONTROLLERS.map((controller, i) => (
              <m.span
                key={controller}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.02 }}
                className="px-3 py-1.5 bg-slate-900/80 border border-slate-700 rounded-lg text-xs text-slate-300 hover:border-cyan-500/50 hover:text-cyan-400 transition-colors"
              >
                {controller}
              </m.span>
            ))}
          </div>
        </m.div>

        {/* FREE TRIAL MEGA BANNER */}
        <m.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="mb-12"
        >
          <div className="relative overflow-hidden bg-gradient-to-r from-green-500/20 via-emerald-500/30 to-green-500/20 border-2 border-green-500/50 rounded-3xl p-8 text-center">
            {/* Animated shine */}
            <m.div
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
              animate={{ x: ['-100%', '200%'] }}
              transition={{ duration: 3, repeat: Infinity, repeatDelay: 2 }}
            />

            <div className="relative">
              <div className="flex flex-wrap items-center justify-center gap-4 mb-4">
                <span className="text-5xl">🎉</span>
                <div>
                  <div className="text-3xl sm:text-4xl font-black text-white">FREE FOREVER TIER</div>
                  <div className="text-xl text-green-400 font-bold">No credit card · No expiry</div>
                </div>
                <span className="text-5xl">🎉</span>
              </div>
              <p className="text-slate-300 max-w-2xl mx-auto">
                Use Generator Oracle free — full access to the fault-code lookup, the diagnostic
                guides and all 10 supported controller brands. Built for technicians across Africa.
              </p>
              <p className="text-amber-400 font-bold mt-4">
                Pro plan available from KES 20,000/year (updates &amp; premium support)
              </p>
            </div>
          </div>
        </m.div>

        {/* CTA SECTION */}
        <m.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center"
        >
          <div className="inline-flex flex-col sm:flex-row gap-4 items-center">
            <Link
              href="/generator-oracle"
              className="group relative px-10 py-5 bg-gradient-to-r from-green-500 via-emerald-500 to-green-600 text-white font-black text-xl rounded-2xl hover:from-green-600 hover:via-emerald-600 hover:to-green-700 transition-all shadow-2xl shadow-green-500/30 overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-3">
                <span className="text-2xl">🔮</span>
                Launch Generator Oracle FREE
                <m.span
                  animate={{ x: [0, 8, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="text-2xl"
                >
                  →
                </m.span>
              </span>
              <m.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 2, repeat: Infinity, repeatDelay: 1 }}
              />
            </Link>
          </div>

          {/* WhatsApp Expert Help CTA */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center items-center">
            <a
              href="https://wa.me/254768860665?text=Hi%2C%20I%20need%20help%20with%20generator%20diagnostics"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-500 text-white font-semibold rounded-full transition-all hover:scale-105"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              Need Expert Help? WhatsApp Us
            </a>
            <a
              href="tel:+254768860665"
              className="inline-flex items-center gap-2 px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-full transition-all hover:scale-105"
            >
              📞 Call: +254 768 860 665
            </a>
          </div>

          <p className="text-slate-500 text-sm mt-8 max-w-2xl mx-auto">
            🔮 Fault-code lookup, diagnostic guides and <span className="text-cyan-400">training simulators</span> (3D engine, thermal and vibration views).
            <br />
            <span className="text-amber-400">Built for generator technicians in Africa.</span>
          </p>
        </m.div>

        {/* Trademark Disclaimer */}
        <m.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-16 pt-8 border-t border-slate-800"
        >
          <p className="text-slate-600 text-xs text-center max-w-4xl mx-auto leading-relaxed">
            <strong>Disclaimer:</strong> Generator Oracle is an independent diagnostic assistant developed by EmersonEIMS.
            Compatible with controllers from DSE (Deep Sea Electronics), ComAp, Woodward, SmartGen, Caterpillar PowerWizard,
            Datakom, Lovato Electric, Siemens, ENKO, and Volvo Penta VODIA.
            These are trademarks of their respective owners. This tool is not affiliated with or endorsed by these companies.
            Feature comparisons based on publicly available product specifications.
          </p>
        </m.div>
      </div>
    </section>
  );
}

/*
 * LIGHT ANIMATION MODE — 2026-09-11, for mobile speed.
 *
 * `motion.*` pulls in framer-motion's whole engine, including drag and
 * layout-projection code this component never uses. Every homepage section
 * did this, and because sections pre-mount within 200px of the viewport, the
 * first one below the hero dragged that engine onto every phone's first load.
 * `m.*` inside LazyMotion with `domAnimation` keeps every animation used here
 * (enter/exit, variants, hover, tap, whileInView) and drops the rest. Features
 * are synchronous so no animation can be missed while code is still loading.
 * The component body is unchanged — renamed GeneratorOracleShowcaseInner and wrapped here.
 */
export default function GeneratorOracleShowcase() {
  return (
    <LazyMotion features={domAnimation}>
      <GeneratorOracleShowcaseInner />
    </LazyMotion>
  );
}
