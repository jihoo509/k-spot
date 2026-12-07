import type { MetadataRoute } from 'next';
import { supabase } from '@/lib/supabase';
import { SPOTS_DATA } from '@/data/spots';

const BASE_URL = 'https://knights-korea.com';
const LOCALES = ['ko', 'ja', 'zh-tw', 'zh-cn', 'en'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  // 1. 언어별 홈 페이지
  for (const lang of LOCALES) {
    entries.push({
      url: `${BASE_URL}/${lang}`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: lang === 'ko' ? 1.0 : 0.9,
    });
  }

  // 2. 스팟 슬러그 수집 (Supabase 우선, 없으면 로컬 SPOTS_DATA fallback)
  let slugs: string[] = Object.keys(SPOTS_DATA || {});

  if (supabase) {
    try {
      const { data, error } = await supabase.from('spots').select('slug');
      if (!error && data && data.length > 0) {
        slugs = Array.from(new Set(data.map((row: any) => row.slug).filter(Boolean)));
      }
    } catch {
      // fallback 유지
    }
  }

  // 3. 언어별 스팟 상세 페이지
  for (const slug of slugs) {
    for (const lang of LOCALES) {
      entries.push({
        url: `${BASE_URL}/${lang}/spots/${slug}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }
  }

  return entries;
}