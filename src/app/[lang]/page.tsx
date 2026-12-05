import { Suspense } from 'react';
import SpotListFilter from '@/components/SpotListFilter';
import { getSpotsByLang } from '@/lib/spots-service';

const MAIN_TEXT: Record<string, Record<string, string>> = {
  ko: {
    title: '한국 KTV & 나이트라이프 가이드',
    desc: '외국인 여행객을 위한 안심 정찰제 가라오케·클럽 추천 목록입니다.',
    all: '전체 보기',
    all_regions: '전체 지역',
    detail: '상세 정보 보기',
    contact_btn: '실시간 예약 · 가격 문의',
    contact_link: 'tel:010-0000-0000',
  },
  ja: {
    title: '韓国 KTV & ナイトライフ完全ガイド',
    desc: '初めての韓国旅行でも安心の明朗会計・おすすめ店一覧です。',
    all: 'すべて',
    all_regions: '全エリア',
    detail: '店舗詳細を見る',
    contact_btn: 'LINEで総合相談・予約する',
    contact_link: 'https://line.me/R/',
  },
  'zh-tw': {
    title: '韓國 KTV & 夜生活推薦指南',
    desc: '專為港澳台旅客整理的透明定額會所、KTV與熱門夜店清單。',
    all: '全部類別',
    all_regions: '全部地區',
    detail: '查看詳細資訊',
    contact_btn: 'LINE / 微信 諮詢預約',
    contact_link: '#',
  },
  'zh-cn': {
    title: '韩国 KTV & 商务夜生活精选指南',
    desc: '专为自由行及商务游客打造的明码标价会所与热评俱乐部清单。',
    all: '全部类型',
    all_regions: '全部区域',
    detail: '查看详细信息',
    contact_btn: '添加微信 在线咨询',
    contact_link: '#',
  },
  en: {
    title: 'Korea KTV & Nightlife Guide',
    desc: 'Foreigner-friendly venues with transparent fixed pricing.',
    all: 'All',
    all_regions: 'All Areas',
    detail: 'View Details',
    contact_btn: 'WhatsApp Instant Booking',
    contact_link: 'https://wa.me/',
  },
};

export function generateStaticParams() {
  return [
    { lang: 'ko' },
    { lang: 'ja' },
    { lang: 'zh-tw' },
    { lang: 'zh-cn' },
    { lang: 'en' },
  ];
}

async function LangPageContent({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const t = MAIN_TEXT[lang] || MAIN_TEXT['ko'];
  const spots = await getSpotsByLang(lang);

  return (
    <div
      style={{
        backgroundColor: '#0f172a',
        color: '#f8fafc',
        minHeight: '100vh',
        paddingBottom: '90px',
        fontFamily: 'sans-serif',
      }}
    >
      {/* 상단 네비게이션 */}
      <header
        style={{
          maxWidth: '860px',
          margin: '0 auto',
          padding: '16px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #1e293b',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ fontWeight: 'bold', fontSize: '18px', color: '#38bdf8' }}>KOREA GUIDE</div>
        <div style={{ display: 'flex', gap: '8px', fontSize: '12px', flexWrap: 'wrap' }}>
          <a href="/ko" style={{ color: lang === 'ko' ? '#38bdf8' : '#94a3b8', textDecoration: 'none', fontWeight: lang === 'ko' ? 'bold' : 'normal' }}>KR</a>
          <span style={{ color: '#334155' }}>|</span>
          <a href="/ja" style={{ color: lang === 'ja' ? '#38bdf8' : '#94a3b8', textDecoration: 'none', fontWeight: lang === 'ja' ? 'bold' : 'normal' }}>JP</a>
          <span style={{ color: '#334155' }}>|</span>
          <a href="/zh-tw" style={{ color: lang === 'zh-tw' ? '#38bdf8' : '#94a3b8', textDecoration: 'none', fontWeight: lang === 'zh-tw' ? 'bold' : 'normal' }}>繁體</a>
          <span style={{ color: '#334155' }}>|</span>
          <a href="/zh-cn" style={{ color: lang === 'zh-cn' ? '#38bdf8' : '#94a3b8', textDecoration: 'none', fontWeight: lang === 'zh-cn' ? 'bold' : 'normal' }}>简体</a>
          <span style={{ color: '#334155' }}>|</span>
          <a href="/en" style={{ color: lang === 'en' ? '#38bdf8' : '#94a3b8', textDecoration: 'none', fontWeight: lang === 'en' ? 'bold' : 'normal' }}>EN</a>
        </div>
      </header>

      {/* 메인 영역 */}
      <main style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 20px' }}>
        <h1 style={{ fontSize: '26px', fontWeight: '800', marginBottom: '8px', color: '#ffffff' }}>
          {t.title}
        </h1>
        <p style={{ fontSize: '14px', color: '#94a3b8', marginBottom: '28px', lineHeight: '1.6' }}>
          {t.desc}
        </p>

        {/* 2단 필터 + 반응형 카드 그리드 */}
        <SpotListFilter
          lang={lang}
          spots={spots}
          allLabel={t.all}
          allRegionsLabel={t.all_regions}
          detailLabel={t.detail}
        />
      </main>

      {/* 하단 고정 문의 바 */}
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'rgba(15, 23, 42, 0.95)',
          borderTop: '1px solid #334155',
          padding: '12px 20px',
          backdropFilter: 'blur(8px)',
          zIndex: 100,
        }}
      >
        <div style={{ maxWidth: '860px', margin: '0 auto' }}>
          <a
            href={t.contact_link}
            style={{
              display: 'block',
              width: '100%',
              padding: '14px 0',
              textAlign: 'center',
              background: '#2563eb',
              color: '#ffffff',
              borderRadius: '10px',
              fontWeight: 'bold',
              textDecoration: 'none',
              fontSize: '16px',
            }}
          >
            {t.contact_btn}
          </a>
        </div>
      </div>
    </div>
  );
}

export default function Page({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div
          style={{
            backgroundColor: '#0f172a',
            color: '#94a3b8',
            minHeight: '100vh',
            padding: '40px 20px',
            fontFamily: 'sans-serif',
          }}
        >
          Loading...
        </div>
      }
    >
      <LangPageContent params={params} />
    </Suspense>
  );
}