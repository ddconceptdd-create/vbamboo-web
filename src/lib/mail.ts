import { createHmac, timingSafeEqual } from 'node:crypto';
import { BUDGETS, CUSTOMER_TYPES, PROJECT_TYPES, label, monthLabel, type OrderRequest } from '@/lib/order';

/* --------------------------------------------------------------------------
   Sending (Resend). Without RESEND_API_KEY the message is written to the log,
   which is enough for preview testing.
   -------------------------------------------------------------------------- */
export type Mail = { to: string[]; subject: string; html: string; text: string; replyTo?: string; cc?: string[] };

export const teamInbox = () =>
  (process.env.ENQUIRY_TO ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export async function sendMail(m: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key || !m.to.length) {
    console.log(`[mail] (not sent: no RESEND_API_KEY) to=${m.to.join(',')} · ${m.subject}\n${m.text}`);
    return true;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.ENQUIRY_FROM ?? 'VBamboo <onboarding@resend.dev>',
      to: m.to,
      cc: m.cc?.length ? m.cc : undefined,
      reply_to: m.replyTo,
      subject: m.subject,
      html: m.html,
      text: m.text,
    }),
  });
  if (!res.ok) console.error('[mail] failed', res.status, await res.text());
  return res.ok;
}

/* --------------------------------------------------------------------------
   Signed request data: the team email carries the whole request in a signed
   link, so the order desk needs no database. The data sits after "#", so it
   never reaches server logs; sending still needs the desk password.
   -------------------------------------------------------------------------- */
const secret = () => process.env.ORDER_SECRET || process.env.ORDER_DESK_PASSWORD || '';

export function signOrder(o: OrderRequest) {
  const data = Buffer.from(JSON.stringify(o)).toString('base64url');
  const sig = createHmac('sha256', secret()).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyOrder(token: string): OrderRequest | null {
  const [data, sig] = token.split('.');
  if (!data || !sig || !secret()) return null;
  const want = createHmac('sha256', secret()).update(data).digest();
  const got = Buffer.from(sig, 'base64url');
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString()) as OrderRequest;
  } catch {
    return null;
  }
}

export function checkDeskPassword(pw: unknown) {
  const want = process.env.ORDER_DESK_PASSWORD ?? '';
  const got = String(pw ?? '');
  if (!want || got.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

/* --------------------------------------------------------------------------
   Templates: moss band with the gold logo, ivory page, charcoal text.
   Tables and inline styles only, so they read the same in Gmail and Outlook.
   -------------------------------------------------------------------------- */
const C = { moss: '#2d3826', gold: '#f9ca7f', ivory: '#f6f1e7', paper: '#fbf8f2', ink: '#23231f', muted: '#5b5a53', bronze: '#7a5c2c', line: '#e2d9c6' };
const FONT = "'Be Vietnam Pro', 'Helvetica Neue', Arial, sans-serif";

export const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .slice(0, 4000);

const para = (s: string) => `<p style="margin:0 0 16px;font:15px/1.65 ${FONT};color:${C.ink}">${s}</p>`;
const eyebrow = (s: string) => `<p style="margin:0 0 8px;font:600 11px/1.4 ${FONT};letter-spacing:.16em;text-transform:uppercase;color:${C.bronze}">${esc(s)}</p>`;
const h1 = (s: string) => `<h1 style="margin:0 0 20px;font:300 26px/1.25 ${FONT};color:${C.ink}">${esc(s)}</h1>`;
const button = (href: string, text: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px"><tr><td style="background:${C.moss}"><a href="${esc(href)}" style="display:inline-block;padding:13px 22px;font:600 12px/1 ${FONT};letter-spacing:.14em;text-transform:uppercase;color:${C.ivory};text-decoration:none">${esc(text)}</a></td></tr></table>`;

function rows(list: [string, string][]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${C.line};margin:4px 0 24px">${list
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:10px 12px 10px 0;border-bottom:1px solid ${C.line};font:12px/1.5 ${FONT};color:${C.muted};width:38%;vertical-align:top">${esc(k)}</td><td style="padding:10px 0;border-bottom:1px solid ${C.line};font:14px/1.5 ${FONT};color:${C.ink};vertical-align:top">${esc(v).replace(/\n/g, '<br>')}</td></tr>`,
    )
    .join('')}</table>`;
}

function itemsTable(o: OrderRequest, vi: boolean) {
  const head = vi ? ['Sản phẩm', 'Phiên bản', 'SL'] : ['Piece', 'Version', 'Qty'];
  const th = (s: string, align = 'left') => `<th align="${align}" style="padding:8px 8px 8px 0;border-bottom:1px solid ${C.ink};font:600 11px/1.4 ${FONT};letter-spacing:.12em;text-transform:uppercase;color:${C.muted}">${s}</th>`;
  const body = o.items
    .map(
      (i) =>
        `<tr><td style="padding:10px 8px 10px 0;border-bottom:1px solid ${C.line};font:600 14px/1.4 ${FONT};color:${C.ink};text-transform:uppercase;letter-spacing:.06em">${esc(i.name)}</td><td style="padding:10px 8px 10px 0;border-bottom:1px solid ${C.line};font:13px/1.5 ${FONT};color:${C.muted}">${esc([i.finish, i.fabric].filter(Boolean).join(' · ') || '—')}</td><td align="right" style="padding:10px 0;border-bottom:1px solid ${C.line};font:14px/1.4 ${FONT};color:${C.ink}">${i.qty}</td></tr>`,
    )
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 24px"><tr>${th(head[0])}${th(head[1])}${th(head[2], 'right')}</tr>${body}</table>`;
}

function layout(origin: string, vi: boolean, inner: string, preheader: string) {
  const foot = vi
    ? 'VBamboo · Nội thất tre đương đại, chế tác tại Việt Nam.<br>Trả lời email này để liên hệ trực tiếp với chúng tôi.'
    : 'VBamboo · Contemporary bamboo furniture, handcrafted in Vietnam.<br>Reply to this email to reach us directly.';
  return `<!doctype html><html lang="${vi ? 'vi' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head>
<body style="margin:0;padding:0;background:${C.ivory}">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.ivory}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:${C.paper}">
<tr><td align="center" style="background:${C.moss};padding:28px 24px"><img src="${origin}/brand/vbamboo-lockup-gold-email.png" width="88" height="86" alt="VBamboo" style="display:block;border:0;width:88px;height:auto"></td></tr>
<tr><td style="padding:36px 32px 12px">${inner}</td></tr>
<tr><td style="padding:20px 32px 32px;border-top:1px solid ${C.line};font:12px/1.6 ${FONT};color:${C.muted}">${foot}</td></tr>
</table></td></tr></table></body></html>`;
}

/** Plain-text twin of a mail, from the same facts. */
const plain = (lines: (string | false | null | undefined)[]) => lines.filter(Boolean).join('\n');

function summary(o: OrderRequest, vi: boolean): [string, string][] {
  return [
    [vi ? 'Mã yêu cầu' : 'Reference', o.ref],
    [vi ? 'Khách hàng' : 'Client', label(CUSTOMER_TYPES, o.customerType, vi ? 'vi' : 'en')],
    [vi ? 'Công ty' : 'Company', o.company],
    [vi ? 'Người liên hệ' : 'Contact', [o.name, o.email, o.phone].filter(Boolean).join('\n')],
    [vi ? 'Loại dự án' : 'Project', label(PROJECT_TYPES, o.projectType, vi ? 'vi' : 'en')],
    [vi ? 'Địa điểm dự án' : 'Project location', o.projectLocation],
    [vi ? 'Thời gian cần hàng' : 'Needed by', o.delivery ? monthLabel(o.delivery, vi ? 'vi' : 'en') : ''],
    [vi ? 'Địa chỉ giao hàng' : 'Delivery address', o.address],
    [vi ? 'Ngân sách dự kiến' : 'Budget', label(BUDGETS, o.budget, vi ? 'vi' : 'en')],
    [vi ? 'Cần bản vẽ kỹ thuật' : 'Technical drawings', o.drawings === 'yes' ? (vi ? 'Có' : 'Yes') : vi ? 'Không' : 'No'],
    [vi ? 'Ghi chú' : 'Notes', o.notes],
  ];
}

const itemsText = (o: OrderRequest) => o.items.map((i) => `- ${i.name}${[i.finish, i.fabric].filter(Boolean).length ? ` (${[i.finish, i.fabric].filter(Boolean).join(' · ')})` : ''} × ${i.qty}`).join('\n');

/** 1 — To the client, right after they send the form. */
export function mailReceived(o: OrderRequest, origin: string) {
  const vi = o.locale === 'vi';
  const subject = vi ? `VBamboo đã nhận yêu cầu báo giá ${o.ref}` : `VBamboo has received your request ${o.ref}`;
  const intro = vi
    ? `Chào ${esc(o.name)},<br>Cảm ơn bạn đã gửi yêu cầu. Dưới đây là thông tin chúng tôi đã nhận.`
    : `Dear ${esc(o.name)},<br>Thank you for your request. Here is what we received.`;
  const next = vi
    ? 'Bước tiếp theo: VBamboo kiểm tra tồn kho và thời gian sản xuất, sau đó gửi báo giá cùng ngày giao hàng dự kiến trong vòng 1–2 ngày làm việc. Đơn hàng chỉ được xác nhận sau khi bạn đồng ý báo giá.'
    : 'Next: VBamboo checks stock and lead times, then sends you a quotation with an estimated delivery date within 1–2 working days. The order is only confirmed once you accept the quotation.';
  const html = layout(
    origin,
    vi,
    eyebrow(vi ? 'Yêu cầu báo giá' : 'Quotation request') + h1(vi ? 'Chúng tôi đã nhận yêu cầu của bạn' : 'We have received your request') + para(intro) + itemsTable(o, vi) + rows(summary(o, vi)) + para(next),
    vi ? `Mã yêu cầu ${o.ref}` : `Reference ${o.ref}`,
  );
  const text = plain([vi ? `Chào ${o.name},` : `Dear ${o.name},`, '', vi ? 'VBamboo đã nhận yêu cầu báo giá của bạn.' : 'VBamboo has received your request.', `${vi ? 'Mã yêu cầu' : 'Reference'}: ${o.ref}`, '', itemsText(o), '', next]);
  return { subject, html, text };
}

/** 2 — To the VBamboo inbox, with links that open the order desk pre-filled. */
export function mailTeam(o: OrderRequest, origin: string) {
  const token = signOrder(o);
  const desk = `${origin}/vi/orders/desk#d=${token}`;
  const subject = `Yêu cầu báo giá ${o.ref} · ${o.company || o.name} · ${o.items.reduce((n, i) => n + i.qty, 0)} sp`;
  const html = layout(
    origin,
    true,
    eyebrow('Yêu cầu mới từ website') +
      h1(`${o.ref} · ${o.company || o.name}`) +
      itemsTable(o, true) +
      rows(summary(o, true)) +
      para(`Khách viết bằng ${o.locale === 'vi' ? 'tiếng Việt' : 'tiếng Anh'}; email gửi khách sẽ theo ngôn ngữ này. Trả lời email này là trả lời thẳng cho khách.`) +
      para('Sau khi kiểm kho và chốt ngày giao:') +
      button(desk, 'Mở bàn xử lý đơn hàng'),
    `${o.ref} · ${o.name}`,
  );
  const text = plain([subject, '', itemsText(o), '', ...summary(o, true).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`), '', `Bàn xử lý đơn hàng: ${desk}`]);
  return { subject, html, text };
}

export type ConfirmInput = { deliveryDate: string; total: string; deposit: string; paymentLink: string; message: string };
export type ShipInput = { carrier: string; tracking: string; trackingUrl: string; eta: string; message: string };

const dateLabel = (d: string, vi: boolean) => {
  const [y, m, day] = d.split('-').map(Number);
  if (!y || !m || !day) return d;
  return vi ? `${String(day).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}` : new Date(Date.UTC(y, m - 1, day)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};

/** 3 — Sent by VBamboo after checking stock: order confirmed, delivery date. */
export function mailConfirmed(o: OrderRequest, x: ConfirmInput, origin: string) {
  const vi = o.locale === 'vi';
  const subject = vi ? `Xác nhận đơn hàng ${o.ref} · giao ngày ${dateLabel(x.deliveryDate, vi)}` : `Order ${o.ref} confirmed · delivery ${dateLabel(x.deliveryDate, vi)}`;
  const facts: [string, string][] = [
    [vi ? 'Mã đơn hàng' : 'Order reference', o.ref],
    [vi ? 'Ngày giao dự kiến' : 'Estimated delivery', dateLabel(x.deliveryDate, vi)],
    [vi ? 'Địa chỉ giao hàng' : 'Delivery address', o.address],
    [vi ? 'Tổng giá trị' : 'Order total', x.total],
    [vi ? 'Đặt cọc' : 'Deposit', x.deposit],
  ];
  const pay = x.paymentLink
    ? para(vi ? 'Bạn có thể thanh toán qua đường dẫn dưới đây:' : 'You can pay using the link below:') + button(x.paymentLink, vi ? 'Thanh toán' : 'Pay now')
    : '';
  const html = layout(
    origin,
    vi,
    eyebrow(vi ? 'Xác nhận đơn hàng' : 'Order confirmation') +
      h1(vi ? 'Đơn hàng của bạn đã được xác nhận' : 'Your order is confirmed') +
      para(vi ? `Chào ${esc(o.name)},<br>VBamboo đã kiểm tra tồn kho và xác nhận đơn hàng của bạn.` : `Dear ${esc(o.name)},<br>VBamboo has checked stock and confirmed your order.`) +
      itemsTable(o, vi) +
      rows(facts) +
      (x.message ? para(esc(x.message).replace(/\n/g, '<br>')) : '') +
      pay +
      para(vi ? 'Chúng tôi sẽ gửi email kèm thông tin vận chuyển khi hàng rời xưởng.' : 'We will email you the shipping details as soon as your order leaves the workshop.'),
    vi ? `Giao ngày ${dateLabel(x.deliveryDate, vi)}` : `Delivery ${dateLabel(x.deliveryDate, vi)}`,
  );
  const text = plain([
    vi ? `Chào ${o.name},` : `Dear ${o.name},`,
    '',
    vi ? 'VBamboo đã xác nhận đơn hàng của bạn.' : 'VBamboo has confirmed your order.',
    '',
    itemsText(o),
    '',
    ...facts.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
    x.message && `\n${x.message}`,
    x.paymentLink && `\n${vi ? 'Thanh toán' : 'Pay'}: ${x.paymentLink}`,
  ]);
  return { subject, html, text };
}

/** 4 — Sent by VBamboo when the order ships. */
export function mailShipped(o: OrderRequest, x: ShipInput, origin: string) {
  const vi = o.locale === 'vi';
  const subject = vi ? `Đơn hàng ${o.ref} đã được gửi đi` : `Order ${o.ref} has shipped`;
  const facts: [string, string][] = [
    [vi ? 'Mã đơn hàng' : 'Order reference', o.ref],
    [vi ? 'Đơn vị vận chuyển' : 'Carrier', x.carrier],
    [vi ? 'Mã vận đơn' : 'Tracking number', x.tracking],
    [vi ? 'Dự kiến nhận hàng' : 'Expected arrival', x.eta ? dateLabel(x.eta, vi) : ''],
    [vi ? 'Giao đến' : 'Delivering to', o.address],
  ];
  const html = layout(
    origin,
    vi,
    eyebrow(vi ? 'Vận chuyển' : 'Shipping') +
      h1(vi ? 'Đơn hàng của bạn đang trên đường đến' : 'Your order is on its way') +
      para(vi ? `Chào ${esc(o.name)},<br>Đơn hàng của bạn đã rời xưởng VBamboo.` : `Dear ${esc(o.name)},<br>Your order has left the VBamboo workshop.`) +
      itemsTable(o, vi) +
      rows(facts) +
      (x.trackingUrl ? button(x.trackingUrl, vi ? 'Theo dõi đơn hàng' : 'Track your order') : '') +
      (x.message ? para(esc(x.message).replace(/\n/g, '<br>')) : '') +
      para(vi ? 'Khi nhận hàng, vui lòng kiểm tra tình trạng sản phẩm và báo ngay cho chúng tôi nếu có vấn đề.' : 'On delivery, please check each piece and tell us straight away if anything is wrong.'),
    vi ? `Mã vận đơn ${x.tracking}` : `Tracking ${x.tracking}`,
  );
  const text = plain([
    vi ? `Chào ${o.name},` : `Dear ${o.name},`,
    '',
    vi ? 'Đơn hàng của bạn đã được gửi đi.' : 'Your order has shipped.',
    '',
    itemsText(o),
    '',
    ...facts.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`),
    x.trackingUrl && `${vi ? 'Theo dõi' : 'Track'}: ${x.trackingUrl}`,
    x.message && `\n${x.message}`,
  ]);
  return { subject, html, text };
}
