'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { uploadSpotImage } from '@/lib/storage';

interface StatsSummary {
  spot_slug: string;
  views: number;
  clicks: number;
}

interface PriceTableRow {
  category: string;
  detail: string;
  price: string;
}

interface SpotListItem {
  id: string;
  slug: string;
  category_key: string;
  region_key: string;
  hours?: string;
  phone?: string;
  image_url?: string;
  video_url?: string;
  kakao_id?: string;
  line_id?: string;
  wechat_id?: string;
  instagram_id?: string;
  translation?: {
    name: string;
    description?: string;
    location?: string;
    subway?: string;
    price_guide?: string;
    early_price?: string;
    early_desc?: string;
    regular_price?: string;
    regular_desc?: string;
    table_rows?: PriceTableRow[];
    features?: string[];
    notices?: string[];
  };
}

const getDefaultBannerByIndustry = (type: 'karaoke' | 'club' | 'massage' | 'custom') => {
  if (type === 'karaoke') return '추가금 없는 정찰제 주대! 아래 요금표를 확인해 주세요.';
  if (type === 'club') return '바틀 및 테이블 예약 안내! 아래 상세 구성표를 확인해 주세요.';
  if (type === 'massage') return '관리사 팁·추가금 일체 없음! 아래 코스별 요금표를 확인해 주세요.';
  return '투명한 정찰제 운영! 아래 가격표를 확인해 주세요.';
};

export default function AdminPage() {
  const [stats, setStats] = useState<StatsSummary[]>([]);
  const [statsLoading, setStatsLoading] = useState(false);
  const [loading, setLoading] = useState(false);

  const [showSpotListModal, setShowSpotListModal] = useState(false);
  const [spotList, setSpotList] = useState<SpotListItem[]>([]);
  const [spotListLoading, setSpotListLoading] = useState(false);

  const [editingSpotId, setEditingSpotId] = useState<string | null>(null);

  const [slug, setSlug] = useState('');
  const [nameKo, setNameKo] = useState('');
  const [industryType, setIndustryType] = useState<'karaoke' | 'club' | 'massage' | 'custom'>('karaoke');
  const [categoryInput, setCategoryInput] = useState('가라오케 · KTV');
  const [regionInput, setRegionInput] = useState('강남 / 역삼');
  const [hours, setHours] = useState('365일 24시간 연중무휴');
  const [location, setLocation] = useState('');
  const [subway, setSubway] = useState('선릉역 1번 출구 도보 5분');
  const [priceBannerText, setPriceBannerText] = useState(getDefaultBannerByIndustry('karaoke'));

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');

  const [phone, setPhone] = useState('010-7683-5819');
  const [kakaoId, setKakaoId] = useState('');
  const [lineId, setLineId] = useState('');
  const [wechatId, setWechatId] = useState('');
  const [instagramId, setInstagramId] = useState('');

  const [earlyPrice, setEarlyPrice] = useState('270,000원');
  const [earlyDesc, setEarlyDesc] = useState('주대 10만 + TC 12만 + 룸비 5만');
  const [regularPrice, setRegularPrice] = useState('300,000원');
  const [regularDesc, setRegularDesc] = useState('주대 13만 + TC 12만 + 룸비 5만');

  const [tableRows, setTableRows] = useState<PriceTableRow[]>([
    { category: 'VIP 테이블 (메인 홀)', detail: '하드 2바틀 + 음료/과일', price: '800,000원~' },
    { category: 'VVIP 룸', detail: '샴페인 3바틀 + 하드 2바틀', price: '2,500,000원~' },
  ]);

  const [featuresText, setFeaturesText] = useState('사전 예약 우대 시스템\n쾌적한 프라이빗 단독 공간');
  const [noticeText, setNoticeText] = useState('신분증(주민등록증/여권) 필수 지참\n만 20세 이상 입장 가능');

  const handleIndustryChange = (type: 'karaoke' | 'club' | 'massage' | 'custom') => {
    setIndustryType(type);
    setPriceBannerText(getDefaultBannerByIndustry(type));

    if (type === 'karaoke') {
      setCategoryInput('가라오케 · KTV');
    } else if (type === 'club') {
      setCategoryInput('클럽 · 라운지');
      setTableRows([
        { category: '스탠딩 / 바', detail: '원프리드링크 포함', price: '30,000원' },
        { category: '1층 메인 홀 테이블', detail: '하드 2B 세트 + 핑거푸드', price: '700,000원~' },
        { category: '2층 VIP 부스', detail: '샴페인 2B + 보드카 1B', price: '1,500,000원~' },
        { category: '프라이빗 VIP 룸', detail: '돔페리뇽 세트 풀구성', price: '3,000,000원~' },
      ]);
    } else if (type === 'massage') {
      setCategoryInput('마사지 · 스파');
      setTableRows([
        { category: '건식 딥티슈 케어', detail: '60분 (전신 집중)', price: '100,000원' },
        { category: '시그니처 아로마 테라피', detail: '90분 (아로마 + 풋스파)', price: '140,000원' },
        { category: 'VIP 프리미엄 스웨디시', detail: '120분 (림프 순환 케어)', price: '190,000원' },
      ]);
    } else {
      setCategoryInput('기타 업종');
      setTableRows([{ category: '기본 코스', detail: '상세 구성 입력', price: '문의' }]);
    }
  };

  const addTableRow = () => {
    setTableRows([...tableRows, { category: '', detail: '', price: '' }]);
  };

  const removeTableRow = (index: number) => {
    setTableRows(tableRows.filter((_, i) => i !== index));
  };

  const updateTableRow = (index: number, field: keyof PriceTableRow, value: string) => {
    const updated = [...tableRows];
    updated[index][field] = value;
    setTableRows(updated);
  };

  const fetchStats = useCallback(async () => {
    if (!supabase) return;
    setStatsLoading(true);
    try {
      const { data, error } = await supabase.from('site_events').select('spot_slug, event_type');
      if (error) throw error;
      const summaryMap: Record<string, { views: number; clicks: number }> = {};
      data?.forEach((row) => {
        if (!summaryMap[row.spot_slug]) summaryMap[row.spot_slug] = { views: 0, clicks: 0 };
        if (row.event_type === 'view') summaryMap[row.spot_slug].views += 1;
        if (row.event_type === 'contact_click') summaryMap[row.spot_slug].clicks += 1;
      });
      setStats(Object.keys(summaryMap).map((k) => ({ spot_slug: k, ...summaryMap[k] })));
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const fetchSpotList = async () => {
    if (!supabase) return;
    setSpotListLoading(true);
    try {
      const { data: spots, error: spotsErr } = await supabase
        .from('spots')
        .select('*')
        .order('created_at', { ascending: false });

      if (spotsErr) throw spotsErr;

      const { data: trans, error: transErr } = await supabase
        .from('spot_translations')
        .select('*')
        .eq('lang', 'ko');

      if (transErr) throw transErr;

      const transMap: Record<string, any> = {};
      trans?.forEach((t) => {
        transMap[t.spot_id] = t;
      });

      const merged: SpotListItem[] = (spots || []).map((s) => ({
        ...s,
        translation: transMap[s.id] || { name: s.slug },
      }));

      setSpotList(merged);
    } catch (err: any) {
      alert(`매장 목록 조회 실패: ${err.message || '오류 발생'}`);
    } finally {
      setSpotListLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleEditClick = (item: SpotListItem) => {
    setEditingSpotId(item.id);
    setSlug(item.slug || '');
    setNameKo(item.translation?.name || '');

    const catKey = (item.category_key || '').toLowerCase();
    const regKey = (item.region_key || '').toLowerCase();

    if (
      catKey === 'karaoke' ||
      catKey === 'ktv' ||
      catKey.includes('가라오케') ||
      catKey.includes('ktv')
    ) {
      setIndustryType('karaoke');
      setCategoryInput('가라오케 · KTV');
      setPriceBannerText(item.translation?.price_guide || getDefaultBannerByIndustry('karaoke'));
      setEarlyPrice(item.translation?.early_price || '270,000원');
      setEarlyDesc(item.translation?.early_desc || '주대 10만 + TC 12만 + 룸비 5만');
      setRegularPrice(item.translation?.regular_price || '300,000원');
      setRegularDesc(item.translation?.regular_desc || '주대 13만 + TC 12만 + 룸비 5만');
    } else if (catKey === 'club' || catKey.includes('클럽') || catKey.includes('라운지')) {
      setIndustryType('club');
      setCategoryInput('클럽 · 라운지');
      setPriceBannerText(item.translation?.price_guide || getDefaultBannerByIndustry('club'));
      if (item.translation?.table_rows && item.translation.table_rows.length > 0) {
        setTableRows(item.translation.table_rows);
      } else {
        setTableRows([
          { category: '스탠딩 / 바', detail: '원프리드링크 포함', price: '30,000원' },
          { category: '1층 메인 홀 테이블', detail: '하드 2B 세트 + 핑거푸드', price: '700,000원~' },
          { category: '2층 VIP 부스', detail: '샴페인 2B + 보드카 1B', price: '1,500,000원~' },
          { category: '프라이빗 VIP 룸', detail: '돔페리뇽 세트 풀구성', price: '3,000,000원~' },
        ]);
      }
    } else if (catKey === 'massage' || catKey.includes('마사지') || catKey.includes('스파')) {
      setIndustryType('massage');
      setCategoryInput('마사지 · 스파');
      setPriceBannerText(item.translation?.price_guide || getDefaultBannerByIndustry('massage'));
      if (item.translation?.table_rows && item.translation.table_rows.length > 0) {
        setTableRows(item.translation.table_rows);
      } else {
        setTableRows([
          { category: '건식 딥티슈 케어', detail: '60분 (전신 집중)', price: '100,000원' },
          { category: '시그니처 아로마 테라피', detail: '90분 (아로마 + 풋스파)', price: '140,000원' },
          { category: 'VIP 프리미엄 스웨디시', detail: '120분 (림프 순환 케어)', price: '190,000원' },
        ]);
      }
    } else {
      setIndustryType('custom');
      setCategoryInput(item.category_key || '기타 업종');
      setPriceBannerText(item.translation?.price_guide || getDefaultBannerByIndustry('custom'));
      if (item.translation?.table_rows && item.translation.table_rows.length > 0) {
        setTableRows(item.translation.table_rows);
      }
    }

    if (regKey === 'gangnam' || regKey.includes('강남') || regKey.includes('역삼')) {
      setRegionInput('강남 / 역삼');
    } else if (regKey === 'busan-seomyeon' || regKey.includes('부산') || regKey.includes('서면')) {
      setRegionInput('부산 / 서면');
    } else if (regKey === 'hongdae' || regKey.includes('홍대')) {
      setRegionInput('홍대');
    } else {
      setRegionInput(item.region_key || '기타');
    }

    setHours(item.hours || '365일 24시간 연중무휴');
    setLocation(item.translation?.location || '');
    setSubway(item.translation?.subway || '');
    setImageUrl(item.image_url || '');
    setVideoUrl(item.video_url || '');
    setImageFile(null);
    setPhone(item.phone || '010-7683-5819');
    setKakaoId(item.kakao_id || '');
    setLineId(item.line_id || '');
    setWechatId(item.wechat_id || '');
    setInstagramId(item.instagram_id || '');

    if (item.translation?.features) {
      setFeaturesText(item.translation.features.join('\n'));
    }
    if (item.translation?.notices) {
      setNoticeText(item.translation.notices.join('\n'));
    }

    setShowSpotListModal(false);
    window.scrollTo({ top: 350, behavior: 'smooth' });
  };

  const handleDeleteClick = async (spotId: string, spotName: string) => {
    if (!supabase) return;
    const confirmDelete = window.confirm(
      `[${spotName}] 매장을 완전히 삭제하시겠습니까?\n관련 번역 및 통계 데이터가 모두 삭제됩니다.`
    );
    if (!confirmDelete) return;

    try {
      await supabase.from('spot_translations').delete().eq('spot_id', spotId);
      const { error: spotErr } = await supabase.from('spots').delete().eq('id', spotId);
      if (spotErr) throw spotErr;

      alert(`[${spotName}] 매장이 삭제되었습니다.`);
      fetchSpotList();
      fetchStats();
      if (editingSpotId === spotId) resetForm();
    } catch (err: any) {
      alert(`삭제 실패: ${err.message || '오류 발생'}`);
    }
  };

  const resetForm = () => {
    setEditingSpotId(null);
    setSlug('');
    setNameKo('');
    setPriceBannerText(getDefaultBannerByIndustry(industryType));
    setImageFile(null);
    setImageUrl('');
    setVideoUrl('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (!slug || !nameKo) {
      alert('영문 슬러그와 매장명을 입력해주세요.');
      return;
    }

    setLoading(true);
    try {
      let finalImageUrl = imageUrl;
      if (imageFile) {
        finalImageUrl = await uploadSpotImage(imageFile);
      }

      const parsedFeatures = featuresText.split('\n').map((s) => s.trim()).filter(Boolean);
      const parsedNotices = noticeText.split('\n').map((s) => s.trim()).filter(Boolean);

      const getCategoryKey = (cat: string) => {
        if (industryType === 'karaoke') return 'ktv';
        if (industryType === 'club') return 'club';
        if (industryType === 'massage') return 'massage';
        if (cat.includes('가라오케') || cat.includes('KTV')) return 'ktv';
        if (cat.includes('클럽') || cat.includes('라운지')) return 'club';
        if (cat.includes('마사지') || cat.includes('스파')) return 'massage';
        return 'etc';
      };

      const getRegionKey = (reg: string) => {
        if (reg.includes('강남') || reg.includes('역삼')) return 'gangnam';
        if (reg.includes('부산') || reg.includes('서면')) return 'busan-seomyeon';
        if (reg.includes('홍대')) return 'hongdae';
        return 'other';
      };

      const finalCategoryKey = getCategoryKey(categoryInput);
      const finalRegionKey = getRegionKey(regionInput);

      const baseKoData = {
        name: nameKo,
        category_name: categoryInput,
        region_name: regionInput,
        title: `${nameKo} - K-SPOT 예약 안내`,
        description: `${nameKo} ${categoryInput} 상세 안내 및 가격 정보입니다.`,
        location,
        subway,
        payment_method: '현금 / 카드 / 계좌이체',
        price_guide: priceBannerText.trim() || getDefaultBannerByIndustry(industryType),
        early_price: industryType === 'karaoke' ? earlyPrice : null,
        early_desc: industryType === 'karaoke' ? earlyDesc : null,
        regular_price: industryType === 'karaoke' ? regularPrice : null,
        regular_desc: industryType === 'karaoke' ? regularDesc : null,
        table_rows: industryType === 'karaoke' ? [] : tableRows,
        features: parsedFeatures,
        notices: parsedNotices,
      };

      let autoTranslations: Record<string, any> = {};
      try {
        const res = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(baseKoData),
        });

        if (res.ok) {
          const transJson = await res.json();
          autoTranslations = transJson?.translations || {};
        } else {
          const errText = await res.text();
          console.error('번역 API 오류 응답:', errText);
          alert('번역 서버 오류가 발생했습니다. 개발자 콘솔을 확인해주세요.');
        }
      } catch (trErr) {
        console.error('번역 API 네트워크 오류:', trErr);
        alert('번역 API와 통신할 수 없습니다.');
      }

      const spotPayload = {
        slug,
        category_key: finalCategoryKey,
        region_key: finalRegionKey,
        image_url: finalImageUrl || null,
        video_url: videoUrl.trim() || null,
        hours,
        phone,
        kakao_id: kakaoId || null,
        line_id: lineId || null,
        wechat_id: wechatId || null,
        instagram_id: instagramId || null,
      };

      let targetSpotId = editingSpotId;

      if (editingSpotId) {
        const { error: updateSpotErr } = await supabase
          .from('spots')
          .update(spotPayload)
          .eq('id', editingSpotId);

        if (updateSpotErr) throw updateSpotErr;
      } else {
        const { data: newSpot, error: insertSpotErr } = await supabase
          .from('spots')
          .insert(spotPayload)
          .select()
          .single();

        if (insertSpotErr) throw insertSpotErr;
        targetSpotId = newSpot.id;
      }

      const baseKoRow = {
        spot_id: targetSpotId,
        lang: 'ko',
        ...baseKoData,
        table_rows: industryType === 'karaoke' ? [] : tableRows,
      };

      const extraRows = Object.keys(autoTranslations).map((langKey) => {
        const item = autoTranslations[langKey];
        const cleanLang = (item.lang || langKey).toLowerCase();
        return {
          spot_id: targetSpotId,
          lang: cleanLang,
          ...item,
          table_rows: item.table_rows || (industryType === 'karaoke' ? [] : tableRows),
          notice: item.notices?.[0] || item.notice || null,
        };
      });

      const allRows = [baseKoRow, ...extraRows];

      await supabase.from('spot_translations').delete().eq('spot_id', targetSpotId);
      const { error: trInsertErr } = await supabase.from('spot_translations').insert(allRows);

      if (trInsertErr) throw trInsertErr;

      alert(`[${nameKo}] 매장 정보와 번역이 정상 저장되었습니다!`);
      resetForm();
      fetchStats();
    } catch (err: any) {
      alert(`작업 실패: ${err.message || '오류 발생'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ backgroundColor: '#0f172a', color: '#f8fafc', minHeight: '100vh', padding: '32px 20px', fontFamily: 'sans-serif' }}>
      <div style={{ maxWidth: '860px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#38bdf8', margin: 0 }}>
            K-SPOT 통합 관리자 콘솔
          </h1>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={() => {
                setShowSpotListModal(true);
                fetchSpotList();
              }}
              style={{
                background: '#3b82f6',
                color: '#fff',
                border: 'none',
                padding: '9px 16px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 'bold',
                cursor: 'pointer',
              }}
            >
              🏢 등록된 매장 목록 / 수정 · 삭제
            </button>
            <a
              href="/ko"
              style={{
                background: '#1e293b',
                color: '#94a3b8',
                padding: '9px 14px',
                borderRadius: '8px',
                textDecoration: 'none',
                fontSize: '13px',
                border: '1px solid #334155',
              }}
            >
              메인 사이트 이동 →
            </a>
          </div>
        </div>

        <section style={{ background: '#1e293b', borderRadius: '14px', padding: '20px', marginBottom: '32px', border: '1px solid #334155' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h2 style={{ fontSize: '17px', fontWeight: 'bold', margin: 0 }}>📊 실시간 매장별 반응 현황</h2>
            <button
              type="button"
              onClick={fetchStats}
              style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '6px', fontSize: '12px', cursor: 'pointer' }}
            >
              {statsLoading ? '조회 중...' : '새로고침'}
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
            {stats.map((s) => (
              <div key={s.spot_slug} style={{ background: '#0f172a', padding: '14px', borderRadius: '10px', border: '1px solid #334155' }}>
                <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#38bdf8', marginBottom: '6px' }}>{s.spot_slug}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#cbd5e1' }}>
                  <span>상세 조회: <strong>{s.views}회</strong></span>
                  <span>문의 클릭: <strong style={{ color: '#10b981' }}>{s.clicks}회</strong></span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={{ background: '#1e293b', borderRadius: '14px', padding: '24px', border: '1px solid #334155' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: 0 }}>
              {editingSpotId ? `✏️ [${nameKo}] 매장 정보 수정 중` : '➕ 신규 매장 종합 등록'}
            </h2>
            {editingSpotId && (
              <button
                type="button"
                onClick={resetForm}
                style={{ background: '#475569', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', cursor: 'pointer' }}
              >
                신규 등록으로 돌아가기
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#38bdf8', marginBottom: '8px' }}>
                1. 업종 분류 선택 (선택 시 요금 입력창 자동 변경)
              </label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {[
                  { key: 'karaoke', label: '🎤 가라오케 / 룸 / KTV' },
                  { key: 'club', label: '🎧 클럽 / 라운지' },
                  { key: 'massage', label: '💆 마사지 / 스파' },
                  { key: 'custom', label: '✏️ 기타 직접 입력' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => handleIndustryChange(tab.key as any)}
                    style={{
                      padding: '10px 16px',
                      borderRadius: '8px',
                      border: '1px solid #334155',
                      background: industryType === tab.key ? '#0284c7' : '#0f172a',
                      color: '#fff',
                      fontSize: '13px',
                      fontWeight: industryType === tab.key ? 'bold' : 'normal',
                      cursor: 'pointer',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>영문 고유 슬러그 (URL용, 공백금지) *</label>
                <input
                  type="text"
                  required
                  placeholder="예: gangnam-saraitne"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.trim().toLowerCase())}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>매장명 (한국어) *</label>
                <input
                  type="text"
                  required
                  placeholder="예: 살아있네 가라오케"
                  value={nameKo}
                  onChange={(e) => setNameKo(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>노출 업종명</label>
                <input
                  type="text"
                  value={categoryInput}
                  onChange={(e) => setCategoryInput(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>지역 구분</label>
                <input
                  type="text"
                  value={regionInput}
                  onChange={(e) => setRegionInput(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>주소 (구글 지도 연동용)</label>
                <input
                  type="text"
                  placeholder="서울특별시 강남구 테헤란로..."
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>가까운 지하철역/출구</label>
                <input
                  type="text"
                  placeholder="선릉역 1번 출구 도보 5분"
                  value={subway}
                  onChange={(e) => setSubway(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
            </div>

            <div style={{ background: '#0f172a', padding: '14px', borderRadius: '10px', border: '1px solid #334155' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#38bdf8', marginBottom: '6px' }}>
                📸 매장 대표 이미지 (파일 첨부 권장)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files?.[0] && setImageFile(e.target.files[0])}
                style={{ marginBottom: '8px', color: '#cbd5e1', fontSize: '13px' }}
              />
              <input
                type="text"
                placeholder="또는 기존 등록된 https:// 이미지 URL"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff', marginBottom: '12px' }}
              />

              <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#f59e0b', marginBottom: '6px' }}>
                🎬 매장 홍보 영상 (YouTube / Shorts 링크 - 선택)
              </label>
              <input
                type="text"
                placeholder="예: https://www.youtube.com/shorts/영상ID (비워두면 영상 미노출)"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff' }}
              />
            </div>

            <div style={{ background: '#0f172a', padding: '14px', borderRadius: '10px', border: '1px solid #334155' }}>
              <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#10b981', marginBottom: '10px' }}>
                💬 고객 상담 채널 아이디 설정
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                  type="text"
                  placeholder="전화번호"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{ padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff' }}
                />
                <input
                  type="text"
                  placeholder="카카오톡 ID / 오픈채팅"
                  value={kakaoId}
                  onChange={(e) => setKakaoId(e.target.value)}
                  style={{ padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff' }}
                />
                <input
                  type="text"
                  placeholder="위챗 (WeChat) ID"
                  value={wechatId}
                  onChange={(e) => setWechatId(e.target.value)}
                  style={{ padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff' }}
                />
                <input
                  type="text"
                  placeholder="라인 (LINE) ID"
                  value={lineId}
                  onChange={(e) => setLineId(e.target.value)}
                  style={{ padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
            </div>

            <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #38bdf8' }}>
              <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#38bdf8', marginBottom: '12px' }}>
                💰 {categoryInput} 맞춤 요금 및 구성표 입력
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
                  💡 상단 가격 안내 / 강조 멘트 (한 줄, 다국어 자동 번역)
                </label>
                <input
                  type="text"
                  value={priceBannerText}
                  onChange={(e) => setPriceBannerText(e.target.value)}
                  placeholder="예: 추가금 제로! 아래 요금표를 확인해 주세요."
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '6px',
                    background: '#1e293b',
                    border: '1px solid #334155',
                    color: '#f8fafc',
                    fontSize: '13px',
                  }}
                />
              </div>

              {industryType === 'karaoke' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>초저녁 타임 (금액 / 구성)</label>
                    <input
                      type="text"
                      placeholder="금액 (예: 270,000원)"
                      value={earlyPrice}
                      onChange={(e) => setEarlyPrice(e.target.value)}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff', marginBottom: '6px' }}
                    />
                    <input
                      type="text"
                      placeholder="내용 (예: 주대 10만 + TC 12만 + 룸비 5만)"
                      value={earlyDesc}
                      onChange={(e) => setEarlyDesc(e.target.value)}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', fontSize: '12px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>정규 풀타임 (금액 / 구성)</label>
                    <input
                      type="text"
                      placeholder="금액 (예: 300,000원)"
                      value={regularPrice}
                      onChange={(e) => setRegularPrice(e.target.value)}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff', marginBottom: '6px' }}
                    />
                    <input
                      type="text"
                      placeholder="내용 (예: 주대 13만 + TC 12만 + 룸비 5만)"
                      value={regularDesc}
                      onChange={(e) => setRegularDesc(e.target.value)}
                      style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', fontSize: '12px' }}
                    />
                  </div>
                </div>
              )}

              {industryType !== 'karaoke' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                      {industryType === 'club' && '위치(테이블/룸/부스)와 세트 주종별로 요금을 입력하세요.'}
                      {industryType === 'massage' && '마사지 종류와 소요 시간별 금액을 입력하세요.'}
                    </span>
                    <button
                      type="button"
                      onClick={addTableRow}
                      style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', cursor: 'pointer' }}
                    >
                      + 행 추가
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {tableRows.map((row, idx) => (
                      <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr 1.2fr 40px', gap: '8px', alignItems: 'center' }}>
                        <input
                          type="text"
                          placeholder={industryType === 'club' ? '위치 / 좌석 (예: 2층 VIP 부스)' : '코스명 (예: 아로마 테라피)'}
                          value={row.category}
                          onChange={(e) => updateTableRow(idx, 'category', e.target.value)}
                          style={{ padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff', fontSize: '13px' }}
                        />
                        <input
                          type="text"
                          placeholder={industryType === 'club' ? '주종 구성 (예: 샴페인 2B + 보드카 1B)' : '시간 / 상세 (예: 90분 코스)'}
                          value={row.detail}
                          onChange={(e) => updateTableRow(idx, 'detail', e.target.value)}
                          style={{ padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff', fontSize: '13px' }}
                        />
                        <input
                          type="text"
                          placeholder="금액 (예: 1,500,000원)"
                          value={row.price}
                          onChange={(e) => updateTableRow(idx, 'price', e.target.value)}
                          style={{ padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#10b981', fontWeight: 'bold', fontSize: '13px' }}
                        />
                        <button
                          type="button"
                          onClick={() => removeTableRow(idx)}
                          style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', height: '35px', cursor: 'pointer' }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>매장 특징 / 어필 포인트 (줄바꿈 구분)</label>
                <textarea
                  rows={3}
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>방문 전 주의사항 / 드레스코드 (줄바꿈 구분)</label>
                <textarea
                  rows={3}
                  value={noticeText}
                  onChange={(e) => setNoticeText(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                marginTop: '12px',
                padding: '16px',
                borderRadius: '8px',
                background: loading ? '#475569' : editingSpotId ? '#10b981' : '#2563eb',
                border: 'none',
                color: '#fff',
                fontSize: '16px',
                fontWeight: 'bold',
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading
                ? '저장 및 5개 언어 자동 번역 생성 중...'
                : editingSpotId
                ? `[${nameKo}] 매장 정보 업데이트 (수정 완료)`
                : '매장 전체 정보 등록하기'}
            </button>
          </form>
        </section>

        {showSpotListModal && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.75)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 9999,
              padding: '20px',
            }}
          >
            <div
              style={{
                background: '#1e293b',
                width: '100%',
                maxWidth: '700px',
                maxHeight: '80vh',
                borderRadius: '16px',
                border: '1px solid #334155',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 24px', borderBottom: '1px solid #334155' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 'bold', margin: 0, color: '#38bdf8' }}>
                  🏢 등록된 매장 목록 ({spotList.length}개)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowSpotListModal(false)}
                  style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {spotListLoading ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>매장 목록을 불러오는 중...</div>
                ) : spotList.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>등록된 매장이 없습니다.</div>
                ) : (
                  spotList.map((spot) => (
                    <div
                      key={spot.id}
                      style={{
                        background: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '10px',
                        padding: '16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#fff', marginBottom: '4px' }}>
                          {spot.translation?.name || spot.slug}
                        </div>
                        <div style={{ fontSize: '12px', color: '#94a3b8', display: 'flex', gap: '10px' }}>
                          <span>슬러그: <code style={{ color: '#38bdf8' }}>{spot.slug}</code></span>
                          <span>업종: {spot.category_key}</span>
                          <span>지역: {spot.region_key}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => handleEditClick(spot)}
                          style={{
                            background: '#0284c7',
                            color: '#fff',
                            border: 'none',
                            padding: '8px 14px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                          }}
                        >
                          수정
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(spot.id, spot.translation?.name || spot.slug)}
                          style={{
                            background: '#dc2626',
                            color: '#fff',
                            border: 'none',
                            padding: '8px 14px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            cursor: 'pointer',
                          }}
                        >
                          삭제
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}