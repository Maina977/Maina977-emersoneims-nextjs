import { Metadata } from 'next';
import MediaNotPublished from '@/components/media/MediaNotPublished';

// Site truth audit 2026-12-06: original kept unmounted in ./PageWithdrawn.tsx; see components/media/MediaNotPublished.tsx.
export const metadata: Metadata = {
  title: 'Media and Social',
  description: 'EmersonEIMS has not published a video channel or podcast yet. Photos and short videos are on our Facebook, Instagram and TikTok accounts.',
  robots: { index: false, follow: true },
  alternates: { canonical: 'https://www.emersoneims.com/media' },
};

export default function Page() {
  return <MediaNotPublished heading="Podcast" />;
}
