import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

// Generic 404 — reveals nothing about admin panel existence
export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen theme-editorial bg-[#F6F4EE] text-[#141413] flex items-center justify-center p-6">
      <div className="max-w-sm w-full bg-white border border-[#DDD6C9] rounded-xl p-8 text-center space-y-5">
        <div className="space-y-2">
          <div className="text-5xl font-bold text-[#B85D14] font-mono tabular-nums select-none">
            404
          </div>
          <h1 className="font-display text-xl font-bold text-[#141413]">Halaman Tidak Ditemukan</h1>
          <p className="text-sm text-[#57534E] leading-relaxed">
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
