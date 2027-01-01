import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Megaphone, X } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import type { PublicPromoPopup } from '@/lib/promo-popup.mjs';

const inFlight = new Map<string, Promise<PublicPromoPopup | null>>();
const checked = new Set<string>();
function claimPopup(userId: string, token: string) {
  const existing = inFlight.get(userId);
  if (existing) return existing;
  const request = (async () => {
    // A cacheable, non-personal status check avoids checking Auth for every idle tab.
    const status = await fetch('/api/admin-users?action=get_promo_popup_status', { credentials: 'omit' });
    if (!status.ok) return null;
    const { campaignId } = await status.json();
    if (!campaignId || checked.has(userId + ':' + campaignId)) return null;
    const res = await fetch('/api/admin-users', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ action: 'claim_promo_popup' }), cache: 'no-store',
    });
    if (!res.ok) return null;
    const result = await res.json();
    if (result.popup?.campaignId === campaignId || result.alreadySeen) checked.add(userId + ':' + campaignId);
    return result.popup as PublicPromoPopup | null;
  })().catch(() => null).finally(() => { inFlight.delete(userId); });
  inFlight.set(userId, request);
  return request;
}

export function PromoPopupHost({ adminPath }: { adminPath: string }) {
  const userId = useAuthStore(s => s.user?.id);
  const token = useAuthStore(s => s.session?.access_token);
  const isAnonymous = useAuthStore(s => s.user?.is_anonymous);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [popup, setPopup] = useState<PublicPromoPopup | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const showing = useRef(false);
  const allowed = Boolean(userId && token && !isAnonymous && pathname !== adminPath &&
    !['/login', '/signup', '/auth/confirm', '/aktivasi-langganan'].includes(pathname));
  useEffect(() => {
    if (!allowed || !userId || !token) { showing.current = false; setPopup(null); return; }
    let live = true;
    const check = () => {
      if (document.hidden || showing.current) return;
      void claimPopup(userId, token).then(next => {
        if (live && next?.campaignId) { showing.current = true; setPopup(next); }
      });
    };
    check();
    const timer = window.setInterval(check, 300000);
    document.addEventListener('visibilitychange', check);
    return () => { live = false; clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, [allowed, userId, token]);
  useEffect(() => {
    showing.current = false;
    setPopup(null);
  }, [userId]);
  useEffect(() => {
    if (!popup) return;
    const remaining = Date.parse(popup.expiresAt) - Date.now();
    if (!Number.isFinite(remaining) || remaining <= 0) { showing.current = false; setPopup(null); return; }
    const timer = window.setTimeout(() => { showing.current = false; setPopup(null); }, Math.min(remaining, 2147483647));
    return () => clearTimeout(timer);
  }, [popup]);
  useEffect(() => {
    if (!popup || !dialog.current) return;
    const el = dialog.current;
    if (!el.open) el.showModal();
    return () => { if (el.open) el.close(); };
  }, [popup]);
  const close = () => { showing.current = false; setPopup(null); };
  if (!popup || !allowed) return null;
  const go = () => {
    const code = popup.voucherCode;
    close();
    navigate(code ? '/pricing?voucher=' + encodeURIComponent(code) : '/pricing');
  };
  return <dialog ref={dialog} onCancel={close} aria-labelledby="promo-popup-title" aria-describedby="promo-popup-description"
    className="m-auto w-[90vw] max-w-md max-h-[85vh] overflow-y-auto rounded-2xl border border-paper-line bg-paper text-ink shadow-2xl backdrop:bg-ink/50">
    <div className="relative">
      {popup.imageUrl && <img src={popup.imageUrl} alt="" referrerPolicy="no-referrer"
        onError={e => { e.currentTarget.hidden = true; }} className="w-full max-h-52 object-cover" />}
      <button type="button" autoFocus onClick={close} aria-label="Tutup promo"
        className="absolute right-3 top-3 rounded-full bg-white p-2 text-ink shadow-sm"><X className="w-4 h-4" /></button>
    </div>
    <div className="space-y-3 p-5 sm:p-6">
      <div className="flex items-center gap-2 text-xs font-semibold text-cinema-accent"><Megaphone className="w-4 h-4" /> Promo Fixprom</div>
      <h2 id="promo-popup-title" className="text-xl font-bold">{popup.title}</h2>
      <p id="promo-popup-description" className="text-sm whitespace-pre-wrap text-ink-secondary">{popup.description}</p>
      {popup.voucherCode && <p className="text-sm font-mono font-semibold">{popup.voucherCode}</p>}
      <div className="flex flex-wrap gap-3 pt-1">
        <button type="button" onClick={go} className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white">{popup.buttonText}</button>
        <button type="button" onClick={close} className="rounded-lg border border-paper-line px-4 py-2.5 text-sm">Nanti saja</button>
      </div>
    </div>
  </dialog>;
}

