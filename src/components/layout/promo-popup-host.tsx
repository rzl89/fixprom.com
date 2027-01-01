import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { showGuestPromo } from '@/lib/guest-promo';
import type { PublicPromoPopup } from '@/lib/promo-popup.mjs';

const nextCheck = new Map<string, number>();
const isExpired = (popup: PublicPromoPopup) => Boolean(popup.expiresAt && !(Date.parse(popup.expiresAt) > Date.now()));
const idle = () => !document.hidden && !document.querySelector('dialog[open], [aria-modal="true"]')
  && !document.activeElement?.matches('input, textarea, select, [contenteditable="true"]');

function post(token: string, data: object) {
  return fetch('/api/admin-users', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(data), cache: 'no-store', keepalive: true,
  });
}

export function PromoPopupHost({ guestOffer }: { guestOffer?: PublicPromoPopup }) {
  const initialized = useAuthStore(s => s.initialized);
  const user = useAuthStore(s => s.user);
  const token = useAuthStore(s => s.session?.access_token);
  if (!initialized) return null;
  if (!user || user.is_anonymous) {
    return guestOffer ? <PopupController key={guestOffer.campaignId} guestOffer={guestOffer} /> : null;
  }
  if (!token) return null;
  return <PopupController key={user.id} userId={user.id} token={token} />;
}

function PopupController({ userId = '', token = '', guestOffer }: {
  userId?: string; token?: string; guestOffer?: PublicPromoPopup;
}) {
  const navigate = useNavigate();
  const [popup, setPopup] = useState<PublicPromoPopup | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let live = true;
    let timer: number;
    const check = async () => {
      if (!live) return;
      if (document.hidden) return;
      if (!idle()) { timer = window.setTimeout(check, 3000); return; }
      if (guestOffer) {
        if (!isExpired(guestOffer)) setPopup(guestOffer);
        return;
      }
      if (!token || (nextCheck.get(userId) || 0) > Date.now()) return;
      try {
        const status = await fetch('/api/admin-users?action=get_promo_popup_status', { credentials: 'omit' });
        if (!status.ok || !(await status.json()).available || !live || !idle()) return;
        nextCheck.set(userId, Date.now() + 300000);
        const response = await post(token, { action: 'claim_promo_popup' });
        if (!response.ok) return;
        const { popup: offer } = await response.json();
        if (live && idle() && offer?.campaignId && !isExpired(offer)) setPopup(offer);
      } catch { /* Promo availability must never block the page. */ }
    };
    const schedule = () => {
      clearTimeout(timer);
      if (!document.hidden) timer = window.setTimeout(check, 3000);
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      live = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [userId, token, guestOffer]);

  useEffect(() => {
    const el = dialog.current;
    if (!popup || !el) return;
    let live = true;
    if (!token) {
      const tryOpen = () => {
        if (!live) return;
        if (!idle() || isExpired(popup) || !showGuestPromo(popup.voucherCode, () => el.showModal())) setPopup(null);
      };
      if (navigator.locks) {
        void navigator.locks.request('fixprom:guest-promo', tryOpen).catch(() => { if (live) setPopup(null); });
      } else tryOpen();
    } else {
      el.showModal();
      void post(token, { action: 'promo_popup_event', campaignId: popup.campaignId, event: 'view' }).catch(() => {});
    }
    const remaining = Date.parse(popup.expiresAt) - Date.now();
    const timer = window.setTimeout(() => setPopup(null), Math.min(remaining || 3600000, 3600000));
    return () => { live = false; clearTimeout(timer); el.close(); };
  }, [popup, token]);

  if (!popup) return null;
  const close = () => setPopup(null);
  const go = () => {
    close();
    if (isExpired(popup)) return;
    if (token) void post(token, { action: 'promo_popup_event', campaignId: popup.campaignId, event: 'click' }).catch(() => {});
    const products = popup.products || [];
    const billing = products.some(k => k.endsWith('_monthly')) ? 'monthly' : 'yearly';
    const params = new URLSearchParams();
    if (popup.voucherCode) {
      params.set('voucher', popup.voucherCode);
      params.set('billing', billing);
    }
    if (!token) {
      params.set('promo', '1');
      navigate({ pathname: '/pricing', search: params.toString() });
      return;
    }
    navigate({ pathname: '/pricing', search: params.toString() }, {
      state: { promo: { products, code: popup.voucherCode, userId, expiresAt: popup.expiresAt } },
    });
  };
  const fixed = popup.variant === 'fixed';
  const expiry = popup.expiresAt && new Date(popup.expiresAt).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
  return <dialog ref={dialog} onCancel={close} aria-labelledby="promo-title" aria-describedby="promo-description"
    className="m-auto w-[92vw] max-w-md max-h-[88dvh] overflow-y-auto rounded-2xl bg-paper text-ink shadow-2xl backdrop:bg-ink/55">
    <button type="button" autoFocus onClick={close} aria-label="Tutup promo"
      className="absolute right-3 top-3 z-10 rounded-full bg-white text-ink p-2.5 shadow-sm"><X size={18} /></button>
    <button type="button" onClick={go} className="block w-full text-left cursor-pointer break-words focus-visible:outline-offset-[-4px]">
      {popup.imageUrl && <img src={popup.imageUrl} alt="" referrerPolicy="no-referrer"
        onError={e => { e.currentTarget.hidden = true; }} className="w-full max-h-52 object-cover" />}
      <span className={'block p-6 ' + (fixed ? 'bg-[#164838] text-white' : 'bg-[#28231e] text-[#fff9ed]')}>
        <span className={'block text-xs font-bold tracking-widest uppercase mb-5 ' + (fixed ? 'text-[#acf0c6]' : 'text-[#ffba8c]')}>
          Fixprom / Langganan
        </span>
        <span id="promo-title" className={'block font-display font-bold leading-tight ' +
          (popup.variant === 'percent' ? 'text-4xl sm:text-5xl' : 'text-3xl')}>{popup.title}</span>
        <span id="promo-description" className="block mt-2 whitespace-pre-wrap">{popup.description}</span>
      </span>
      <span className="block px-6 pt-5 space-y-2 text-sm">
        {popup.terms?.map(line => <span className="block" key={line}>{line}</span>)}
        {expiry && <span className="block font-medium">Hingga {expiry}&nbsp;WIB</span>}
        {popup.voucherCode && <span className="flex flex-wrap justify-between gap-2 border-y border-dashed border-ink/30 py-3 !mt-4">
          {!token ? 'Kode voucher' : 'Voucher otomatis'} <strong className="font-mono break-all">{popup.voucherCode}</strong>
        </span>}
        {!token && <span className="block">Pilih paket, lalu masuk untuk memeriksa voucher.</span>}
        <span className={'flex items-center justify-center gap-2 rounded-lg p-3 !mt-5 font-semibold text-white ' +
          (fixed ? 'bg-[#164838]' : 'bg-ink')}>{popup.buttonText}<ArrowRight size={17} /></span>
      </span>
    </button>
    <button type="button" onClick={close} className="w-full py-4 text-sm font-semibold">Nanti saja</button>
  </dialog>;
}
