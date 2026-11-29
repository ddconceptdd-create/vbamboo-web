'use client';

import { useEffect, useState } from 'react';
import type { OrderRequest } from '@/lib/order';

type Kind = 'confirm' | 'ship';

/**
 * VBamboo's order desk. Opened from the link in a request email (the request
 * travels in the link, signed), it previews and sends the two follow-up emails:
 * "order confirmed + delivery date" and "shipped". Needs the desk password.
 */
export default function OrderDesk() {
  const [token, setToken] = useState('');
  const [order, setOrder] = useState<OrderRequest | null>(null);
  const [password, setPassword] = useState('');
  const [kind, setKind] = useState<Kind>('confirm');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const [status, setStatus] = useState<{ tone: 'ok' | 'error' | 'info'; text: string } | null>(null);
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const read = () => {
      const d = new URLSearchParams(window.location.hash.slice(1)).get('d') ?? '';
      setToken(d);
      try {
        const json = atob(d.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'));
        setOrder(JSON.parse(new TextDecoder().decode(Uint8Array.from(json, (c) => c.charCodeAt(0)))));
      } catch {
        setOrder(null);
      }
      try {
        setPassword(sessionStorage.getItem('vb-desk') ?? '');
      } catch {}
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFields((f) => ({ ...f, [k]: e.target.value }));
    setArmed(false);
  };

  async function call(send: boolean) {
    setBusy(true);
    setStatus(null);
    try {
      sessionStorage.setItem('vb-desk', password);
    } catch {}
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, token, kind, fields, preview: !send }),
      });
      const json = await res.json().catch(() => ({}));
      if (json.error === 'password') setStatus({ tone: 'error', text: 'Sai mật khẩu.' });
      else if (json.error === 'token') setStatus({ tone: 'error', text: 'Liên kết không hợp lệ hoặc đã bị sửa. Mở lại từ email yêu cầu.' });
      else if (json.error === 'deliveryDate') setStatus({ tone: 'error', text: 'Cần nhập ngày giao.' });
      else if (json.error === 'carrier') setStatus({ tone: 'error', text: 'Cần nhập đơn vị vận chuyển.' });
      else if (!res.ok || !json.ok) setStatus({ tone: 'error', text: 'Chưa gửi được. Kiểm tra cài đặt email (Resend) rồi thử lại.' });
      else if (send) {
        setStatus({ tone: 'ok', text: `Đã gửi cho ${json.sentTo} (bản sao về hộp thư VBamboo).` });
        setArmed(false);
      } else {
        setPreview({ subject: json.subject, html: json.html });
        setArmed(true);
      }
    } catch {
      setStatus({ tone: 'error', text: 'Mất kết nối. Thử lại.' });
    }
    setBusy(false);
  }

  if (!token || !order) {
    return (
      <div className="desk__empty">
        <h1 className="page-head__title">Bàn xử lý đơn hàng</h1>
        <p className="prose">Mở trang này từ nút “Mở bàn xử lý đơn hàng” trong email yêu cầu báo giá. Mỗi email mang sẵn thông tin của yêu cầu đó.</p>
      </div>
    );
  }

  const input = (k: string, label: string, type = 'text', hint?: string) => (
    <div className="field">
      <label className="field__label" htmlFor={`d-${k}`}>{label}</label>
      <input id={`d-${k}`} type={type} value={fields[k] ?? ''} onChange={set(k)} />
      {hint && <p className="field__hint">{hint}</p>}
    </div>
  );

  return (
    <div className="desk__grid">
      <div className="desk__panel">
        <span className="eyebrow">Bàn xử lý đơn hàng</span>
        <h1 className="desk__title">{order.ref}</h1>
        <dl className="desk__facts">
          <div><dt>Khách</dt><dd>{[order.name, order.company].filter(Boolean).join(' · ')}</dd></div>
          <div><dt>Email</dt><dd>{order.email}</dd></div>
          <div><dt>Điện thoại</dt><dd>{order.phone}</dd></div>
          <div><dt>Ngôn ngữ email</dt><dd>{order.locale === 'vi' ? 'Tiếng Việt' : 'English'}</dd></div>
          <div><dt>Sản phẩm</dt><dd>{order.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}</dd></div>
          {order.address && <div><dt>Giao đến</dt><dd>{order.address}</dd></div>}
        </dl>

        <div className="view-switch desk__kind" role="group" aria-label="Loại email">
          <button type="button" aria-pressed={kind === 'confirm'} onClick={() => { setKind('confirm'); setPreview(null); setArmed(false); }}>Xác nhận đơn</button>
          <button type="button" aria-pressed={kind === 'ship'} onClick={() => { setKind('ship'); setPreview(null); setArmed(false); }}>Đã gửi hàng</button>
        </div>

        <div className="form desk__form">
          {kind === 'confirm' ? (
            <>
              {input('deliveryDate', 'Ngày giao dự kiến', 'date')}
              <div className="form__row">
                {input('total', 'Tổng giá trị (không bắt buộc)', 'text', 'Ví dụ: 48.500.000 ₫')}
                {input('deposit', 'Đặt cọc (không bắt buộc)')}
              </div>
              {input('paymentLink', 'Liên kết thanh toán (để trống khi chưa có)', 'url', 'VNPay / MoMo / VietQR, bắt đầu bằng https://')}
            </>
          ) : (
            <>
              <div className="form__row">
                {input('carrier', 'Đơn vị vận chuyển')}
                {input('tracking', 'Mã vận đơn (không bắt buộc)')}
              </div>
              <div className="form__row">
                {input('trackingUrl', 'Link theo dõi (không bắt buộc)', 'url')}
                {input('eta', 'Ngày dự kiến nhận (không bắt buộc)', 'date')}
              </div>
            </>
          )}
          <div className="field">
            <label className="field__label" htmlFor="d-message">Lời nhắn thêm cho khách (không bắt buộc)</label>
            <textarea id="d-message" rows={3} value={fields.message ?? ''} onChange={set('message')} />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="d-pw">Mật khẩu bàn xử lý</label>
            <input id="d-pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="desk__actions">
            <button type="button" className="btn btn--ghost" disabled={busy || !password} onClick={() => call(false)}>Xem trước email</button>
            <button type="button" className="btn" disabled={busy || !armed} onClick={() => call(true)}>
              Gửi cho khách <span aria-hidden="true">→</span>
            </button>
          </div>
          {!armed && <p className="field__hint">Xem trước trước khi gửi; sửa nội dung thì cần xem trước lại.</p>}
          {status && <p className={status.tone === 'ok' ? 'form-success' : 'form-error'} role="status">{status.text}</p>}
        </div>
      </div>
      <div className="desk__preview">
        {preview ? (
          <>
            <p className="desk__subject"><span className="eyebrow">Tiêu đề</span> {preview.subject}</p>
            <iframe title="Xem trước email" srcDoc={preview.html} sandbox="" />
          </>
        ) : (
          <p className="desk__placeholder">Bản xem trước email hiện ở đây.</p>
        )}
      </div>
    </div>
  );
}
