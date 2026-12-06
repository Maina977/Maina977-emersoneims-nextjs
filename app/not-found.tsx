// SERVER COMPONENT (2026-07-18): previously 'use client' with useState, which
// made Next.js serve notFound() responses with HTTP 200 — a soft-404 that
// Google flags and that dragged down site-wide quality (e.g. invalid
// /locations/[area]/[service] combos returned 200 + this page). A server
// not-found lets the framework emit the correct HTTP 404 status. The search
// box is now a plain GET form, so no client state is needed.
import Link from 'next/link';

export default function NotFound() {
  // Popular pages for suggestions
  const popularPages = [
    { name: 'Generators', href: '/generators', icon: '⚡' },
    { name: 'Solar Power', href: '/solar', icon: '☀️' },
    { name: 'Services', href: '/services', icon: '🔧' },
    { name: 'Contact', href: '/contact', icon: '📞' },
    { name: 'About Us', href: '/about-us', icon: '🏢' },
    { name: 'Blog', href: '/blog', icon: '📰' },
  ];
  const tools = [
    { name: 'Generator Oracle', href: '/generator-oracle' },
    { name: 'Solar Genius Pro', href: '/solar-genius-pro' },
    { name: 'AquaScan Pro', href: '/aquascan-pro-v3' },
    { name: 'Building Suite', href: '/solutions/building' },
    { name: 'Solar & UPS Hub', href: '/hub' },
  ];

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center px-4">
      <div className="max-w-2xl text-center">
        {/* Animated 404 */}
        <div className="relative mb-8">
          <h1 className="text-[150px] md:text-[200px] font-black text-transparent bg-clip-text bg-gradient-to-br from-orange-500 via-red-500 to-orange-600 select-none leading-none">
            404
          </h1>
          <div className="absolute inset-0 blur-3xl bg-gradient-to-br from-orange-500/20 via-red-500/20 to-orange-600/20 -z-10" />
        </div>

        <h2 className="text-3xl md:text-4xl font-bold mb-4">
          Page Not <span className="text-orange-500">Found</span>
        </h2>
        
        <p className="text-gray-400 mb-8 max-w-md mx-auto">
          The page you&apos;re looking for doesn&apos;t exist or has been moved. 
          Let us help you find what you need.
        </p>

        {/* Reliability sweep 2026-11-27: a search box here submitted to
            /search, which does not exist, so a visitor on a 404 got a second
            404 (git show bea2c637:app/not-found.tsx). The site has no search
            page, and the CSP (form-action 'self') forbids sending the form to
            an outside search engine, so the box is replaced by direct links
            to the free tools. */}
        <nav aria-label="Free engineering tools" className="mb-8">
          <p className="text-gray-500 mb-4">Free engineering tools:</p>
          <div className="flex flex-wrap justify-center gap-3">
            {tools.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                className="px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg hover:border-orange-500 hover:bg-orange-500/10 transition-all"
              >
                {t.name}
              </Link>
            ))}
          </div>
        </nav>

        {/* Popular Pages */}
        <div className="mb-8">
          <p className="text-gray-500 mb-4">Popular pages:</p>
          <div className="flex flex-wrap justify-center gap-3">
            {popularPages.map((page) => (
              <Link
                key={page.href}
                href={page.href}
                className="px-4 py-2 bg-gray-900 border border-gray-800 rounded-lg hover:border-orange-500 hover:bg-orange-500/10 transition-all flex items-center gap-2"
              >
                <span>{page.icon}</span>
                <span>{page.name}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Main CTA */}
        <Link 
          href="/" 
          className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-orange-500 to-red-600 text-white font-semibold rounded-lg hover:opacity-90 transition-all"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          Back to Homepage
        </Link>

        {/* Contact Info */}
        <div className="mt-12 pt-8 border-t border-gray-800">
          <p className="text-gray-500 mb-4">Still can&apos;t find what you need?</p>
          <div className="flex flex-wrap justify-center gap-4 text-sm">
            <a
              href="tel:+254768860665"
              className="flex items-center gap-2 text-orange-500 hover:text-orange-400 transition"
            >
              <span>📞</span> +254 768 860 665
            </a>
            <a 
              href="tel:+254782914717" 
              className="flex items-center gap-2 text-orange-500 hover:text-orange-400 transition"
            >
              <span>📞</span> +254782914717
            </a>
            <a
              href="https://wa.me/254768860665?text=Hello%20EmersonEIMS%2C%20I%20would%20like%20to%20ask%20about%20your%20services." 
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-green-500 hover:text-green-400 transition"
            >
              <span>💬</span> WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

