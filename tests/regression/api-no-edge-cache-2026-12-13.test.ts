/**
 * 2026-12-13: next.config.ts gives every path (API routes included) an edge cache of
 * s-maxage=600 + stale-while-revalidate, and Vercel keeps a GET 200 by its URL. A route's own
 * Cache-Control wins over that header (seen live on /api/contact/health: no-store, MISS, Age 0).
 * Payment status reads must therefore say no-store themselves, or a "pending" answer could be
 * served for 10 minutes after the payment went through. (Flood: flood-riparian-stage6 test.)
 * Every request below is refused before any provider call, so no network is used.
 */
import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { GET as mpesaGet } from '@/app/api/payments/mpesa/route';
import { GET as mpesaCallbackGet } from '@/app/api/payments/mpesa/callback/route';
import { GET as paystackGet } from '@/app/api/payments/paystack/route';
import { GET as flutterwaveGet } from '@/app/api/payments/flutterwave/route';
import { GET as v1Verify } from '@/app/api/v1/payments/verify/[payment_id]/route';

const req = (path: string) => new NextRequest(`https://www.emersoneims.com${path}`, { headers: { 'x-forwarded-for': '203.0.113.77', 'x-forwarded-host': 'www.emersoneims.com' } });

describe('payment status reads are never edge-cached', () => {
  it('M-Pesa status query', async () => {
    const r = await mpesaGet(req('/api/payments/mpesa'));
    expect(r.status).toBe(400);
    expect(r.headers.get('Cache-Control')).toBe('no-store');
  });
  it('M-Pesa callback status', async () => {
    const r = await mpesaCallbackGet(req('/api/payments/mpesa/callback'));
    expect(r.status).toBe(400);
    expect(r.headers.get('Cache-Control')).toBe('no-store');
  });
  it('Paystack verify', async () => {
    const r = await paystackGet(req('/api/payments/paystack'));
    expect(r.status).toBe(400);
    expect(r.headers.get('Cache-Control')).toBe('no-store');
  });
  it('Flutterwave verify', async () => {
    const r = await flutterwaveGet(req('/api/payments/flutterwave'));
    expect(r.status).toBe(400);
    expect(r.headers.get('Cache-Control')).toBe('no-store');
  });
  it('v1 verify facade', async () => {
    const r = await v1Verify(req('/api/v1/payments/verify/%25'), { params: Promise.resolve({ payment_id: '%' }) });
    expect(r.status).toBe(400);
    expect(r.headers.get('Cache-Control')).toBe('no-store');
  });
});
