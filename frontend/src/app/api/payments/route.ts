import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { initiate, origin, enabled } from '../../../lib/payments';
import { save } from '../../../lib/orders';

export async function POST(request: NextRequest) {
  if (request.headers.get('origin') !== origin)
    return NextResponse.json({ error: 'Open checkout at ' + origin }, { status: 403 });
  const body = await request.json().catch(() => null);
  const wallet = body?.wallet;
  if ((wallet !== 'esewa' && wallet !== 'khalti') || typeof body.product !== 'string')
    return NextResponse.json({ error: 'Choose a product and wallet.' }, { status: 400 });
  if (!enabled[wallet as keyof typeof enabled])
    return NextResponse.json({ error: 'Wallet credentials are missing.' }, { status: 503 });
  try {
    const { order, redirect } = await initiate(wallet, body.product);
    const owner = request.cookies.get('bag-owner')?.value || randomUUID();
    save(owner, order);
    const response = NextResponse.json(redirect);
    response.cookies.set('bag-owner', owner, {
      httpOnly: true, secure: origin.startsWith('https:'), sameSite: 'lax', path: '/', maxAge: 2592000
    });
    return response;
  } catch {
    return NextResponse.json({ error: 'Could not start checkout. Check the wallet settings and try again.' }, { status: 502 });
  }
}
