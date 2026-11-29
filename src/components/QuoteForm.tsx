'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import type { Dict, Locale } from '@/i18n';
import type { FormProduct } from '@/components/EnquiryForm';
import { BUDGETS, CUSTOMER_TYPES, PROJECT_TYPES } from '@/lib/order';

type Line = { id: number; slug: string; finish: string; fabric: string; qty: number };
type State = 'idle' | 'sending' | 'sent' | 'error';

const subscribe = () => () => {};

/**
 * Quote / order request: who you are, the project, the pieces (several, each with
 * its version and quantity), delivery, budget, drawings. Arriving from a product
 * page pre-fills the first piece with the version chosen there.
 */
export default function QuoteForm(props: { products: FormProduct[]; locale: Locale; dict: Dict['quote'] }) {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => '');
  return <Inner key={search} {...props} search={search} />;
}

function Inner({ products, locale, dict, search }: { products: FormProduct[]; locale: Locale; dict: Dict['quote']; search: string }) {
  const first = (() => {
    const sp = new URLSearchParams(search);
    const p = products.find((x) => x.slug === sp.get('product'));
    return {
      id: 1,
      slug: p?.slug ?? '',
      finish: p ? (p.finishes.find((f) => f.key === sp.get('finish'))?.key ?? p.finishes[0]?.key ?? '') : '',
      fabric: p ? (p.fabrics.find((f) => f.key === sp.get('fabric'))?.key ?? p.fabrics[0]?.key ?? '') : '',
      qty: 1,
    };
  })();
  const sp0 = new URLSearchParams(search);
  const fromProject = (sp0.get('products') ?? '')
    .split(',')
    .map((s) => products.find((x) => x.slug === s.trim()))
    .filter((p): p is FormProduct => Boolean(p))
    .map((p, i) => ({ id: i + 1, slug: p.slug, finish: p.finishes[0]?.key ?? '', fabric: p.fabrics[0]?.key ?? '', qty: 1 }));
  const prefill = {
    ptype: PROJECT_TYPES.some((c) => c.key === sp0.get('ptype')) ? (sp0.get('ptype') as string) : '',
    notes: sp0.get('ref') ? `${dict.reference}: ${sp0.get('ref')}` : '',
    drawings: sp0.get('drawings') === 'yes',
  };
  const [lines, setLines] = useState<Line[]>(fromProject.length ? fromProject : [first]);
  const [state, setState] = useState<State>('idle');
  const [done, setDone] = useState<{ ref: string; email: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const nextId = useRef(Math.max(2, fromProject.length + 1));
  const formRef = useRef<HTMLFormElement>(null);

  const setLine = (id: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const chooseProduct = (id: number, slug: string) => {
    const p = products.find((x) => x.slug === slug);
    setLine(id, { slug, finish: p?.finishes[0]?.key ?? '', fabric: p?.fabrics[0]?.key ?? '' });
  };
  const addLine = () => setLines((ls) => [...ls, { id: nextId.current++, slug: '', finish: '', fabric: '', qty: 1 }]);
  const removeLine = (id: number) => setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.id !== id) : ls));

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const e: Record<string, string> = {};
    for (const el of Array.from(form.elements) as HTMLInputElement[]) {
      if (!el.name || el.type === 'hidden') continue;
      if (el.validity.valueMissing || (el.required && !el.value.trim())) e[el.name] = dict.required;
      else if (el.type === 'email' && el.validity.typeMismatch) e[el.name] = dict.invalidEmail;
    }
    const chosen = lines.filter((l) => l.slug);
    if (!chosen.length) e['item-0'] = dict.needItem;
    setErrors(e);
    if (Object.keys(e).length) {
      form.querySelector<HTMLElement>(`[name="${Object.keys(e)[0]}"]`)?.focus();
      return;
    }
    setState('sending');
    const data = Object.fromEntries(new FormData(form));
    const items = chosen.map((l) => {
      const p = products.find((x) => x.slug === l.slug)!;
      return {
        slug: l.slug,
        name: p.name,
        finish: p.finishes.find((f) => f.key === l.finish)?.name ?? '',
        fabric: p.fabrics.find((f) => f.key === l.fabric)?.name ?? '',
        qty: l.qty,
      };
    });
    try {
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, items, locale }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error();
      setDone({ ref: json.ref, email: String(data.email) });
      setState('sent');
      window.scrollTo({ top: (formRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 140, behavior: 'smooth' });
    } catch {
      setState('error');
    }
  }

  if (state === 'sent' && done) {
    return (
      <div className="form-done" role="status">
        <span className="logo logo--emblem logo--grey form-done__mark" aria-hidden="true" />
        <h2 className="section-head__title">{dict.sent}</h2>
        <p className="prose">{dict.sentBody.replace('{ref}', done.ref).replace('{email}', done.email)}</p>
      </div>
    );
  }

  const err = (n: string) => (errors[n] ? <p className="field__error" id={`err-${n}`}>{errors[n]}</p> : null);
  const aria = (n: string) => (errors[n] ? { 'aria-invalid': true, 'aria-describedby': `err-${n}` } : {});
  const clear = (ev: React.FormEvent<HTMLFormElement>) => {
    const el = ev.target as HTMLInputElement;
    if (el.name && errors[el.name] && el.validity.valid)
      setErrors((prev) => {
        const next = { ...prev };
        delete next[el.name];
        return next;
      });
  };
  const opt = (s: string) => `${s} (${dict.optional})`;

  return (
    <form ref={formRef} className="form quote" onSubmit={onSubmit} onInput={clear} onChange={clear} noValidate>
      <fieldset className="quote__group">
        <legend className="eyebrow">{dict.you}</legend>
        <fieldset className="field">
          <legend className="field__label">{dict.customerType}</legend>
          <div className="enquiry__types">
            {CUSTOMER_TYPES.map((c, i) => (
              <label key={c.key} className="chip-radio">
                <input type="radio" name="customerType" value={c.key} defaultChecked={i === 0} required />
                <span>{c[locale]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="form__row">
          <div className="field">
            <label className="field__label" htmlFor="q-name">{dict.name}</label>
            <input id="q-name" name="name" autoComplete="name" required {...aria('name')} />
            {err('name')}
          </div>
          <div className="field">
            <label className="field__label" htmlFor="q-company">{opt(dict.company)}</label>
            <input id="q-company" name="company" autoComplete="organization" />
          </div>
        </div>
        <div className="form__row">
          <div className="field">
            <label className="field__label" htmlFor="q-email">{dict.email}</label>
            <input id="q-email" name="email" type="email" autoComplete="email" required {...aria('email')} />
            {err('email')}
          </div>
          <div className="field">
            <label className="field__label" htmlFor="q-phone">{dict.phone}</label>
            <input id="q-phone" name="phone" type="tel" autoComplete="tel" required {...aria('phone')} />
            {err('phone')}
          </div>
        </div>
      </fieldset>

      <fieldset className="quote__group">
        <legend className="eyebrow">{dict.project}</legend>
        <div className="form__row">
          <div className="field">
            <label className="field__label" htmlFor="q-ptype">{dict.projectType}</label>
            <select id="q-ptype" name="projectType" defaultValue={prefill.ptype}>
              <option value="">—</option>
              {PROJECT_TYPES.map((c) => (
                <option key={c.key} value={c.key}>{c[locale]}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="q-ploc">{opt(dict.projectLocation)}</label>
            <input id="q-ploc" name="projectLocation" />
          </div>
        </div>
      </fieldset>

      <fieldset className="quote__group">
        <legend className="eyebrow">{dict.pieces}</legend>
        <ol className="quote__lines">
          {lines.map((l, i) => {
            const p = products.find((x) => x.slug === l.slug);
            return (
              <li key={l.id} className="quote__line">
                <div className="field quote__product">
                  <label className="field__label" htmlFor={`q-item-${l.id}`}>{dict.product}</label>
                  <select id={`q-item-${l.id}`} name={i === 0 ? 'item-0' : undefined} value={l.slug} onChange={(e) => chooseProduct(l.id, e.target.value)} {...aria(i === 0 ? 'item-0' : '')}>
                    <option value="">{dict.choose}</option>
                    {products.map((x) => (
                      <option key={x.slug} value={x.slug}>{x.collection ? `${x.name} · ${x.collection}` : x.name}</option>
                    ))}
                  </select>
                  {i === 0 && err('item-0')}
                </div>
                {p && p.finishes.length > 0 && (
                  <div className="field">
                    <label className="field__label" htmlFor={`q-fin-${l.id}`}>{dict.finish}</label>
                    <select id={`q-fin-${l.id}`} value={l.finish} onChange={(e) => setLine(l.id, { finish: e.target.value })}>
                      {p.finishes.map((f) => (
                        <option key={f.key} value={f.key}>{f.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                {p && p.fabrics.length > 0 && (
                  <div className="field">
                    <label className="field__label" htmlFor={`q-fab-${l.id}`}>{dict.fabric}</label>
                    <select id={`q-fab-${l.id}`} value={l.fabric} onChange={(e) => setLine(l.id, { fabric: e.target.value })}>
                      {p.fabrics.map((f) => (
                        <option key={f.key} value={f.key}>{f.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="field quote__qty">
                  <label className="field__label" htmlFor={`q-qty-${l.id}`}>{dict.qty}</label>
                  <input id={`q-qty-${l.id}`} type="number" inputMode="numeric" min={1} max={9999} value={l.qty} onChange={(e) => setLine(l.id, { qty: Math.max(1, Math.min(9999, Number(e.target.value) || 1)) })} />
                </div>
                {lines.length > 1 && (
                  <button type="button" className="quote__remove link-line" onClick={() => removeLine(l.id)}>
                    {dict.remove}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
        <button type="button" className="btn btn--ghost quote__add" onClick={addLine}>
          + {dict.add}
        </button>
      </fieldset>

      <fieldset className="quote__group">
        <legend className="eyebrow">{dict.delivery}</legend>
        <div className="form__row">
          <div className="field">
            <label className="field__label" htmlFor="q-when">{opt(dict.when)}</label>
            <input id="q-when" name="delivery" type="month" />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="q-budget">{opt(dict.budget)}</label>
            <select id="q-budget" name="budget" defaultValue="">
              <option value="">—</option>
              {BUDGETS.map((c) => (
                <option key={c.key} value={c.key}>{c[locale]}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="q-address">{dict.address}</label>
          <textarea id="q-address" name="address" rows={2} autoComplete="street-address" required {...aria('address')} />
          {err('address')}
        </div>
        <fieldset className="field">
          <legend className="field__label">{dict.drawings}</legend>
          <div className="radio-row">
            <label className="radio"><input type="radio" name="drawings" value="no" defaultChecked={!prefill.drawings} /> {dict.no}</label>
            <label className="radio"><input type="radio" name="drawings" value="yes" defaultChecked={prefill.drawings} /> {dict.yes}</label>
          </div>
          <p className="field__hint">{dict.drawingsNote}</p>
        </fieldset>
        <div className="field">
          <label className="field__label" htmlFor="q-notes">{opt(dict.notes)}</label>
          <textarea id="q-notes" name="notes" rows={4} defaultValue={prefill.notes} />
        </div>
      </fieldset>

      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
      <button className="btn" disabled={state === 'sending'}>
        {state === 'sending' ? dict.sending : dict.send}
        <span aria-hidden="true">→</span>
      </button>
      {state === 'error' && <p className="form-error" role="alert">{dict.error}</p>}
    </form>
  );
}
