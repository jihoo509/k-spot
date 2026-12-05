'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { uploadSpotImage } from '@/lib/storage';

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

  // 기본 정보
  const [slug, setSlug] = useState('');
  const [nameKo, setNameKo] = useState('');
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

  // 상세 페이지 안내 및 가격 구성
  const [descKo, setDescKo] = useState('');
  const [priceGuideKo, setPriceGuideKo] = useState('27만 ~ 30만 원');
  const [earlyPrice, setEarlyPrice] = useState('270,000원');
  const [earlyDesc, setEarlyDesc] = useState('주대 10만 + TC 12만 + 룸비 5만');
  const [regularPrice, setRegularPrice] = useState('300,000원');
  const [regularDesc, setRegularDesc] = useState('주대 13만 + TC 12만 + 룸비 5만');
  const [featuresText, setFeaturesText] = useState('사전 안내 시스템: 견적 확인 후 확정\n쾌적한 시설: 단독 프라이빗 룸');
  const [noticeText, setNoticeText] = useState('신분증(주민등록증/여권) 필수 지참\n만 20세 이상 입장 가능');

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
      let query = supabase.from('site_events').select('spot_slug, event_type, created_at');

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
    if (startDate || showAllDates) fetchStats();
  }, [fetchStats, startDate, showAllDates]);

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
      // 1. 이미지 파일이 있으면 Storage로 업로드 후 URL 추출
      let finalImageUrl = imageUrl;
      if (imageFile) {
        finalImageUrl = await uploadSpotImage(imageFile);
      }

      // 2. spots 테이블 삽입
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

      // 3. 특장점 및 공지사항 배열 파싱
      const parsedFeatures = featuresText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      const parsedNotices = noticeText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

// 4. 한국어 + 4개 국어 자동 번역 생성 및 일괄 저장
const baseKoRow = {
        spot_id: spotData.id,
        lang: 'ko',
        name: nameKo,
        category_name: categoryInput,
        region_name: regionInput,
        title: `${nameKo} - K-SPOT 예약 안내`,
        description: descKo,
        location,
        subway,
        payment_method: '현금 / 카드 / 계좌이체',
        price_guide: priceGuideKo,
        early_price: earlyPrice,
        early_desc: earlyDesc,
        regular_price: regularPrice,
        regular_desc: regularDesc,
        features: parsedFeatures,
        notices: parsedNotices,
      };

      let translationRows = [baseKoRow];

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
          }));
          translationRows = [baseKoRow, ...extraRows];
        }
      } catch (trApiErr) {
        console.warn('자동 번역 API 호출 실패, 한국어 데이터만 우선 저장합니다:', trApiErr);
      }

      const { error: trError } = await supabase.from('spot_translations').insert(translationRows);
      if (trError) throw trError;

      alert(`[${nameKo}] 매장의 모든 정보가 정상 등록되었습니다!`);
      // 초기화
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#38bdf8', margin: 0 }}>
            K-SPOT 통합 관리자 콘솔
          </h1>
          <a href="/ko" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: '13px' }}>
            메인 사이트 이동 →
          </a>
        </div>

        {/* 반응 현황 통계 섹션 (생략 없이 유지) */}
        <section style={{ background: '#1e293b', borderRadius: '14px', padding: '20px', marginBottom: '32px', border: '1px solid #334155' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h2 style={{ fontSize: '17px', fontWeight: 'bold', margin: 0 }}>📊 매장별 실시간 반응 현황</h2>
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

        {/* 매장 종합 등록 폼 */}
        <section style={{ background: '#1e293b', borderRadius: '14px', padding: '24px', border: '1px solid #334155' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '18px' }}>➕ 신규 매장 종합 등록</h2>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* 기본 식별자 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>영문 고유 슬러그 (URL용) *</label>
                <input
                  type="text"
                  required
                  placeholder="예: gangnam-saraitne"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>매장명 *</label>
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

            {/* 업종 및 지역 (직접 입력 가능) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>업종 (직접 수정/추가 가능)</label>
                <input
                  type="text"
                  value={categoryInput}
                  onChange={(e) => setCategoryInput(e.target.value)}
                  placeholder="가라오케, 쩜오, 클럽 등 직접 입력"
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>지역 (직접 수정/추가 가능)</label>
                <input
                  type="text"
                  value={regionInput}
                  onChange={(e) => setRegionInput(e.target.value)}
                  placeholder="강남, 선릉, 홍대, 부산 등 직접 입력"
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
                />
              </div>
            </div>

            {/* 매장 이미지 파일 업로드 */}
            <div style={{ background: '#0f172a', padding: '14px', borderRadius: '10px', border: '1px solid #334155' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#38bdf8', marginBottom: '6px' }}>
                📸 매장 대표 이미지 (파일 첨부 또는 URL)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setImageFile(e.target.files[0]);
                  }
                }}
                style={{ marginBottom: '8px', color: '#cbd5e1', fontSize: '13px' }}
              />
              <div style={{ fontSize: '11px', color: '#64748b' }}>또는 외부 이미지 URL 직접 입력:</div>
              <input
                type="text"
                placeholder="https://..."
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff', marginTop: '4px' }}
              />
            </div>

            {/* 메신저 및 SNS 아이디 설정 */}
            <div style={{ background: '#0f172a', padding: '14px', borderRadius: '10px', border: '1px solid #334155' }}>
              <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#10b981', marginBottom: '10px' }}>
                💬 고객 상담 채널 아이디 설정 (예약 모달 연동)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8' }}>전화번호</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8' }}>카카오톡 ID / 오픈채팅 링크</label>
                  <input
                    type="text"
                    placeholder="kakaoid 또는 링크"
                    value={kakaoId}
                    onChange={(e) => setKakaoId(e.target.value)}
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8' }}>위챗 (WeChat) ID</label>
                  <input
                    type="text"
                    placeholder="wechat_id"
                    value={wechatId}
                    onChange={(e) => setWechatId(e.target.value)}
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8' }}>라인 (LINE) ID / 링크</label>
                  <input
                    type="text"
                    placeholder="line_id 또는 링크"
                    value={lineId}
                    onChange={(e) => setLineId(e.target.value)}
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff' }}
                  />
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ fontSize: '11px', color: '#94a3b8' }}>인스타그램 ID</label>
                  <input
                    type="text"
                    placeholder="instagram_account"
                    value={instagramId}
                    onChange={(e) => setInstagramId(e.target.value)}
                    style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#1e293b', border: '1px solid #334155', color: '#fff' }}
                  />
                </div>
              </div>
            </div>

            {/* 가격 및 세부 안내 구성 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>초저녁 가격 (금액 / 설명)</label>
                <input
                  type="text"
                  value={earlyPrice}
                  onChange={(e) => setEarlyPrice(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#0f172a', border: '1px solid #334155', color: '#fff', marginBottom: '4px' }}
                />
                <input
                  type="text"
                  value={earlyDesc}
                  onChange={(e) => setEarlyDesc(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#0f172a', border: '1px solid #334155', color: '#cbd5e1', fontSize: '12px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>정규 풀타임 가격 (금액 / 설명)</label>
                <input
                  type="text"
                  value={regularPrice}
                  onChange={(e) => setRegularPrice(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#0f172a', border: '1px solid #334155', color: '#fff', marginBottom: '4px' }}
                />
                <input
                  type="text"
                  value={regularDesc}
                  onChange={(e) => setRegularDesc(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '6px', background: '#0f172a', border: '1px solid #334155', color: '#cbd5e1', fontSize: '12px' }}
                />
              </div>
            </div>

            {/* 강점 및 공지사항 줄바꿈 입력 */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
                체크할 강점 4가지 (줄바꿈으로 구분)
              </label>
              <textarea
                rows={3}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
                방문 전 주의사항 (줄바꿈으로 구분)
              </label>
              <textarea
                rows={2}
                value={noticeText}
                onChange={(e) => setNoticeText(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#0f172a', border: '1px solid #334155', color: '#fff' }}
              />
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
              {loading ? '이미지 업로드 및 매장 등록 중...' : '매장 전체 정보 등록하기'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}