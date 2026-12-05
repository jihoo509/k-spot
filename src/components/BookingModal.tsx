'use client';

import { useState } from 'react';
import { trackEvent } from '@/lib/tracker';

export interface ContactChannel {
  label: string;
  type: 'tel' | 'kakao' | 'line' | 'wechat' | 'whatsapp' | 'instagram';
  link: string;
}

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  spotSlug: string;
  spotName: string;
  lang: string;
  channel: ContactChannel | null;
}

const MODAL_I18N: Record<string, any> = {
  ko: {
    title: '방문 예약 및 가격 문의',
    date: '방문 날짜',
    time: '방문 시간',
    guests: '방문 인원',
    unit: '명',
    copyNotice: '내용이 복사되었습니다. 열리는 메신저에 붙여넣어 주세요!',
    copyBtn: (channelLabel: string) => `복사 후 ${channelLabel} 이동`,
    headerTag: '[K-SPOT 문의]',
  },
  ja: {
    title: 'ご来店・料金のお問い合わせ',
    date: 'ご来店日',
    time: 'ご来店時間',
    guests: 'ご利用人数',
    unit: '名',
    copyNotice: 'お問い合わせ内容をコピーしました。メッセージに貼り付けてください！',
    copyBtn: (channelLabel: string) => `コピーして ${channelLabel} へ`,
    headerTag: '[K-SPOT 予約・問合せ]',
  },
  'zh-tw': {
    title: '預約與消費諮詢',
    date: '預計到訪日期',
    time: '預計到訪時間',
    guests: '到訪人數',
    unit: '位',
    copyNotice: '諮詢內容已複製，請在開啟的對話視窗中貼上發送！',
    copyBtn: (channelLabel: string) => `複製並前往 ${channelLabel}`,
    headerTag: '[K-SPOT 預約諮詢]',
  },
  'zh-cn': {
    title: '预订与消费咨询',
    date: '预计到店日期',
    time: '预计到店时间',
    guests: '到店人数',
    unit: '人',
    copyNotice: '咨询信息已复制，请在打开的客服对话框中粘贴发送！',
    copyBtn: (channelLabel: string) => `复制并前往 ${channelLabel}`,
    headerTag: '[K-SPOT 预订咨询]',
  },
  en: {
    title: 'Booking & Price Inquiry',
    date: 'Visit Date',
    time: 'Visit Time',
    guests: 'Party Size',
    unit: 'pax',
    copyNotice: 'Inquiry details copied! Please paste them into the chat window.',
    copyBtn: (channelLabel: string) => `Copy & Open ${channelLabel}`,
    headerTag: '[K-SPOT Visit Inquiry]',
  },
};

const TIME_OPTIONS = (() => {
  const times: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (const m of [0, 15, 30, 45]) {
      const hh = String(h).padStart(2, '0');
      const mm = String(m).padStart(2, '0');
      times.push(`${hh}:${mm}`);
    }
  }
  return times;
})();

export default function BookingModal({
  isOpen,
  onClose,
  spotSlug,
  spotName,
  lang,
  channel,
}: BookingModalProps) {
  if (!isOpen || !channel) return null;

  const t = MODAL_I18N[lang] || MODAL_I18N.ko;

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  const currentMinutes = now.getMinutes();
  const roundedMin = Math.ceil(currentMinutes / 15) * 15;
  const initDate = new Date(now);
  initDate.setMinutes(roundedMin);
  initDate.setSeconds(0);

  const initTimeStr = `${String(initDate.getHours()).padStart(2, '0')}:${String(
    initDate.getMinutes()
  ).padStart(2, '0')}`;

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedTime, setSelectedTime] = useState(
    TIME_OPTIONS.includes(initTimeStr) ? initTimeStr : '21:00'
  );
  const [selectedGuests, setSelectedGuests] = useState('2');

  const inquiryText = `${t.headerTag}
- 매장: ${spotName}
- 날짜: ${selectedDate}
- 시간: ${selectedTime}
- 인원: ${selectedGuests}${t.unit}`;

  const handleAction = async () => {
    trackEvent({
      eventType: 'contact_click',
      spotSlug,
      lang,
      channel: channel.type,
    });

    try {
      await navigator.clipboard.writeText(inquiryText);
      alert(t.copyNotice);
    } catch (e) {
      console.error(e);
    }

    if (channel.type === 'tel') {
      window.location.href = channel.link;
    } else {
      window.open(channel.link, '_blank');
    }

    onClose();
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.78)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 999,
        padding: '16px',
        backdropFilter: 'blur(4px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#1e293b',
          borderRadius: '16px',
          padding: '22px',
          maxWidth: '400px',
          width: '100%',
          border: '1px solid #334155',
          color: '#f8fafc',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12px', background: '#0284c7', color: '#fff', padding: '3px 8px', borderRadius: '6px', fontWeight: 'bold' }}>
              {channel.label}
            </span>
            <h3 style={{ fontSize: '17px', fontWeight: 'bold', margin: 0 }}>{t.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <div style={{ marginBottom: '12px' }}>
          <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
            {t.date}
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '8px',
              background: '#0f172a',
              border: '1px solid #334155',
              color: '#fff',
              fontSize: '14px',
            }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
              {t.time}
            </label>
            <select
              value={selectedTime}
              onChange={(e) => setSelectedTime(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '8px',
                background: '#0f172a',
                border: '1px solid #334155',
                color: '#fff',
                fontSize: '14px',
              }}
            >
              {TIME_OPTIONS.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', color: '#94a3b8', marginBottom: '4px' }}>
              {t.guests}
            </label>
            <select
              value={selectedGuests}
              onChange={(e) => setSelectedGuests(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '8px',
                background: '#0f172a',
                border: '1px solid #334155',
                color: '#fff',
                fontSize: '14px',
              }}
            >
              {['1', '2', '3', '4', '5', '6', '7', '8', '10명 이상'].map((num) => (
                <option key={num} value={num}>
                  {num} {t.unit}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ background: '#0f172a', padding: '12px', borderRadius: '8px', marginBottom: '18px', border: '1px dashed #334155' }}>
          <div style={{ fontSize: '11px', color: '#38bdf8', marginBottom: '4px', fontWeight: 'bold' }}>
            미리보기 (전송 양식 자동 복사)
          </div>
          <pre style={{ margin: 0, fontSize: '13px', color: '#e2e8f0', whiteSpace: 'pre-wrap', fontFamily: 'sans-serif', lineHeight: '1.5' }}>
            {inquiryText}
          </pre>
        </div>

        <button
          type="button"
          onClick={handleAction}
          style={{
            width: '100%',
            padding: '14px',
            borderRadius: '10px',
            background: '#2563eb',
            border: 'none',
            color: '#fff',
            fontSize: '15px',
            fontWeight: 'bold',
            cursor: 'pointer',
          }}
        >
          {t.copyBtn(channel.label)}
        </button>
      </div>
    </div>
  );
}