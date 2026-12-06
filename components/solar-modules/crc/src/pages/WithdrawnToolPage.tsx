// Honest notice for Solar Genius Pro screens withdrawn after the 2026-12-06
// tool audit (EmersonEIMS-proposals/tool-audit-2026-12-06/SOLARGENIUS-AND-HUB.md).
// The old page files are kept in the repository (never deleted) but are no
// longer loaded: routes.ts points their paths here. Each entry says plainly
// why the screen is not offered and where the working tool is.
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

interface Withdrawn { title: string; why: string[]; instead: { path: string; label: string }[] }

export const WITHDRAWN: Record<string, Withdrawn> = {
  '/global-3d': {
    title: 'Global 3D Map',
    why: [
      'This screen showed fixed values as if they were an analysis of your site: shading always 12.5 %, tilt always 25° facing south whatever the site (near the equator a low tilt of about 5-10° is normal, facing north at sites south of the equator such as Nairobi), and "confidence" figures of 85-95 % that were not computed from anything.',
      'Its sun data was labelled NREL when it was a NASA figure multiplied by 0.78.',
      'It has been withdrawn until it can analyse a real site.',
    ],
    instead: [
      { path: '/sun-weather', label: 'Sun & Weather (NASA POWER sun-hours and sun path for your location)' },
      { path: '/viewer-3d', label: 'True 3D Viewer' },
      { path: '/design-check', label: 'Design Check' },
    ],
  },
  '/voice': {
    title: 'Voice Commands',
    why: [
      'Voice Commands did not carry out the commands it heard, and its note that no transcripts were sent was not accurate: browser speech recognition can send the audio to an online recognition service.',
      'It has been withdrawn. Every tool works from the menu with the keyboard and mouse.',
    ],
    instead: [
      { path: '/calculator', label: 'Solar Calculator' },
      { path: '/design-check', label: 'Design Check' },
    ],
  },
  '/quote-parser': {
    title: 'Quote Parser',
    why: [
      'Uploading a quotation here returned an error: the document-reading service behind it is not running.',
      'It has been withdrawn. To check a quotation, paste its lines into the Quote Checker, or ask an engineer to review it.',
    ],
    instead: [
      { path: '/quote-check', label: 'Quote Checker' },
    ],
  },
};

const box: React.CSSProperties = { maxWidth: 720, margin: '2rem auto', padding: '1.5rem 1.75rem', borderRadius: 12, background: 'rgba(42,48,80,0.7)', border: '1px solid rgba(255,255,255,0.15)', color: '#E6F1FF', lineHeight: 1.55 };

const WithdrawnToolPage: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const w = WITHDRAWN[pathname];
  if (!w) return <div style={box}>This screen is not available.</div>;
  return (
    <div style={box} role="status">
      <h2 style={{ marginTop: 0 }}>{w.title}: withdrawn</h2>
      {w.why.map((p) => <p key={p}>{p}</p>)}
      <p style={{ marginBottom: 8 }}>Use instead:</p>
      <ul style={{ marginTop: 0 }}>
        {w.instead.map((i) => (
          <li key={i.path}>
            <button type="button" onClick={() => navigate(i.path)} style={{ background: 'none', border: 'none', padding: 0, color: '#00D9FF', textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }}>{i.label}</button>
          </li>
        ))}
      </ul>
      <p style={{ marginBottom: 0 }}>
        Or <a href={`https://wa.me/254768860665?text=${encodeURIComponent(`Hi EmersonEIMS, I need help with solar design (${w.title}).`)}`} target="_blank" rel="noopener noreferrer" style={{ color: '#25D366' }}>WhatsApp an engineer</a>.
      </p>
    </div>
  );
};

export default WithdrawnToolPage;
