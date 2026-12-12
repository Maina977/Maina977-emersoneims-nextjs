import Link from 'next/link';

/*
 * Site truth audit 2026-12-06. /media, /podcasts/episodes and /videos/youtube-episodes (+ /field-trials,
 * /solutions) were added on 2026-07-24 (31803e36, 54571676, "phase-4") and described a weekly podcast and a
 * YouTube channel with "recent episodes", running times, a "Kadence facility case study" and full transcripts.
 * None of it exists: youtube.com/@emersoneims answers 404, and the Spotify / Apple links
 * (open.spotify.com/show/emersoneims, podcasts.apple.com/emersoneims) are not valid show addresses. The original
 * pages are kept, unmounted, as *Withdrawn.tsx beside each route (never delete). Every route now renders this
 * page, which says what is true and points to the social accounts in the site footer.
 */
export default function MediaNotPublished({ heading }: { heading: string }) {
  return (
    <div className="min-h-screen bg-black text-white">
      <section className="py-20 px-4 bg-gradient-to-b from-slate-900 to-black">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-6">{heading}</h1>
          <p className="text-lg text-gray-300">
            We have not published a video channel or podcast yet. Photos and short videos from our work are posted on our
            social accounts, and our written guides are free on this site.
          </p>
        </div>
      </section>
      <section className="py-12 px-4 bg-slate-900/30">
        <div className="max-w-3xl mx-auto grid sm:grid-cols-2 gap-4 text-center">
          <a href="https://www.facebook.com/profile.php?id=100090175376280" target="_blank" rel="noopener noreferrer" className="p-6 rounded-lg border border-white/10 hover:border-amber-500/50">
            Facebook
          </a>
          <a href="https://www.instagram.com/emersoneims" target="_blank" rel="noopener noreferrer" className="p-6 rounded-lg border border-white/10 hover:border-amber-500/50">
            Instagram
          </a>
          {/* TikTok @emersoneims removed 2026-12-12: tiktok.com answers "Couldn't find this account" (checked in a browser; no archived copy, no other handle found). It was owner-confirmed and live on 2026-10-06, so restore the URL if the account is recovered or re-created. */}
        </div>
        <p className="max-w-3xl mx-auto text-center text-gray-300 mt-10">
          Read the <Link href="/repair-centre" className="text-amber-400 underline">repair centre guides</Link>, the{' '}
          <Link href="/gallery" className="text-amber-400 underline">project gallery</Link> or the{' '}
          <Link href="/case-studies" className="text-amber-400 underline">case studies</Link>.
        </p>
      </section>
    </div>
  );
}
