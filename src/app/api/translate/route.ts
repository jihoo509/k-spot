import { NextRequest, NextResponse } from 'next/server';

// Next.js 라우트 및 DB lang 컬럼에 맞춘 소문자 표준 코드
const TARGET_LANGS = ['ja', 'zh-cn', 'zh-tw', 'en'] as const;
type TargetLang = (typeof TARGET_LANGS)[number];

// Google Translate gtx 엔드포인트용 tl 매핑 (소문자 -> 구글 파라미터 규격)
const GOOGLE_TL_MAP: Record<TargetLang, string> = {
  ja: 'ja',
  'zh-cn': 'zh-CN',
  'zh-tw': 'zh-TW',
  en: 'en',
};

async function translateText(text: string, targetLang: TargetLang): Promise<string> {
  const trimmed = text?.trim();
  if (!trimmed) return '';

  try {
    const googleTl = GOOGLE_TL_MAP[targetLang];
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ko&tl=${encodeURIComponent(
      googleTl
    )}&dt=t&q=${encodeURIComponent(trimmed)}`;

    const res = await fetch(url, { cache: 'no-store' });
    
    // 👇 이 로그 2줄을 추가해 주세요!
    console.log(`[번역 요청] 언어: ${targetLang}, 상태코드: ${res.status}`);
    if (!res.ok) {
      console.log(`[번역 실패 본문]:`, await res.text());
      return trimmed;
    }

    const data = await res.json();
    if (Array.isArray(data?.[0])) {
      return (
        data[0]
          .map((part: unknown[]) => (Array.isArray(part) && typeof part[0] === 'string' ? part[0] : ''))
          .join('')
          .trim() || trimmed
      );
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

      // 키값을 'zh-cn', 'zh-tw' 소문자로 전달하여 DB spot_translations.lang과 정확히 매칭
      translations[lang] = {
        lang,
        name: tName || name,
        category_name: tCategory || category_name,
        region_name: tRegion || region_name,
        title: tTitle || title,
        description: tDesc || description,
        location: tLocation || location,
        subway: tSubway || subway,
        price_guide: tPriceGuide || price_guide,
        early_price: tEarlyPrice || early_price,
        early_desc: tEarlyDesc || early_desc,
        regular_price: tRegularPrice || regular_price,
        regular_desc: tRegularDesc || regular_desc,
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