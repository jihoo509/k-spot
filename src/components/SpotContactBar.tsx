'use client';

import { useState } from 'react';
import BookingModal, { ContactChannel } from './BookingModal';

interface SpotContactBarProps {
  lang: string;
  spotSlug: string;
  spotName: string;
  kakaoLink?: string;
  lineLink?: string;
  wechatId?: string;
  whatsappLink?: string;
  instagramId?: string;
}

export default function SpotContactBar({
  lang,
  spotSlug,
  spotName,
  kakaoLink = 'https://open.kakao.com/',
  lineLink = 'https://line.me/R/',
  whatsappLink = 'https://wa.me/',
  instagramId = 'elite_gangnam',
}: SpotContactBarProps) {
  const [selectedChannel, setSelectedChannel] = useState<ContactChannel | null>(null);

  const getChannels = (): ContactChannel[] => {
    switch (lang) {
      case 'ja':
        return [
          { label: 'LINE 予約・問合せ', type: 'line', link: lineLink },
          { label: 'Instagram DM', type: 'instagram', link: `https://ig.me/m/${instagramId}` },
        ];
      case 'zh-tw':
        return [
          { label: 'LINE / 微信 諮詢', type: 'line', link: lineLink },
          { label: 'Instagram DM', type: 'instagram', link: `https://ig.me/m/${instagramId}` },
        ];
      case 'zh-cn':
        return [
          { label: '微信 (WeChat) 咨询', type: 'wechat', link: lineLink },
          { label: 'WhatsApp', type: 'whatsapp', link: whatsappLink },
        ];
      case 'en':
        return [
          { label: 'WhatsApp Inquiry', type: 'whatsapp', link: whatsappLink },
          { label: 'Instagram DM', type: 'instagram', link: `https://ig.me/m/${instagramId}` },
        ];
      case 'ko':
      default:
        return [
          { label: '카카오톡 문의', type: 'kakao', link: kakaoLink },
          { label: 'Instagram DM', type: 'instagram', link: `https://ig.me/m/${instagramId}` },
        ];
    }
  };

  const channels = getChannels();

  return (
    <>
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'rgba(15, 23, 42, 0.95)',
          borderTop: '1px solid #334155',
          padding: '12px 16px',
          backdropFilter: 'blur(8px)',
          zIndex: 100,
        }}
      >
        <div
          style={{
            maxWidth: '720px',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '10px',
          }}
        >
          {channels.map((channel, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSelectedChannel(channel)}
              style={{
                padding: '14px 0',
                textAlign: 'center',
                background: idx === 0 ? '#2563eb' : '#1e293b',
                color: '#ffffff',
                border: idx === 0 ? 'none' : '1px solid #38bdf8',
                borderRadius: '10px',
                fontWeight: 'bold',
                fontSize: '15px',
                cursor: 'pointer',
              }}
            >
              {channel.label}
            </button>
          ))}
        </div>
      </div>

      <BookingModal
        isOpen={Boolean(selectedChannel)}
        onClose={() => setSelectedChannel(null)}
        spotSlug={spotSlug}
        spotName={spotName}
        lang={lang}
        channel={selectedChannel}
      />
    </>
  );
}