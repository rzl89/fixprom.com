import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FixpromLogo } from '@/components/ui/fixprom-logo';

// Generic 404 — reveals nothing about admin panel existence
export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen theme-editorial bg-paper text-ink flex items-center justify-center p-6">
      <div className="max-w-sm w-full bg-white border border-paper-line rounded-xl p-8 text-center space-y-5">
        <div className="flex items-center justify-center gap-2">
          <FixpromLogo className="w-8 h-8" />
          <span className="font-display text-base font-bold text-ink">Fixprom</span>
        </div>
        <div className="space-y-2">
          <div className="text-5xl font-bold text-cinema-accent font-mono tabular-nums select-none">
            404
          </div>
          <h1 className="font-display text-xl font-bold text-ink">Halaman Tidak Ditemukan</h1>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Halaman yang Anda tuju tidak tersedia atau telah dipindahkan.
          </p>
        </div>
        <Button
          variant="ink"
          size="md"
          onClick={() => navigate('/')}
          icon={<ArrowLeft className="w-4 h-4" />}
          className="w-full"
        >
          Kembali ke Beranda
        </Button>
      </div>
    </div>
  );
};
