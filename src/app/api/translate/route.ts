import { NextRequest, NextResponse } from 'next/server';

const TARGET_LANGS = ['ja', 'zh-CN', 'zh-TW', 'en'] as const;
type TargetLang = (typeof TARGET_LANGS)[number];

async function translateText(text: string, targetLang: TargetLang): Promise<string> {
  const trimmed = text?.trim();
  if (!trimmed) return '';

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=${encodeURIComponent(
      targetLang
    )}&dt=t&q=${encodeURIComponent(trimmed)}`;

    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return trimmed;

    const data = await res.json();
    // data[0]은 [[번역문, 원문, ...], ...] 형태
    if (Array.isArray(data?.[0])) {
      return data[0].map((part: unknown[]) => part?.[0] ?? '').join('') || trimmed;
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      name = '',
      category_name = '',
      region_name = '',
      title = '',
      description = '',
      location = '',
      subway = '',
      price_guide = '',
      early_price = '',
      early_desc = '',
      regular_price = '',
      regular_desc = '',
      features = [],
      notices = [],
    } = body;

    const translations: Record<string, any> = {};

    for (const lang of TARGET_LANGS) {
      const [
        tName,
        tCategory,
        tRegion,
        tTitle,
        tDesc,
        tLocation,
        tSubway,
        tPriceGuide,
        tEarlyPrice,
        tEarlyDesc,
        tRegularPrice,
        tRegularDesc,
      ] = await Promise.all([
        translateText(name, lang),
        translateText(category_name, lang),
        translateText(region_name, lang),
        translateText(title, lang),
        translateText(description, lang),
        translateText(location, lang),
        translateText(subway, lang),
        translateText(price_guide, lang),
        translateText(early_price, lang),
        translateText(early_desc, lang),
        translateText(regular_price, lang),
        translateText(regular_desc, lang),
      ]);

      const tFeatures = Array.isArray(features)
        ? await Promise.all(features.map((f: string) => translateText(f, lang)))
        : [];

      const tNotices = Array.isArray(notices)
        ? await Promise.all(notices.map((n: string) => translateText(n, lang)))
        : [];

      translations[lang] = {
        lang,
        name: tName,
        category_name: tCategory,
        region_name: tRegion,
        title: tTitle,
        description: tDesc,
        location: tLocation,
        subway: tSubway,
        price_guide: tPriceGuide,
        early_price: tEarlyPrice,
        early_desc: tEarlyDesc,
        regular_price: tRegularPrice,
        regular_desc: tRegularDesc,
        features: tFeatures,
        notices: tNotices,
      };
    }

    return NextResponse.json({ translations });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || '번역 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}