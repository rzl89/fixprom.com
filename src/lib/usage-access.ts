import { useState, useEffect } from 'react';
import { getAdminAuthHeaders } from '@/stores/admin-store';
import type { Rate } from './usage-report';

export async function adminRequest(action: string, signal?: AbortSignal, rate?: Rate) {
  const headers = await getAdminAuthHeaders();
  if (!headers.Authorization) throw Error('Masuk dengan akun Master Admin untuk membuka laporan.');
  const response = await fetch('/api/admin-users?action=' + action, {
    headers: { Authorization: headers.Authorization, 'Content-Type': 'application/json' },
    signal,
    cache: 'no-store',
    ...(rate ? { method: 'POST', body: JSON.stringify({ action, rate }) } : {}),
  });
  if (!response.ok)
    throw Error(
      response.status === 403 || response.status === 401
        ? 'Masuk dengan akun Master Admin untuk membuka laporan.'
        : 'Laporan belum bisa diakses. Coba muat ulang.',
    );
  return response.json();
}

export function useUsageAccess(active: boolean, user?: string) {
  const [verified, setVerified] = useState<string>();
  useEffect(() => {
    const ctrl = new AbortController();
    if (active && user)
      adminRequest('usage_access', ctrl.signal)
        .then((r) => {
          if (!ctrl.signal.aborted && r.ok) setVerified(user);
        })
        .catch(() => {});
    return () => {
      ctrl.abort();
      setVerified(undefined);
    };
  }, [active, user]);
  return active && !!user && verified === user;
}
