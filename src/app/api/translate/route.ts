import { NextRequest, NextResponse } from 'next/server';

const TARGET_LANGS = ['ja', 'zh-cn', 'zh-tw', 'en'] as const;

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY가 환경변수에 설정되지 않았습니다.' },
        { status: 500 }
      );
    }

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
      table_rows = [],
      features = [],
      notices = [],
    } = body;

    const systemInstruction = `You are a professional multilingual translator for a Korean nightlife, entertainment, and spa tourist guide platform.
Translate the provided Korean venue details into:
- Japanese (ja)
- Simplified Chinese (zh-cn)
- Traditional Chinese (zh-tw)
- English (en)

Rules:
1. Translate accurately while keeping brand names and nuance natural for global tourists.
2. For prices, maintain the currency/numbers intuitively.
3. In "table_rows", translate "category" and "detail" fields. Keep "price" as is or natural.
4. In "table_headers", provide translated labels for ["category", "detail", "price", "headingSuffix"].
5. Respond ONLY with a valid JSON object matching the requested schema. Do NOT include markdown code blocks, backticks, or any conversational text.`;

    const userContent = JSON.stringify({
      name,
      category_name,
      region_name,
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
      features,
      notices,
    });

    const promptText = `${systemInstruction}

Target output JSON format:
{
  "ja": {
    "name": "...",
    "category_name": "...",
    "region_name": "...",
    "title": "...",
    "description": "...",
    "location": "...",
    "subway": "...",
    "price_guide": "...",
    "early_price": "...",
    "early_desc": "...",
    "regular_price": "...",
    "regular_desc": "...",
    "table_headers": { "category": "...", "detail": "...", "price": "...", "headingSuffix": "料金および構成表" },
    "table_rows": [{ "category": "...", "detail": "...", "price": "..." }],
    "features": ["...", "..."],
    "notices": ["...", "..."]
  },
  "zh-cn": { ... },
  "zh-tw": { ... },
  "en": { ... }
}

Original Korean Data to translate:
${userContent}`;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

    const geminiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return NextResponse.json(
        { error: `Gemini API 오류 (${geminiRes.status}): ${errText}` },
        { status: 500 }
      );
    }

    const geminiData = await geminiRes.json();
    const rawReply = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawReply) {
      throw new Error('Gemini로부터 유효한 텍스트 응답을 받지 못했습니다.');
    }

    const cleanedJson = rawReply
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanedJson);
    const translations: Record<string, any> = {};

    for (const lang of TARGET_LANGS) {
      const t = parsed[lang] || {};
      translations[lang] = {
        lang,
        name: t.name || name,
        category_name: t.category_name || category_name,
        region_name: t.region_name || region_name,
        title: t.title || title,
        description: t.description || description,
        location: t.location || location,
        subway: t.subway || subway,
        price_guide: t.price_guide || price_guide,
        early_price: t.early_price || early_price,
        early_desc: t.early_desc || early_desc,
        regular_price: t.regular_price || regular_price,
        regular_desc: t.regular_desc || regular_desc,
        table_rows: Array.isArray(t.table_rows) && t.table_rows.length > 0 ? t.table_rows : table_rows,
        features: Array.isArray(t.features) ? t.features : features,
        notices: Array.isArray(t.notices) ? t.notices : notices,
        notice: Array.isArray(t.notices) && t.notices[0] ? t.notices[0] : (body.notice || ''),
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