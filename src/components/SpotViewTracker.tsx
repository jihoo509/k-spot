'use client';

import { useEffect } from 'react';
import { trackEvent } from '@/lib/tracker';

export default function SpotViewTracker({
  spotSlug,
  lang,
}: {
  spotSlug: string;
  lang: string;
}) {
  useEffect(() => {
    if (!spotSlug) return;

    const sessionKey = `kspot_viewed_${lang}_${spotSlug}`;
    if (typeof window !== 'undefined') {
      if (sessionStorage.getItem(sessionKey)) return;
      sessionStorage.setItem(sessionKey, '1');
    }

    trackEvent({
      eventType: 'view',
      spotSlug,
      lang,
    });
  }, [spotSlug, lang]);

  return null;
}