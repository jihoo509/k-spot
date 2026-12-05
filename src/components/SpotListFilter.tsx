'use client';

import { useState } from 'react';
import { SpotDetail } from '@/data/spots';

interface Props {
  lang: string;
  spots: SpotDetail[];
  allLabel: string;
  allRegionsLabel: string;
  detailLabel: string;
}

export default function SpotListFilter({
  lang,
  spots,
  allLabel,
  allRegionsLabel,
  detailLabel,
}: Props) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');

  const categories = Array.from(
    new Map(spots.map((s) => [s.categoryKey, { key: s.categoryKey, name: s.categoryName }])).values()
  );

  const categoryFilteredSpots =
    selectedCategory === 'all'
      ? spots
      : spots.filter((s) => s.categoryKey === selectedCategory);

  const availableRegions = Array.from(
    new Map(
      categoryFilteredSpots.map((s) => [s.regionKey, { key: s.regionKey, name: s.regionName }])
    ).values()
  );

  const finalSpots =
    selectedRegion === 'all'
      ? categoryFilteredSpots
      : categoryFilteredSpots.filter((s) => s.regionKey === selectedRegion);

  const handleCategoryChange = (catKey: string) => {
    setSelectedCategory(catKey);
    setSelectedRegion('all');
  };

  return (
    <div>
      {/* 1단 필터: 업종 */}
      <div style={{ marginBottom: '12px' }}>
        <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '8px', fontWeight: 'bold', letterSpacing: '0.5px' }}>
          CATEGORY
        </div>
        <div
          style={{
            display: 'flex',
            gap: '8px',
            overflowX: 'auto',
            paddingBottom: '8px',
            WebkitOverflowScrolling: 'touch',
            scrollbarWidth: 'none',
          }}
        >
          <button
            onClick={() => handleCategoryChange('all')}
            style={{
              whiteSpace: 'nowrap',
              padding: '8px 16px',
              borderRadius: '20px',
              fontSize: '13px',
              fontWeight: 'bold',
              border: 'none',
              cursor: 'pointer',
              backgroundColor: selectedCategory === 'all' ? '#38bdf8' : '#1e293b',
              color: selectedCategory === 'all' ? '#0f172a' : '#cbd5e1',
              boxShadow: selectedCategory === 'all' ? '0 2px 8px rgba(56, 189, 248, 0.4)' : 'none',
            }}
          >
            {allLabel}
          </button>

          {categories.map((cat) => (
            <button
              key={cat.key}
              onClick={() => handleCategoryChange(cat.key)}
              style={{
                whiteSpace: 'nowrap',
                padding: '8px 16px',
                borderRadius: '20px',
                fontSize: '13px',
                fontWeight: 'bold',
                border: 'none',
                cursor: 'pointer',
                backgroundColor: selectedCategory === cat.key ? '#38bdf8' : '#1e293b',
                color: selectedCategory === cat.key ? '#0f172a' : '#cbd5e1',
                boxShadow: selectedCategory === cat.key ? '0 2px 8px rgba(56, 189, 248, 0.4)' : 'none',
              }}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* 2단 필터: 지역 */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '8px', fontWeight: 'bold', letterSpacing: '0.5px' }}>
          REGION
        </div>
        <div
          style={{
            display: 'flex',
            gap: '6px',
            overflowX: 'auto',
            paddingBottom: '8px',
            WebkitOverflowScrolling: 'touch',
            scrollbarWidth: 'none',
          }}
        >
          <button
            onClick={() => setSelectedRegion('all')}
            style={{
              whiteSpace: 'nowrap',
              padding: '6px 14px',
              borderRadius: '8px',
              fontSize: '12px',
              border: selectedRegion === 'all' ? '1px solid #38bdf8' : '1px solid #334155',
              cursor: 'pointer',
              backgroundColor: selectedRegion === 'all' ? 'rgba(56, 189, 248, 0.15)' : '#0f172a',
              color: selectedRegion === 'all' ? '#38bdf8' : '#94a3b8',
            }}
          >
            {allRegionsLabel} ({categoryFilteredSpots.length})
          </button>

          {availableRegions.map((reg) => (
            <button
              key={reg.key}
              onClick={() => setSelectedRegion(reg.key)}
              style={{
                whiteSpace: 'nowrap',
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '12px',
                border: selectedRegion === reg.key ? '1px solid #38bdf8' : '1px solid #334155',
                cursor: 'pointer',
                backgroundColor: selectedRegion === reg.key ? 'rgba(56, 189, 248, 0.15)' : '#0f172a',
                color: selectedRegion === reg.key ? '#38bdf8' : '#94a3b8',
              }}
            >
              {reg.name}
            </button>
          ))}
        </div>
      </div>

      {/* 매장 그리드: 모바일 1열, PC 2열 반응형 그리드 */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '20px',
        }}
      >
        {finalSpots.map((spot) => (
          <a
            key={spot.slug}
            href={`/${lang}/spots/${spot.slug}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              textDecoration: 'none',
              background: '#1e293b',
              borderRadius: '16px',
              overflow: 'hidden',
              border: '1px solid #334155',
              transition: 'transform 0.2s, box-shadow 0.2s',
            }}
          >
            {/* 카드 썸네일 이미지 */}
            <div style={{ width: '100%', height: '170px', backgroundColor: '#0f172a', position: 'relative', overflow: 'hidden' }}>
              {spot.imageUrl ? (
                <img
                  src={spot.imageUrl}
                  alt={spot.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  loading="lazy"
                />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', fontSize: '13px' }}>
                  NO IMAGE
                </div>
              )}
              {/* 이미지 위 뱃지 */}
              <div style={{ position: 'absolute', top: '12px', left: '12px', background: 'rgba(15, 23, 42, 0.85)', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', color: '#38bdf8', fontWeight: 'bold', backdropFilter: 'blur(4px)' }}>
                {spot.categoryName}
              </div>
              <div style={{ position: 'absolute', top: '12px', right: '12px', background: 'rgba(15, 23, 42, 0.85)', padding: '4px 10px', borderRadius: '6px', fontSize: '11px', color: '#cbd5e1', backdropFilter: 'blur(4px)' }}>
                {spot.regionName}
              </div>
            </div>

            {/* 카드 본문 내용 */}
            <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ fontSize: '17px', fontWeight: 'bold', color: '#f8fafc', margin: '0 0 8px 0', lineHeight: 1.4 }}>
                  {spot.name}
                </h3>
                <p style={{ fontSize: '13px', color: '#94a3b8', margin: '0 0 14px 0', lineHeight: '1.5', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {spot.desc}
                </p>
              </div>

              <div style={{ borderTop: '1px solid #334155', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '12px', color: '#cbd5e1' }}>
                  📍 {spot.subway}
                </div>
                <span style={{ fontSize: '13px', color: '#38bdf8', fontWeight: 'bold' }}>
                  {detailLabel} →
                </span>
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}