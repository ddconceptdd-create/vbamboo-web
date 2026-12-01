import { NextResponse } from 'next/server';
import { checkDeskPassword, mailConfirmed, mailShipped, sendMail, teamInbox, verifyOrder, type ConfirmInput, type ShipInput } from '@/lib/mail';

/**
 * Order desk: previews or sends the "order confirmed" and "shipped" emails for a
 * request. The request arrives as the signed token from the team email; every
 * call needs ORDER_DESK_PASSWORD.
 */
const str = (v: unknown, max = 500) => String(v ?? '').trim().slice(0, max);
const url = (v: unknown) => (/^https:\/\/\S+$/.test(str(v)) ? str(v) : '');
const day = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(str(v)) ? str(v) : '');

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!checkDeskPassword(b.password)) return NextResponse.json({ ok: false, error: 'password' }, { status: 401 });
  const o = verifyOrder(str(b.token, 20000));
  if (!o) return NextResponse.json({ ok: false, error: 'token' }, { status: 400 });

  const origin = new URL(req.url).origin;
  const f = (b.fields ?? {}) as Record<string, unknown>;
  let mail;
  if (b.kind === 'confirm') {
    const x: ConfirmInput = { deliveryDate: day(f.deliveryDate), total: str(f.total, 80), deposit: str(f.deposit, 80), paymentLink: url(f.paymentLink), message: str(f.message, 2000) };
    if (!x.deliveryDate) return NextResponse.json({ ok: false, error: 'deliveryDate' }, { status: 422 });
    mail = mailConfirmed(o, x, origin);
  } else if (b.kind === 'ship') {
    const x: ShipInput = { carrier: str(f.carrier, 80), tracking: str(f.tracking, 80), trackingUrl: url(f.trackingUrl), eta: day(f.eta), message: str(f.message, 2000) };
    if (!x.carrier) return NextResponse.json({ ok: false, error: 'carrier' }, { status: 422 });
    mail = mailShipped(o, x, origin);
  } else {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  if (b.preview) return NextResponse.json({ ok: true, order: o, subject: mail.subject, html: mail.html });
  const team = teamInbox();
  const ok = await sendMail({ to: [o.email], cc: team, replyTo: team[0], ...mail });
  return NextResponse.json({ ok, sentTo: o.email }, { status: ok ? 200 : 502 });
}
