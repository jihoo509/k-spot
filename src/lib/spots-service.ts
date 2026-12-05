import { cacheLife } from 'next/cache';
import { supabase } from './supabase';
import { SPOTS_DATA, SpotDetail } from '@/data/spots';

export async function getSpotsByLang(lang: string): Promise<SpotDetail[]> {
  const fallbackSpots = Object.keys(SPOTS_DATA).map(
    (key) => SPOTS_DATA[key][lang] || SPOTS_DATA[key]['ko']
  );

  if (!supabase) {
    return fallbackSpots;
  }

  try {
    const { data, error } = await supabase
      .from('spots')
      .select(`
        slug,
        category_key,
        region_key,
        image_url,
        video_url,
        hours,
        phone,
        kakao_id,
        line_id,
        wechat_id,
        instagram_id,
        whatsapp,
        sort_order,
        spot_translations (
          lang,
          category_name,
          region_name,
          name,
          title,
          description,
          location,
          subway,
          price_guide,
          payment_method,
          notice,
          contact_label,
          contact_link,
          keywords,
          features,
          room_types
        )
      `)
      .order('sort_order', { ascending: true });

    if (error || !data || data.length === 0) {
      return fallbackSpots;
    }

    const mapped = data
      .map((spot: any) => {
        const translations: any[] = spot.spot_translations || [];
        const tr =
          translations.find((t) => t.lang === lang) ||
          translations.find((t) => t.lang === 'ko') ||
          translations[0];

        if (!tr) {
          return SPOTS_DATA[spot.slug]?.[lang] || SPOTS_DATA[spot.slug]?.['ko'] || null;
        }

        return {
          slug: spot.slug,
          categoryKey: spot.category_key,
          categoryName: tr.category_name,
          name: tr.name,
          regionKey: spot.region_key,
          regionName: tr.region_name,
          imageUrl: spot.image_url || undefined,
          videoUrl: spot.video_url || undefined,
          title: tr.title,
          desc: tr.description,
          keywords: tr.keywords || [],
          features: tr.features || [],
          location: tr.location,
          subway: tr.subway,
          hours: spot.hours,
          phone: spot.phone || '',
          kakao_id: spot.kakao_id || '',
          line_id: spot.line_id || '',
          wechat_id: spot.wechat_id || '',
          instagram_id: spot.instagram_id || '',
          whatsapp: spot.whatsapp || '',
          price_guide: tr.price_guide,
          room_types: tr.room_types || [],
          payment_method: tr.payment_method,
          notice: tr.notice || '',
          contact_label: tr.contact_label,
          contact_link: tr.contact_link,
        } as SpotDetail;
      })
      .filter((item): item is SpotDetail => item !== null);

    return mapped.length > 0 ? mapped : fallbackSpots;
  } catch {
    return fallbackSpots;
  }
}

export async function getSpotBySlug(
  slug: string,
  lang: string
): Promise<SpotDetail | null> {
  const fallback = SPOTS_DATA[slug]?.[lang] || SPOTS_DATA[slug]?.['ko'] || null;

  if (!supabase) {
    return fallback;
  }

  try {
    const { data, error } = await supabase
      .from('spots')
      .select(`
        slug,
        category_key,
        region_key,
        image_url,
        video_url,
        hours,
        phone,
        kakao_id,
        line_id,
        wechat_id,
        instagram_id,
        whatsapp,
        spot_translations (
          lang,
          category_name,
          region_name,
          name,
          title,
          description,
          location,
          subway,
          price_guide,
          early_price,
          early_desc,
          regular_price,
          regular_desc,
          table_rows,
          payment_method,
          notice,
          contact_label,
          contact_link,
          keywords,
          features,
          room_types
        )
      `)
      .eq('slug', slug)
      .maybeSingle();

    if (error || !data) {
      return fallback;
    }

    const translations: any[] = (data as any).spot_translations || [];
    const tr =
      translations.find((t) => t.lang === lang) ||
      translations.find((t) => t.lang === 'ko') ||
      translations[0];

    const koTr = translations.find((t) => t.lang === 'ko');

    if (!tr) {
      return fallback;
    }

    return {
      slug: (data as any).slug,
      categoryKey: (data as any).category_key,
      categoryName: tr.category_name,
      name: tr.name,
      regionKey: (data as any).region_key,
      regionName: tr.region_name,
      imageUrl: (data as any).image_url || undefined,
      videoUrl: (data as any).video_url || undefined,
      title: tr.title,
      desc: tr.description,
      keywords: tr.keywords || [],
      features: tr.features || [],
      location: tr.location,
      subway: tr.subway,
      hours: (data as any).hours,
      phone: (data as any).phone || '',
      kakao_id: (data as any).kakao_id || '',
      line_id: (data as any).line_id || '',
      wechat_id: (data as any).wechat_id || '',
      instagram_id: (data as any).instagram_id || '',
      whatsapp: (data as any).whatsapp || '',
      price_guide: tr.price_guide,
      room_types: tr.room_types || [],
      payment_method: tr.payment_method,
      notice: tr.notice || '',
      contact_label: tr.contact_label,
      contact_link: tr.contact_link,
      early_price: tr.early_price,
      early_desc: tr.early_desc,
      regular_price: tr.regular_price,
      regular_desc: tr.regular_desc,
      table_rows: tr.table_rows || [],
      // 지도 핀 정확도 보장을 위한 한국어 원문 주소/매장명 전달
      ko_location: koTr?.location || tr.location || '',
      ko_name: koTr?.name || tr.name || (data as any).slug,
    } as any;
  } catch {
    return fallback;
  }
}