// SERVER component since 2026-12-05 (speed). The page was 'use client', so the
// h1, the B2B band and the ToolSeoContent text below the tool were downloaded
// and hydrated as JavaScript. They now render as plain HTML; the tool loader
// is the only client piece (./AquaScanProTool.tsx). Markup and text unchanged.

// Wired to the NEW AquaScan / Borehole AI engine from G:\EMERSONEIMS-AQUASCANPRO (May 2026 source)
// Old AquaScanProComplete preserved at components/borehole/AquaScanProComplete.tsx as fallback.
import { ToolAppShell } from '@/components/tools/ToolAppShell';
import B2BCommercialBand from '@/components/b2b/B2BCommercialBand';
import { B2B_PROFILES } from '@/lib/b2b/pageProfiles';
import ToolSeoContent from '@/components/seo/ToolSeoContent';
import PageVisuals from '@/components/repair-centre/reference/PageVisuals';
import AquaScanProV2 from './AquaScanProTool';
// Engine stylesheet imported HERE (statically) instead of inside the
// dynamically-imported engine: this ships it in the initial page <head>,
// eliminating the lazy CSS chunk whose fetch failure crashed the tool with
// ChunkLoadError on 2026-07-09 (twice, same chunk, across deployments).
// An initial-page stylesheet cannot throw — worst case is unstyled content.
import '@/external/borehole-ai-engine/src/styles.css';
// Privacy correction 2026-11-28: the Inter faces this tool used to fetch from
// fonts.googleapis.com, now served from our own domain (see the file's header).
// They back the 'Inter' family named second in the engine's --font.
import './inter-self-hosted.css';

export default function AquaScanProV3Page() {
  return (
    <ToolAppShell label="aquascan-pro-v3">
      {/* Visible, server-rendered h1 at the top (2026-10-19 re-audit: the only h1
          was the SEO block below the tool, ~12,400 px down on a phone). */}
      <h1 className="px-4 pt-4 text-center text-lg font-semibold text-white sm:text-xl">
        AquaScan Pro — free borehole pre-screen for Kenya
      </h1>
      <AquaScanProV2 />
      {/* B2B band below the tool (2026-10-19 re-audit): above it, it pushed the upload form further down on phones. */}
      <B2BCommercialBand profile={B2B_PROFILES.aquascanPro} />
      {/* Borehole section and pump curve drawings (2026-12-16 thin-page upgrade). */}
      <PageVisuals topic="borehole" />
      <ToolSeoContent tool="aquascan-pro-v3" headingLevel="h2" />
    </ToolAppShell>
  );
}
