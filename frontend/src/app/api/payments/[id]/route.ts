import { NextResponse } from 'next/server';
import { origin } from '../../../../lib/payments';

// Both wallets append their own query parameters. Strip those before rendering Orders.
export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const target = new URL('/orders', origin);
  target.searchParams.set('check', id);
  const response = NextResponse.redirect(target, 303);
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}
