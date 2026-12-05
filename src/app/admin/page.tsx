'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { uploadSpotImage } from '@/lib/storage';

interface StatsSummary {
  spot_slug: string;
  views: number;
  clicks: number;
}

// 요금표 동적 행 인터페이스
interface PriceTableRow {
  category: string; // 클럽: 위치/구분, 마사지: 코스명
  detail: string;   // 클럽: 주종/세트구성, 마사지: 소요시간
  price: string;    // 금액
}

export default function AdminPage() {
  const [stats, setStats] = useState<StatsSummary[]>([]);
  const [statsLoading, setStatsLoading] = useState(false);
  const [loading, setLoading] = useState(false);

  // 기본 정보
  const [slug, setSlug] = useState('');
  const [nameKo, setNameKo] = useState('');
  const [industryType, setIndustryType] = useState<'karaoke' | 'club' | 'massage' | 'custom'>('karaoke');
  const [categoryInput, setCategoryInput] = useState('가라오케 · KTV');
  const [regionInput, setRegionInput] = useState('강남 / 역삼');
  const [hours, setHours] = useState('365일 24시간 연중무휴');
  const [location, setLocation] = useState('');
  const [subway, setSubway] = useState('선릉역 1번 출구 도보 5분');

  // 이미지
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState('');

  // 연락처 및 SNS 아이디
  const [phone, setPhone] = useState('010-7683-5819');
  const [kakaoId, setKakaoId] = useState('');
  const [lineId, setLineId] = useState('');
  const [wechatId, setWechatId] = useState('');
  const [instagramId, setInstagramId] = useState('');

  // 1) 가라오케 전용 요금 상태
  const [earlyPrice, setEarlyPrice] = useState('270,000원');
  const [earlyDesc, setEarlyDesc] = useState('주대 10만 + TC 12만 + 룸비 5만');
  const [regularPrice, setRegularPrice] = useState('300,000원');
  const [regularDesc, setRegularDesc] = useState('주대 13만 + TC 12만 + 룸비 5만');

  // 2) 클럽 / 마사지 / 기타 공용 동적 요금표 상태
  const [tableRows, setTableRows] = useState<PriceTableRow[]>([
    { category: 'VIP 테이블 (메인 홀)', detail: '하드 2바틀 + 음료/과일', price: '800,000원~' },
    { category: 'VVIP 룸', detail: '샴페인 3바틀 + 하드 2바틀', price: '2,500,000원~' },
  ]);

  // 특징 & 주의사항
  const [featuresText, setFeaturesText] = useState('사전 예약 우대 시스템\n쾌적한 프라이빗 단독 공간');
  const [noticeText, setNoticeText] = useState('신분증(주민등록증/여권) 필수 지참\n만 20세 이상 입장 가능');

  // 업종 탭 변경 시 기본값 세팅 핸들러
  const handleIndustryChange = (type: 'karaoke' | 'club' | 'massage' | 'custom') => {
    setIndustryType(type);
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

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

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

      // 1. spots 마스터 테이블 저장
      const { data: spotData, error: spotError } = await supabase
        .from('spots')
        .insert({
          slug,
          category_key: categoryInput,
          region_key: regionInput,
          image_url: finalImageUrl || null,
          hours,
          phone,
          kakao_id: kakaoId || null,
          line_id: lineId || null,
          wechat_id: wechatId || null,
          instagram_id: instagramId || null,
        })
        .select()
        .single();

      if (spotError) throw spotError;

      const parsedFeatures = featuresText.split('\n').map((s) => s.trim()).filter(Boolean);
      const parsedNotices = noticeText.split('\n').map((s) => s.trim()).filter(Boolean);

      // 2. 한국어 기준 translation 데이터
      const baseKoRow = {
        spot_id: spotData.id,
        lang: 'ko',
        name: nameKo,
        category_name: categoryInput,
        region_name: regionInput,
        title: `${nameKo} - K-SPOT 예약 안내`,
        description: `${nameKo} ${categoryInput} 상세 안내 및 가격 정보입니다.`,
        location,
        subway,
        payment_method: '현금 / 카드 / 계좌이체',
        price_guide: industryType === 'karaoke' ? `${earlyPrice} ~ ${regularPrice}` : (tableRows[0]?.price || '문의'),
        early_price: industryType === 'karaoke' ? earlyPrice : null,
        early_desc: industryType === 'karaoke' ? earlyDesc : null,
        regular_price: industryType === 'karaoke' ? regularPrice : null,
        regular_desc: industryType === 'karaoke' ? regularDesc : null,
        table_rows: industryType === 'karaoke' ? [] : tableRows,
        features: parsedFeatures,
        notices: parsedNotices,
      };

      let translationRows = [baseKoRow];

      // 3. 다국어 자동 번역 생성
      try {
        const res = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(baseKoRow),
        });

        if (res.ok) {
          const data = await res.json();
          const autoMap = data?.translations || {};
          const extraRows = Object.values(autoMap).map((item: any) => ({
            ...item,
            spot_id: spotData.id,
            table_rows: item.table_rows || baseKoRow.table_rows,
          }));
          translationRows = [baseKoRow, ...extraRows];
        }
      } catch (trErr) {
        console.warn('번역 API 건너뜀:', trErr);
      }

      const { error: trError } = await supabase.from('spot_translations').insert(translationRows);
      if (trError) throw trError;

      alert(`[${nameKo}] (${categoryInput}) 매장이 정상 등록되었습니다!`);
      setSlug('');
      setNameKo('');
      setImageFile(null);
      setImageUrl('');
      fetchStats();
    } catch (err: any) {
      alert(`등록 실패: ${err.message || '오류 발생'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ backgroundColor: '#0f172a', color: '#f8fafc', minHeight: '100vh', padding: '32px 20px', fontFamily: 'sans-serif' }}>
      <div style={{ maxWidth: '860px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#38bdf8', marginBottom: '24px' }}>
          K-SPOT 업종별 맞춤 관리자 콘솔
        </h1>

        {/* 신규 매장 종합 등록 폼 */}
        <section style={{ background: '#1e293b', borderRadius: '14px', padding: '24px', border: '1px solid #334155' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '18px' }}>➕ 신규 매장 등록</h2>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* 업종 탭 선택기 */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#38bdf8', marginBottom: '8px' }}>
                1. 업종 분류 선택 (선택 시 요금 입력창이 자동 변경됩니다)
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

            {/* 기본 식별자 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>영문 고유 슬러그 (URL용, 공백금지) *</label>
                <input
                  type="text"
                  required
                  placeholder="예: gangnam-race"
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
                  placeholder="예: 클럽 레이스"
                  value={nameKo}
                  onChange={(e) => setNameKo(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
            </div>

            {/* 표시 업종명 및 지역 */}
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

            {/* 대표 이미지 파일 첨부 */}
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
                placeholder="또는 외부 이미지 https:// URL 입력"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff' }}
              />
            </div>

            {/* 상담 채널 및 SNS 아이디 */}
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

            {/* ------------------------------------------------------------- */}
            {/* 업종별 요금/구성 조건부 렌더링 블록 */}
            {/* ------------------------------------------------------------- */}
            <div style={{ background: '#0f172a', padding: '16px', borderRadius: '10px', border: '1px solid #38bdf8' }}>
              <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#38bdf8', marginBottom: '12px' }}>
                💰 {categoryInput} 맞춤 요금 및 구성표 입력
              </div>

              {/* A. 가라오케 선택 시 */}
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

              {/* B. 클럽 / 마사지 / 기타 선택 시: 동적 테이블 행 추가 방식 */}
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

            {/* 특징 및 주의사항 */}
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
                background: loading ? '#475569' : '#2563eb',
                border: 'none',
                color: '#fff',
                fontSize: '16px',
                fontWeight: 'bold',
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? '이미지 업로드 및 5개 언어 자동 번역 생성 중...' : '매장 전체 정보 등록하기'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}