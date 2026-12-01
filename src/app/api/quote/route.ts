import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { mailReceived, mailTeam, sendMail, teamInbox } from '@/lib/mail';
import { BUDGETS, CUSTOMER_TYPES, PROJECT_TYPES, type OrderItem, type OrderRequest } from '@/lib/order';

/**
 * Quote / order request: emails the VBamboo inbox (ENQUIRY_TO, reply goes to the
 * client) and sends the client an automatic confirmation with the reference.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const str = (v: unknown, max = 500) => String(v ?? '').trim().slice(0, max);
const pick = (v: unknown, keys: string[]) => (keys.includes(String(v)) ? String(v) : '');

function reference() {
  const d = new Date(Date.now() + 7 * 3600e3); // Vietnam time
  const ymd = d.toISOString().slice(2, 10).replace(/-/g, '');
  return `VB-${ymd}-${randomBytes(2).toString('hex').toUpperCase()}`;
}

export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (b.website) return NextResponse.json({ ok: true, ref: 'VB-000000-0000' }); // honeypot

  const items: OrderItem[] = (Array.isArray(b.items) ? b.items : [])
    .slice(0, 30)
    .map((i: Record<string, unknown>) => ({
      slug: str(i.slug, 80),
      name: str(i.name, 120),
      finish: str(i.finish, 80),
      fabric: str(i.fabric, 80),
      qty: Math.min(9999, Math.max(1, Math.round(Number(i.qty) || 1))),
    }))
    .filter((i) => i.name);

  const o: OrderRequest = {
    ref: reference(),
    locale: b.locale === 'en' ? 'en' : 'vi',
    createdAt: new Date().toISOString(),
    customerType: pick(b.customerType, CUSTOMER_TYPES.map((c) => c.key)),
    company: str(b.company, 160),
    name: str(b.name, 120),
    email: str(b.email, 160),
    phone: str(b.phone, 40),
    projectType: pick(b.projectType, PROJECT_TYPES.map((c) => c.key)),
    projectLocation: str(b.projectLocation, 160),
    items,
    delivery: /^\d{4}-\d{2}$/.test(str(b.delivery)) ? str(b.delivery) : '',
    address: str(b.address, 400),
    budget: pick(b.budget, BUDGETS.map((c) => c.key)),
    drawings: b.drawings === 'yes' ? 'yes' : 'no',
    notes: str(b.notes, 2000),
  };
  if (!o.name || !EMAIL.test(o.email) || !o.phone || !o.address || !o.customerType || !items.length) {
    return NextResponse.json({ ok: false, error: 'invalid' }, { status: 422 });
  }

  const origin = new URL(req.url).origin;
  const team = teamInbox();
  const t = mailTeam(o, origin);
  const sentTeam = await sendMail({ to: team, replyTo: o.email, ...t });
  if (!sentTeam) return NextResponse.json({ ok: false }, { status: 502 });
  const c = mailReceived(o, origin);
  // The client's copy failing must not lose the request: the team already has it.
  await sendMail({ to: [o.email], replyTo: team[0], ...c });
  return NextResponse.json({ ok: true, ref: o.ref });
}
