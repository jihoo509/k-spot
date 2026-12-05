'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface StatsSummary {
  spot_slug: string;
  views: number;
  clicks: number;
}

function getLocalDateString(offsetDays = 0): string {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function AdminPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [todayStr, setTodayStr] = useState('');
  const [showAllDates, setShowAllDates] = useState(false);

  const [stats, setStats] = useState<StatsSummary[]>([]);
  const [statsLoading, setStatsLoading] = useState(false);
  const [loading, setLoading] = useState(false);

  // 폼 입력 상태
  const [slug, setSlug] = useState('');
  const [categoryKey, setCategoryKey] = useState('ktv');
  const [regionKey, setRegionKey] = useState('gangnam');
  const [imageUrl, setImageUrl] = useState('');
  const [hours, setHours] = useState('365일 24시간 연중무휴');
  const [location, setLocation] = useState('');
  const [subway, setSubway] = useState('');
  const [phone, setPhone] = useState('010-7683-5819');

  const [nameKo, setNameKo] = useState('');
  const [descKo, setDescKo] = useState('');
  const [priceGuideKo, setPriceGuideKo] = useState('27만 ~ 30만 원');

  // 마운트 후 클라이언트 환경에서 오늘 날짜 초기화 (Next.js 16 prerender 회피)
  useEffect(() => {
    const today = getLocalDateString(0);
    setTodayStr(today);
    setStartDate(today);
    setEndDate(today);
  }, []);

  const fetchStats = useCallback(async () => {
    if (!supabase || (!startDate && !showAllDates)) return;
    setStatsLoading(true);

    try {
      let query = supabase
        .from('site_events')
        .select('spot_slug, event_type, created_at');

      if (!showAllDates && startDate && endDate) {
        const startIso = new Date(`${startDate}T00:00:00`).toISOString();
        const endIso = new Date(`${endDate}T23:59:59.999`).toISOString();
        query = query.gte('created_at', startIso).lte('created_at', endIso);
      }

      const { data, error } = await query;
      if (error) throw error;
      if (!data) {
        setStats([]);
        return;
      }

      const summaryMap: Record<string, { views: number; clicks: number }> = {};
      data.forEach((row) => {
        if (!summaryMap[row.spot_slug]) {
          summaryMap[row.spot_slug] = { views: 0, clicks: 0 };
        }
        if (row.event_type === 'view') summaryMap[row.spot_slug].views += 1;
        if (row.event_type === 'contact_click') summaryMap[row.spot_slug].clicks += 1;
      });

      const list: StatsSummary[] = Object.keys(summaryMap).map((k) => ({
        spot_slug: k,
        views: summaryMap[k].views,
        clicks: summaryMap[k].clicks,
      }));
      setStats(list);
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      setStatsLoading(false);
    }
  }, [startDate, endDate, showAllDates]);

  useEffect(() => {
    if (startDate || showAllDates) {
      fetchStats();
    }
  }, [fetchStats, startDate, showAllDates]);

  const applyPresetRange = (daysBack: number) => {
    setShowAllDates(false);
    setStartDate(getLocalDateString(-daysBack));
    setEndDate(getLocalDateString(0));
  };

  const totalViews = stats.reduce((acc, item) => acc + item.views, 0);
  const totalClicks = stats.reduce((acc, item) => acc + item.clicks, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      alert('Supabase 연동이 필요합니다.');
      return;
    }
    if (!slug || !nameKo) {
      alert('영문 슬러그와 매장명은 필수입니다.');
      return;
    }

    setLoading(true);
    try {
      const { data: spotData, error: spotError } = await supabase
        .from('spots')
        .insert({
          slug,
          category_key: categoryKey,
          region_key: regionKey,
          image_url: imageUrl || null,
          hours,
        })
        .select()
        .single();

      if (spotError) throw spotError;

      const { error: trError } = await supabase.from('spot_translations').insert({
        spot_id: spotData.id,
        lang: 'ko',
        name: nameKo,
        category_name: categoryKey === 'ktv' ? '가라오케 · KTV' : '클럽',
        region_name: regionKey === 'gangnam' ? '강남 / 역삼' : '선릉',
        title: `${nameKo} - K-SPOT 안내`,
        description: descKo,
        location,
        subway,
        price_guide: priceGuideKo,
      });

      if (trError) throw trError;

      alert(`[${nameKo}] 매장이 정상 등록되었습니다.`);
      setSlug('');
      setNameKo('');
      setDescKo('');
      setImageUrl('');
      setLocation('');
      setSubway('');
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#38bdf8', margin: 0 }}>
            K-SPOT 관리자 콘솔
          </h1>
          <a href="/ko" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: '13px' }}>
            메인 사이트 이동 →
          </a>
        </div>

        {/* 1. 기간별 통계 현황 */}
        <section style={{ background: '#1e293b', borderRadius: '14px', padding: '20px', marginBottom: '32px', border: '1px solid #334155' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h2 style={{ fontSize: '17px', fontWeight: 'bold', margin: 0 }}>📊 매장별 반응 현황</h2>
              <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>
                선택 기간 합계 — 상세 조회: <strong style={{ color: '#f8fafc' }}>{totalViews}회</strong> · 문의 클릭: <strong style={{ color: '#10b981' }}>{totalClicks}회</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={fetchStats}
              style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              {statsLoading ? '조회 중...' : '새로고침'}
            </button>
          </div>

          {/* 기간 선택 바 */}
          <div
            style={{
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: '10px',
              padding: '12px',
              marginBottom: '16px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <input
                type="date"
                value={startDate}
                disabled={showAllDates}
                onChange={(e) => {
                  setShowAllDates(false);
                  setStartDate(e.target.value);
                  if (e.target.value > endDate) setEndDate(e.target.value);
                }}
                style={{
                  padding: '7px 10px',
                  borderRadius: '6px',
                  background: '#1e293b',
                  border: '1px solid #475569',
                  color: showAllDates ? '#64748b' : '#fff',
                  fontSize: '13px',
                }}
              />
              <span style={{ color: '#94a3b8', fontSize: '13px' }}>~</span>
              <input
                type="date"
                value={endDate}
                disabled={showAllDates}
                onChange={(e) => {
                  setShowAllDates(false);
                  setEndDate(e.target.value);
                  if (e.target.value < startDate) setStartDate(e.target.value);
                }}
                style={{
                  padding: '7px 10px',
                  borderRadius: '6px',
                  background: '#1e293b',
                  border: '1px solid #475569',
                  color: showAllDates ? '#64748b' : '#fff',
                  fontSize: '13px',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => applyPresetRange(0)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #334155',
                  background: !showAllDates && startDate === todayStr && endDate === todayStr ? '#2563eb' : '#1e293b',
                  color: '#fff',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                오늘
              </button>
              <button
                type="button"
                onClick={() => applyPresetRange(6)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #334155',
                  background: '#1e293b',
                  color: '#cbd5e1',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                최근 7일
              </button>
              <button
                type="button"
                onClick={() => applyPresetRange(29)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #334155',
                  background: '#1e293b',
                  color: '#cbd5e1',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                최근 30일
              </button>
              <button
                type="button"
                onClick={() => setShowAllDates(true)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #334155',
                  background: showAllDates ? '#2563eb' : '#1e293b',
                  color: '#fff',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                전체 기간
              </button>
            </div>
          </div>

          {stats.length === 0 ? (
            <div style={{ fontSize: '13px', color: '#64748b', padding: '20px 0', textAlign: 'center' }}>
              {showAllDates
                ? '집계된 데이터가 없습니다.'
                : `${startDate || '오늘'} ~ ${endDate || '오늘'} 기간에 집계된 데이터가 없습니다.`}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
              {stats.map((s) => (
                <div key={s.spot_slug} style={{ background: '#0f172a', padding: '14px', borderRadius: '10px', border: '1px solid #334155' }}>
                  <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#38bdf8', marginBottom: '6px' }}>
                    {s.spot_slug}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#cbd5e1' }}>
                    <span>상세 조회: <strong>{s.views}회</strong></span>
                    <span>문의 클릭: <strong style={{ color: '#10b981' }}>{s.clicks}회</strong></span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 2. 신규 매장 등록 */}
        <section style={{ background: '#1e293b', borderRadius: '14px', padding: '24px', border: '1px solid #334155' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '18px' }}>➕ 신규 매장 등록</h2>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
                  영문 슬러그 (URL 경로용, 예: sarainne) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="sarainne"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
                  매장명 (한국어) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="선릉 엘리트"
                  value={nameKo}
                  onChange={(e) => setNameKo(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>업종 분류</label>
                <select
                  value={categoryKey}
                  onChange={(e) => setCategoryKey(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                >
                  <option value="ktv">가라오케 · KTV</option>
                  <option value="highpublic">쩜오 · 하이퍼블릭</option>
                  <option value="club">클럽 (Club)</option>
                  <option value="massage">마사지 · 스파</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>지역</label>
                <select
                  value={regionKey}
                  onChange={(e) => setRegionKey(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                >
                  <option value="gangnam">강남 / 역삼</option>
                  <option value="seolleung">선릉</option>
                  <option value="busan">부산 서면</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>문의 전화번호</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>대표 이미지 URL</label>
              <input
                type="text"
                placeholder="https://..."
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>주소 (구글 지도 연동용)</label>
                <input
                  type="text"
                  placeholder="서울특별시 강남구 테헤란로70길 16, B1"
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

            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>매장 한 줄 소개</label>
              <textarea
                rows={2}
                placeholder="매장 설명 입력"
                value={descKo}
                onChange={(e) => setDescKo(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                marginTop: '10px',
                padding: '14px',
                borderRadius: '8px',
                background: loading ? '#475569' : '#2563eb',
                border: 'none',
                color: '#fff',
                fontSize: '15px',
                fontWeight: 'bold',
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? '등록 중...' : '매장 등록하기'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}