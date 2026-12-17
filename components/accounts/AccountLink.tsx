'use client';
/**
 * "Sign in" / "My account" link for the engineering tools (r48). Renders
 * nothing while accounts are off (the API answers 404), so a tool looks
 * exactly as before wherever accounts are not switched on.
 */
import { useEffect, useState, type CSSProperties } from 'react';
import { api } from './accountsClient';

const style: CSSProperties = { fontSize: 13, fontWeight: 600, color: '#fbbf24', textDecoration: 'none', border: '1px solid #f59e0b', borderRadius: 8, padding: '5px 10px', whiteSpace: 'nowrap' };

export default function AccountLink() {
  const [state, setState] = useState<'off' | 'out' | 'in' | null>(null);
  useEffect(() => { void api('GET', 'me').then((r) => setState(r.httpStatus === 404 ? 'off' : r.ok ? 'in' : 'out')); }, []);
  if (state === null || state === 'off') return null;
  const next = typeof window === 'undefined' ? '' : `?next=${encodeURIComponent(`${window.location.pathname}${window.location.hash}`)}`;
  return <a href={`/accounts${state === 'out' ? next : ''}`} style={style}>{state === 'in' ? 'My account' : 'Sign in'}</a>;
}
