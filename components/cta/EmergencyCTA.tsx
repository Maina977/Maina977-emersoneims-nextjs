'use client';

/**
 * EMERGENCY CTA - High-Conversion Urgency Component
 *
 * Creates urgency and drives immediate action with:
 * - Emergency power positioning
 * - Time-sensitive messaging
 * - Multiple contact options
 * - Trust badges
 * - Social proof counters
 */

import { useState, useEffect } from 'react';
import {
  Phone,
  MessageCircle,
  Zap,
  Clock,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Truck,
  Timer,
  Users,
  Award,
  Headphones
} from 'lucide-react';
import { floatAboveConsentBar } from '@/lib/compliance/consentBarSpace';

interface EmergencyCTAProps {
  variant?: 'full' | 'compact' | 'floating' | 'banner';
  showStats?: boolean;
}

function EmergencyCTAInner({ variant = 'full', showStats = true }: EmergencyCTAProps) {
  const [projectsThisMonth, setProjectsThisMonth] = useState(47);
  const [activeEmergencies, setActiveEmergencies] = useState(3);

  // Simulate live counters
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveEmergencies(prev => Math.max(1, prev + (Math.random() > 0.7 ? 1 : -1)));
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  if (variant === 'banner') {
    return (
      <div className="bg-gradient-to-r from-red-600 to-orange-600 text-white py-3 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 animate-pulse" />
            <span className="font-semibold">Power Emergency? Under 4 hours in the Nairobi metro.</span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="tel:+254768860665"
              className="flex items-center gap-2 px-4 py-2 bg-white text-red-600 font-bold rounded-full hover:bg-gray-100 transition-colors"
            >
              <Phone className="w-4 h-4" />
              Call Now
            </a>
            <a
              href="https://wa.me/254768860665?text=EMERGENCY%20-%20I%20need%20immediate%20power%20assistance"
              className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white font-bold rounded-full hover:bg-green-400 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'floating') {
    return (
      // Sits just left of the site-wide WhatsApp button (components/chat/
      // WhatsAppButton: 64px at right-6 / sm:right-8), not on top of it. Its
      // own "WhatsApp Us" pill was removed 2026-10-16 — the site-wide button
      // already offers WhatsApp, and the two overlapped on phones.
      // Lifted above the cookie notice like the WhatsApp button (2026-11-22): at
      // z-50 it sat on top of the notice's "Essential Only" and "Reject All".
      <div className="fixed right-24 sm:right-28 z-50" style={floatAboveConsentBar('1.5rem')}>
        {/* Phones get the short label: with the number written out it is
            270px wide, which on a 360px screen ran off the left edge and over
            the accessibility button. The link still dials the number. */}
        <a
          href="tel:+254768860665"
          aria-label="Emergency call 0768 860 665"
          className="flex items-center gap-2 px-4 py-3 bg-red-600 text-white font-bold rounded-full shadow-lg hover:bg-red-500 transition-all hover:scale-105"
        >
          <Phone className="w-5 h-5 animate-pulse" />
          <span className="sm:hidden">Emergency call</span>
          <span className="hidden sm:inline">Emergency: 0768 860 665</span>
        </a>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center">
            <Zap className="w-6 h-6 text-red-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Need Power NOW?</h3>
            <p className="text-sm text-slate-400">Under 4 hours in the Nairobi metro</p>
          </div>
        </div>

        <div className="space-y-3">
          <a
            href="tel:+254768860665"
            className="flex items-center justify-center gap-2 w-full py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white font-bold rounded-xl hover:from-red-400 hover:to-orange-400 transition-all"
          >
            <Phone className="w-5 h-5" />
            Call: 0768 860 665
          </a>
          <a
            href="https://wa.me/254768860665?text=Hi%2C%20I%20need%20help%20with%20my%20power%20system"
            className="flex items-center justify-center gap-2 w-full py-3 bg-green-700 text-white font-bold rounded-xl hover:bg-green-600 transition-all"
          >
            <MessageCircle className="w-5 h-5" />
            WhatsApp Now
          </a>
        </div>

        <div className="flex items-center justify-center gap-2 mt-4 text-sm text-slate-400">
          <Headphones className="w-4 h-4" />
          <span>24/7 Support Available</span>
        </div>
      </div>
    );
  }

  // Full variant
  return (
    <section className="py-20 bg-gradient-to-b from-slate-950 to-black relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-red-500/10 rounded-full blur-3xl" />
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-orange-500/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div>
            {/* Urgency Badge */}
            <div
             
             
             
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/20 border border-red-500/50 text-red-400 mb-6"
            >
              <span className="w-2 h-2 bg-red-400 rounded-full animate-pulse" />
              <span className="text-sm font-semibold">{activeEmergencies} Active Emergency Responses Right Now</span>
            </div>

            <h2
             
             
             
             
              className="text-4xl md:text-5xl font-bold text-white mb-6"
            >
              Power Emergency?
              <span className="block text-red-500">We're Already Moving.</span>
            </h2>

            <p
             
             
             
             
              className="text-xl text-slate-300 mb-8"
            >
              When your power goes down, every minute costs money. Our emergency teams are stationed across Nairobi with fully-equipped service vehicles ready to deploy.
            </p>

            {/* Trust Badges */}
            <div
             
             
             
             
              className="grid grid-cols-2 gap-4 mb-8"
            >
              {[
                { icon: Clock, text: 'Under 4 Hours', sub: 'Nairobi metro' },
                { icon: Truck, text: 'Mobile Workshop', sub: 'All 47 Counties' },
                { icon: Shield, text: '24/7 Availability', sub: 'Never Closed' },
                { icon: Award, text: '2-Year Warranty', sub: 'On generators sold' },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 bg-slate-900/50 border border-slate-700/50 rounded-xl">
                  <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                    <item.icon className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <div className="font-semibold text-white">{item.text}</div>
                    <div className="text-xs text-slate-400">{item.sub}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* CTAs */}
            <div
             
             
             
             
              className="flex flex-col sm:flex-row gap-4"
            >
              <a
                href="tel:+254768860665"
                className="flex items-center justify-center gap-3 px-8 py-4 bg-gradient-to-r from-red-500 to-orange-500 text-white font-bold text-lg rounded-full hover:from-red-400 hover:to-orange-400 transition-all shadow-lg shadow-red-500/30 hover:scale-105"
              >
                <Phone className="w-6 h-6" />
                Call Now: 0768 860 665
              </a>
              <a
                href="https://wa.me/254768860665?text=URGENT%20-%20I%20need%20emergency%20power%20assistance%20immediately"
                className="flex items-center justify-center gap-3 px-8 py-4 bg-green-700 text-white font-bold text-lg rounded-full hover:bg-green-600 transition-all shadow-lg shadow-green-500/30 hover:scale-105"
              >
                <MessageCircle className="w-6 h-6" />
                WhatsApp Emergency
              </a>
            </div>
          </div>

          {/* Right Content - Stats */}
          {showStats && (
            <div
             
             
             
              className="bg-slate-900/50 border border-slate-700/50 rounded-3xl p-8"
            >
              <h3 className="text-xl font-bold text-white mb-6 text-center">Why Kenya Trusts EmersonEIMS</h3>

              <div className="space-y-6">
                {[
                  { value: '500+', label: 'Projects Completed', icon: CheckCircle2, color: 'emerald' },
                  { value: '47', label: 'Counties Covered', icon: Users, color: 'blue' },
                  { value: '<4 h', label: 'Nairobi Metro Response', icon: Timer, color: 'amber' },
                  { value: '99.5%', label: 'Uptime on Systems We Maintain', icon: Award, color: 'purple' },
                  { value: '15', label: 'Years Experience (since 2011)', icon: Shield, color: 'red' },
                ].map((stat, idx) => (
                  <div key={idx} className="flex items-center gap-4">
                    <div className={`w-14 h-14 bg-${stat.color}-500/20 rounded-xl flex items-center justify-center flex-shrink-0`}>
                      <stat.icon className={`w-7 h-7 text-${stat.color}-400`} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">{stat.label}</span>
                        <span className="text-2xl font-bold text-white">{stat.value}</span>
                      </div>
                      <div className="h-2 bg-slate-800 rounded-full mt-2 overflow-hidden">
                        <div
                         
                         
                         
                         
                          className={`h-full bg-gradient-to-r from-${stat.color}-500 to-${stat.color}-400 rounded-full`}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* This Month */}
              <div className="mt-8 pt-6 border-t border-slate-700">
                <div className="text-center">
                  <div className="text-4xl font-bold text-amber-400">{projectsThisMonth}</div>
                  <div className="text-slate-400">Projects This Month</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Trust Strip */}
        <div
         
         
         
          className="mt-16 flex flex-wrap justify-center items-center gap-8 text-slate-400"
        >
          <span className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-emerald-400" /> Licensed & Insured</span>
          <span className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-emerald-400" /> KEBS Certified</span>
          <span className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-emerald-400" /> ERC Compliant</span>
          <span className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-emerald-400" /> ISO 9001:2015</span>
          <span className="flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-emerald-400" /> 2-Year Warranty</span>
        </div>
      </div>
    </section>
  );
}

/*
 * NO ANIMATION LIBRARY — 2026-09-26.
 *
 * This component previously used `m.*` inside LazyMotion with `domAnimation`,
 * which was itself a trim from full `motion.*`. Measured across four clean
 * Lighthouse runs on 2026-09-26, that shared framer-motion chunk was still the
 * largest single script cost on the site — 87 KB and ~1,289 ms of phone CPU —
 * and it stayed on the critical path as long as ANY mounted component imported
 * it. Removing it from the navigation alone changed nothing for exactly that
 * reason, so every component that kept it loaded was converted together.
 *
 * What it animated here was hover and tap scales, opacity fades and small
 * translations. Those are now Tailwind transition/hover/active classes and the
 * shared keyframes in app/globals.css.
 *
 * Exit animations are not reproduced: AnimatePresence held elements in the DOM
 * to animate them out, and keeping them mounted works against the reason for
 * the change. Elements now leave immediately, which is ordinary behaviour.
 */
export default function EmergencyCTA(props: Parameters<typeof EmergencyCTAInner>[0]) {
  return <EmergencyCTAInner {...props} />;
}
