import { FIXPROM_CONNECT_RELEASED } from '@/lib/connect-release.mjs';
import { useEffect, useState } from 'react';

/** A release visibility hint, not an entitlement. POST /api/connect enforces authorization. */
export function useConnectAvailability() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (!FIXPROM_CONNECT_RELEASED) return;
    const controller = new AbortController();
    fetch('/api/connect', { cache: 'no-store', signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => {
        if (!controller.signal.aborted) setEnabled(data?.paidEnabled === true);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return enabled;
}
