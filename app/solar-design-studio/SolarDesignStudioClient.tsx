'use client';

/*
 * Client-only mount for the Solar Design Studio (2026-12-06). This dynamic import with ssr:false
 * was in app/solar-design-studio/page.tsx, which made the whole page a client component. It moved
 * here unchanged so the page can be a server component with a server-rendered guide.
 */
import dynamic from 'next/dynamic';

const SolarDesignStudioPro = dynamic(
  () => import('@/components/solar/SolarDesignStudioPro'),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-amber-400 text-lg">Loading Solar Design Studio...</p>
          <p className="text-slate-500 text-sm mt-2">Interactive Roof Designer & SLD Generator</p>
        </div>
      </div>
    )
  }
);

export default function SolarDesignStudioClient() {
  return <SolarDesignStudioPro />;
}
