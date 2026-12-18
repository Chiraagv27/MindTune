import { useEffect, useState } from 'react';

import { authHeaders } from '@/lib/client/authHeader';
import type { ProviderId } from '@/lib/types';

interface ApiConfigResponse {
  providers: Record<ProviderId, boolean>;
}

const emptyProviders: ApiConfigResponse['providers'] = {
  google: false,
  openai: false,
  anthropic: false,
  groq: false,
};

export function useApiConfig(userId?: string) {
  const [config, setConfig] = useState<ApiConfigResponse | null>(null);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    void authHeaders()
      .then((headers) => fetch('/api/config', { headers }))
      .then(async (r) => {
        const ct = r.headers.get('content-type') ?? '';
        if (!r.ok || !ct.includes('application/json')) {
          throw new Error('config unavailable');
        }
        return r.json() as Promise<ApiConfigResponse>;
      })
      .then((data) => {
        if (!cancelled) setConfig(data);
      })
      .catch(() => {
        if (!cancelled) setConfig({ providers: { ...emptyProviders } });
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const hasServerKey = (provider: ProviderId) =>
    Boolean(userId && config?.providers?.[provider]);

  return { config, hasServerKey };
}
