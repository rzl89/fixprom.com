import React from 'react';
import { NavLink } from 'react-router-dom';
import { MailCheck, ArrowRight } from 'lucide-react';

/**
 * Shown after clicking the email confirmation link from Supabase.
 */
export const EmailConfirmPage: React.FC = () => {
  return (
    <div className="min-h-screen theme-editorial bg-paper text-ink flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-sm bg-white border border-paper-line rounded-xl p-7 text-center space-y-6">
        <div className="w-14 h-14 rounded-xl bg-[#EBF5F0] border border-[#C6E4D4] flex items-center justify-center mx-auto">
          <MailCheck className="w-7 h-7 text-[#1F6F4A]" />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-md overflow-hidden border border-ink/15 bg-ink">
              <img src="/fixprom-icon.png" alt="Fixprom" className="w-full h-full object-cover" />
            </div>
            <span className="font-display text-sm font-bold text-ink">Fixprom</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-ink">Email Dikonfirmasi</h1>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Akun Anda aktif. Silakan masuk untuk mulai menyusun storyboard di studio.
          </p>
        </div>

        <NavLink
          to="/login"
          className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-ink hover:bg-[#292724] text-paper text-sm font-medium transition-colors"
        >
          Masuk ke Studio
          <ArrowRight className="w-4 h-4" />
        </NavLink>

        <NavLink to="/" className="text-xs text-ink-secondary hover:text-ink transition-colors block">
          ← Kembali ke beranda
        </NavLink>
      </div>
    </div>
  );
};
