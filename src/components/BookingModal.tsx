'use client';

import { useState } from 'react';
import { trackEvent } from '@/lib/tracker';

export interface ContactChannel {
  label: string;
  type: 'tel' | 'kakao' | 'line' | 'wechat' | 'whatsapp' | 'instagram';
  link: string;
  accountDisplay?: string; // 모달 상단에 띄울 매장 계정/ID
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
    previewTag: '미리보기 (전송 양식)',
    copyInquiryBtn: '📋 문의 내용 복사',
    copyAccountBtn: '🆔 매장 계정 복사',
    copiedText: '복사 완료! ✔',
    actionBtn: (channelLabel: string) => `${channelLabel} 이동하기 ↗`,
    accountLabel: '상담 채널 계정',
    guideTip: '💡 메신저로 이동 후 복사한 아이디를 검색하거나 문의 내용을 붙여넣어 주세요.',
    headerTag: '[K-SPOT 문의]',
  },
  ja: {
    title: 'ご来店・料金のお問い合わせ',
    date: 'ご来店日',
    time: 'ご来店時間',
    guests: 'ご利用人数',
    unit: '名',
    previewTag: 'プレビュー（送信内容）',
    copyInquiryBtn: '📋 お問い合わせ内容をコピー',
    copyAccountBtn: '🆔 店舗アカウントをコピー',
    copiedText: 'コピー完了! ✔',
    actionBtn: (channelLabel: string) => `${channelLabel} を開く ↗`,
    accountLabel: 'お問い合わせ窓口',
    guideTip: '💡 アプリが開いたら、コピーしたIDで検索またはメッセージを貼り付けてください。',
    headerTag: '[K-SPOT 予約・問合せ]',
  },
  'zh-tw': {
    title: '預約與消費諮詢',
    date: '預計到訪日期',
    time: '預計到訪時間',
    guests: '到訪人數',
    unit: '位',
    previewTag: '預覽（傳送格式）',
    copyInquiryBtn: '📋 複製諮詢內容',
    copyAccountBtn: '🆔 複製門市帳號',
    copiedText: '已複製! ✔',
    actionBtn: (channelLabel: string) => `前往 ${channelLabel} ↗`,
    accountLabel: '諮詢帳號',
    guideTip: '💡 前往通訊軟體後，可搜尋貼上帳號或直接貼上諮詢訊息。',
    headerTag: '[K-SPOT 預約諮詢]',
  },
  'zh-cn': {
    title: '预订与消费咨询',
    date: '预计到店日期',
    time: '预计到店时间',
    guests: '到店人数',
    unit: '人',
    previewTag: '预览（发送格式）',
    copyInquiryBtn: '📋 复制咨询内容',
    copyAccountBtn: '🆔 复制门店账号',
    copiedText: '已复制! ✔',
    actionBtn: (channelLabel: string) => `前往 ${channelLabel} ↗`,
    accountLabel: '咨询账号',
    guideTip: '💡 进入微信/对应平台后，粘贴账号搜索添加，或直接粘贴咨询文本发送。',
    headerTag: '[K-SPOT 预订咨询]',
  },
  en: {
    title: 'Booking & Price Inquiry',
    date: 'Visit Date',
    time: 'Visit Time',
    guests: 'Party Size',
    unit: 'pax',
    previewTag: 'Preview (Message Format)',
    copyInquiryBtn: '📋 Copy Message',
    copyAccountBtn: '🆔 Copy Account ID',
    copiedText: 'Copied! ✔',
    actionBtn: (channelLabel: string) => `Open ${channelLabel} ↗`,
    accountLabel: 'Contact Account',
    guideTip: '💡 Open the app and paste the copied ID or inquiry message.',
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
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  const [selectedTime, setSelectedTime] = useState(() => {
    const now = new Date();
    const roundedMin = Math.ceil(now.getMinutes() / 15) * 15;
    const initDate = new Date(now);
    initDate.setMinutes(roundedMin);
    const initTimeStr = `${String(initDate.getHours()).padStart(2, '0')}:${String(
      initDate.getMinutes()
    ).padStart(2, '0')}`;
    return TIME_OPTIONS.includes(initTimeStr) ? initTimeStr : '21:00';
  });

  const [selectedGuests, setSelectedGuests] = useState('2');
  const [copiedInquiry, setCopiedInquiry] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);

  if (!isOpen || !channel) return null;

  const t = MODAL_I18N[lang] || MODAL_I18N.ko;

  const inquiryText = `${t.headerTag}
- 매장: ${spotName}
- 날짜: ${selectedDate}
- 시간: ${selectedTime}
- 인원: ${selectedGuests} ${t.unit}`;

  // 채널 계정 표시값 파싱
  const getAccountValue = () => {
    if (channel.accountDisplay) return channel.accountDisplay;
    if (channel.type === 'instagram') {
      return (channel.link || '').replace('https://ig.me/m/', '').replace(/\/$/, '');
    }
    if (channel.type === 'wechat') {
      return (channel.link || '').replace('weixin://dl/chat?', '');
    }
    if (channel.type === 'line' && channel.link.includes('~')) {
      return channel.link.split('~')[1];
    }
    return '';
  };

  const accountValue = getAccountValue();

  // 1. 문의 내용 복사 핸들러
  const handleCopyInquiry = async () => {
    try {
      await navigator.clipboard.writeText(inquiryText);
      setCopiedInquiry(true);
      setTimeout(() => setCopiedInquiry(false), 2000);
    } catch (e) {
      console.error(e);
      alert('복사에 실패했습니다.');
    }
  };

  // 2. 계정 ID 복사 핸들러
  const handleCopyAccount = async () => {
    if (!accountValue) return;
    try {
      await navigator.clipboard.writeText(accountValue);
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    } catch (e) {
      console.error(e);
      alert('계정 복사에 실패했습니다.');
    }
  };

  // 3. 메신저 실행 (클릭 시에도 모달을 닫지 않음)
  const handleAction = async () => {
    trackEvent({
      eventType: 'contact_click',
      spotSlug,
      lang,
      channel: channel.type,
    });

    // 편의를 위해 문의 내용을 기본 클립보드에 자동 복사
    try {
      await navigator.clipboard.writeText(inquiryText);
      setCopiedInquiry(true);
      setTimeout(() => setCopiedInquiry(false), 2000);
    } catch (e) {
      console.error(e);
    }

    if (channel.type === 'tel') {
      window.location.href = channel.link;
    } else {
      window.open(channel.link, '_blank', 'noopener,noreferrer');
    }

    // 모달을 유지하기 위해 onClose()를 호출하지 않습니다.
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
          maxWidth: '420px',
          width: '100%',
          border: '1px solid #334155',
          color: '#f8fafc',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        {/* 상단 헤더 */}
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
            style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '20px', cursor: 'pointer', lineHeight: 1 }}
          >
            ✕
          </button>
        </div>

        {/* 계정 ID가 있는 경우 (위챗, 인스타, 라인 등) 상단 원클릭 복사 배너 */}
        {accountValue && (
          <div
            style={{
              background: '#0f172a',
              border: '1px solid #38bdf8',
              borderRadius: '10px',
              padding: '10px 14px',
              marginBottom: '14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: '11px', color: '#94a3b8' }}>{t.accountLabel}</div>
              <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#38bdf8' }}>{accountValue}</div>
            </div>
            <button
              type="button"
              onClick={handleCopyAccount}
              style={{
                background: copiedAccount ? '#10b981' : '#0284c7',
                color: '#fff',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 'bold',
                cursor: 'pointer',
                transition: 'background 0.2s',
              }}
            >
              {copiedAccount ? t.copiedText : t.copyAccountBtn}
            </button>
          </div>
        )}

        {/* 방문 날짜 */}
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

        {/* 방문 시간 & 인원 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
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

        {/* 문의 양식 미리보기 + 독립 복사 버튼 */}
        <div style={{ background: '#0f172a', padding: '12px', borderRadius: '8px', marginBottom: '12px', border: '1px dashed #334155' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 'bold' }}>
              {t.previewTag}
            </span>
            <button
              type="button"
              onClick={handleCopyInquiry}
              style={{
                background: copiedInquiry ? '#10b981' : '#334155',
                color: '#fff',
                border: 'none',
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: 'bold',
                cursor: 'pointer',
                transition: 'background 0.2s',
              }}
            >
              {copiedInquiry ? t.copiedText : t.copyInquiryBtn}
            </button>
          </div>
          <pre style={{ margin: 0, fontSize: '12px', color: '#e2e8f0', whiteSpace: 'pre-wrap', fontFamily: 'sans-serif', lineHeight: '1.5' }}>
            {inquiryText}
          </pre>
        </div>

        <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '14px', lineHeight: '1.4' }}>
          {t.guideTip}
        </div>

        {/* 메인 실행 버튼 */}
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
          {t.actionBtn(channel.label)}
        </button>
      </div>
    </div>
  );
}