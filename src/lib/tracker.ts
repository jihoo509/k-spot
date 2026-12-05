import { supabase } from './supabase';

export async function trackEvent({
  eventType,
  spotSlug,
  lang,
  channel,
}: {
  eventType: 'view' | 'contact_click';
  spotSlug: string;
  lang: string;
  channel?: string;
}) {
  if (!supabase) return;
  try {
    await supabase.from('site_events').insert({
      event_type: eventType,
      spot_slug: spotSlug,
      lang,
      channel: channel || null,
    });
  } catch (err) {
    console.error('Track event failed:', err);
  }
}