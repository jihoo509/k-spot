import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { getSpotBySlug } from '@/lib/spots-service';
import SpotContactBar from '@/components/SpotContactBar';
import SpotViewTracker from '@/components/SpotViewTracker';

const LANGS = [
  { code: 'ko', label: 'KR' },
  { code: 'ja', label: 'JP' },
  { code: 'zh-tw', label: '繁體' },
  { code: 'zh-cn', label: '简体' },
  { code: 'en', label: 'EN' },
];
const SLUGS = ['boston', 'saraitne', 'gangnam-race', 'busan-aroma'];

function getYoutubeEmbedInfo(rawUrl?: string | null): {
  embedUrl: string;
  isShort: boolean;
} | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    let videoId = '';
    let isShort = false;

    if (url.hostname.includes('youtu.be')) {
      videoId = url.pathname.replace(/^\/+/, '').split('/')[0] || '';
    } else if (url.pathname.includes('/shorts/')) {
      videoId = url.pathname.split('/shorts/')[1]?.split('/')[0] || '';
      isShort = true;
    } else if (url.pathname.includes('/embed/')) {
      videoId = url.pathname.split('/embed/')[1]?.split('/')[0] || '';
    } else if (url.searchParams.get('v')) {
      videoId = url.searchParams.get('v') || '';
    }

    const cleanId = videoId.split('?')[0].split('&')[0].trim();
    if (!cleanId) return null;

    const params = new URLSearchParams({
      autoplay: '1',
      mute: '1',
      loop: '1',
      playlist: cleanId,
      playsinline: '1',
      rel: '0',
    });

    return {
      embedUrl: `https://www.youtube.com/embed/${cleanId}?${params.toString()}`,
      isShort,
    };
  } catch {
    return null;
  }
}

const DETAIL_I18N: Record<
  string,
  {
    back: string;
    telLabel: string;
    callBtn: string;
    accessBadge: string;
    hoursBadge: string;
    priceSummaryLabel: string;
    priceRange: string;
    earlySlotTitle: string;
    earlySlotPrice: string;
    earlySlotDesc: string;
    allTimeTitle: string;
    allTimePrice: string;
    allTimeDesc: string;
    tableHeading: string;
    colGuests: string;
    colEarly: string;
    colRegular: string;
    rows: { guests: string; early: string; regular: string }[];
    tableNote: string;
    customTableHeading: string;
    colCustomCat: string;
    colCustomDetail: string;
    colCustomPrice: string;
    stepsHeading: string;
    steps: { step: string; title: string; desc: string }[];
    featuresHeading: string;
    features: { title: string; desc: string }[];
    mapHeading: string;
    mapDesc: string;
    openGoogleMaps: string;
    noticeHeading: string;
    videoHeading: string;
    notices: string[];
    // 👇 SEO 연관 검색어 및 태그 필드 추가
    seoTagHeading: string;
    seoKeywords: string[];
  }
> = {
  ko: {
    back: '← 목록으로',
    telLabel: '매장 문의 전화',
    callBtn: '전화 걸기',
    accessBadge: '● 선릉역 1번 출구 도보 5분',
    hoursBadge: '365일 24시간 연중무휴',
    priceSummaryLabel: '1인 1시간 기준 총액 (주대·TC·룸비 모두 포함)',
    priceRange: '27만 ~ 30만 원',
    earlySlotTitle: '초저녁 이벤트 (~21:00)',
    earlySlotPrice: '270,000원',
    earlySlotDesc: '주대 10만 + TC 12만 + 룸비 5만',
    allTimeTitle: '전 타임 기본 (24시간)',
    allTimePrice: '300,000원',
    allTimeDesc: '주대 13만 + TC 12만 + 룸비 5만',
    tableHeading: '인원별 정찰 요금표 (1시간 기준)',
    colGuests: '방문 인원',
    colEarly: '초저녁 (~21시)',
    colRegular: '전 타임 기본',
    rows: [
      { guests: '1인 (혼자 방문)', early: '270,000원', regular: '300,000원' },
      { guests: '2인 방문', early: '390,000원', regular: '420,000원' },
      { guests: '3인 방문', early: '510,000원', regular: '540,000원' },
      { guests: '4인 방문', early: '630,000원', regular: '660,000원' },
    ],
    tableNote: '* 기본 위스키 1병 + 과일 안주 + 맥주 무제한 제공 기준',
    customTableHeading: '요금 및 구성표',
    colCustomCat: '구분 / 위치',
    colCustomDetail: '상세 구성',
    colCustomPrice: '금액',
    stepsHeading: '이용 절차 안내',
    steps: [
      { step: '01', title: '예약 문의 (예약금 없음)', desc: '희망 시간, 인원수 전달 시 즉시 룸 상황 및 총액 확정' },
      { step: '02', title: '매장 도착 및 안내', desc: '선릉역 동산빌딩 지하 1층 도착 (발렛 또는 무료 픽업 가능)' },
      { step: '03', title: '독립 프라이빗 룸 배정', desc: '인원에 맞는 룸 안내 및 기본 주류 세팅' },
      { step: '04', title: '일괄 정산', desc: '사전 확정한 금액 기준으로 깔끔하게 정산 (법인/개인카드, 현금 가능)' },
    ],
    featuresHeading: '이용 전 체크할 강점',
    features: [
      { title: '사전 안내 시스템', desc: '예약·문의 단계에서 이용 조건과 예상 비용을 먼저 확인합니다.' },
      { title: '다양한 인원 대응', desc: '1인 이용, 커플/지인 모임, 단체 방문까지 폭넓게 수용합니다.' },
      { title: '쾌적한 현장 환경', desc: '깔끔한 시설 관리와 정돈된 공간으로 편안한 분위기를 유지합니다.' },
      { title: '간편한 방문·정산', desc: '명확한 이용 순서와 결제 안내로 처음 찾아오는 분도 쉽게 이용할 수 있습니다.' },
    ],
    mapHeading: '위치 안내 및 찾아오시는 길',
    mapDesc: '서울특별시 강남구 테헤란로70길 16, 동산빌딩 지하 1층 (선릉역 1번 출구 도보 5분)',
    openGoogleMaps: 'Google 지도에서 크게 보기 ↗',
    noticeHeading: '방문 전 필수 확인사항',
    videoHeading: '🎬 매장 홍보 영상 (음소거 자동 재생)',
    notices: [
      '신분증(주민등록증, 운전면허증, 외국인의 경우 여권) 지참 필수',
      '만 20세 이상만 입장 가능하며 만취 시 입장이 제한될 수 있습니다.',
      '차량 주차 시 발렛 요금 별도 부과됩니다.',
    ],
    seoTagHeading: '연관 검색 키워드',
    seoKeywords: [
      '한국 밤문화',
      '강남 KTV',
      '강남 가라오케',
      '한국 KTV',
      '한국 가라오케',
      '강남 밤문화',
      '선릉 가라오케',
      '강남 룸싸롱',
      '강남 정찰제 주대',
      '강남 하이퍼블릭',
      '서울 나이트라이프 예약',
    ],
  },
  ja: {
    back: '← 一覧へ戻る',
    telLabel: '店舗電話番号',
    callBtn: '電話する',
    accessBadge: '● 宣陵駅 1番出口 徒歩5分',
    hoursBadge: '年中無休・24時間営業',
    priceSummaryLabel: '1名1時間あたり総額（ボトル・TC・ルームチャージ込）',
    priceRange: '27万 〜 30万ウォン',
    earlySlotTitle: 'アーリータイム特典（〜21:00）',
    earlySlotPrice: '270,000ウォン',
    earlySlotDesc: 'ボトル10万 + TC12万 + ルーム5万',
    allTimeTitle: '通常タイム（24時間）',
    allTimePrice: '300,000ウォン',
    allTimeDesc: 'ボトル13万 + TC12万 + ルーム5万',
    tableHeading: '人数別 定額料金目安（1時間基準）',
    colGuests: 'ご利用人数',
    colEarly: '〜21:00 入店',
    colRegular: '通常タイム',
    rows: [
      { guests: '1名様', early: '270,000ウォン', regular: '300,000ウォン' },
      { guests: '2名様', early: '390,000ウォン', regular: '420,000ウォン' },
      { guests: '3名様', early: '510,000ウォン', regular: '540,000ウォン' },
      { guests: '4名様', early: '630,000ウォン', regular: '660,000ウォン' },
    ],
    tableNote: '※ 基本ウイスキー1本＋フルーツ盛り合わせ＋ビール飲み放題基準',
    customTableHeading: '料金・プラン案内',
    colCustomCat: '区分 / エリア',
    colCustomDetail: '詳細内容',
    colCustomPrice: '料金',
    stepsHeading: 'ご利用の流れ',
    steps: [
      { step: '01', title: 'お問い合わせ・空き確認（予約金なし）', desc: 'ご希望日時と人数をお知らせいただければ、空室状況と総額をご案内' },
      { step: '02', title: 'ご来店・ご案内', desc: '宣陵駅 東山ビル地下1階へ（バレーまたは無料送迎の利用可）' },
      { step: '03', title: '個室へご案内', desc: '人数に合わせたプライベートルームへご案内し、基本セットをご用意' },
      { step: '04', title: 'ご精算', desc: '事前確認した金額をベースに明朗会計（各種カード・現金対応）' },
    ],
    featuresHeading: 'ご利用前に押さえたい強み',
    features: [
      { title: '事前案内システム', desc: 'お問い合わせ・ご予約の段階で、利用条件と目安料金を事前に確認できます。' },
      { title: '幅広い人数に対応', desc: 'お一人様からご友人・カップル、グループ利用まで柔軟に対応します。' },
      { title: '清潔で整った店内環境', desc: '日々の設備管理と落ち着いた空間づくりで、快適に過ごせる環境を整えています。' },
      { title: 'わかりやすい来店・精算', desc: 'ご利用の流れと支払い案内が明確なので、初めての方でも安心です。' },
    ],
    mapHeading: 'アクセス案内・Googleマップ',
    mapDesc: 'ソウル特別市江南区テヘラン路70ギル16 東山ビル地下1階（宣陵駅1番出口徒歩5分）',
    openGoogleMaps: 'Googleマップでルート確認 ↗',
    noticeHeading: 'ご来店前の必須確認事項',
    videoHeading: '🎬 店舗プロモーション動画（ミュート自動再生）',
    notices: [
      '実物パスポート（韓国在住の方は身分証・運転免許証）を必ずご持参ください。',
      '満20歳以上のご入場となり、泥酔状態の場合は入店をお断りすることがあります。',
      'お車でお越しの際はバレー料金が別途発生します。',
    ],
    seoTagHeading: '関連キーワード (SEO Tags)',
    seoKeywords: [
      '韓国 夜遊び',
      'ソウル 夜遊び',
      '江南 夜遊び',
      '江南 KTV',
      '韓国 KTV',
      'ソウル KTV',
      '韓国 カラオケ',
      '江南 カラオケ',
      '韓国 ルームサロン',
      '韓国 夜遊び 料金',
      '韓国 夜遊び 予約',
      'ソウル ナイトライフ おすすめ',
      '韓国 KTV システム',
    ],
  },
  'zh-tw': {
    back: '← 返回列表',
    telLabel: '門市聯絡電話',
    callBtn: '撥打電話',
    accessBadge: '● 宣陵站 1號出口 步行約5分鐘',
    hoursBadge: '全年無休・24小時營業',
    priceSummaryLabel: '每人1小時參考總額（含酒水套餐、TC與包廂費）',
    priceRange: '27萬 〜 30萬韓元',
    earlySlotTitle: '早鳥時段優惠（21:00 前入場）',
    earlySlotPrice: '270,000 韓元',
    earlySlotDesc: '酒水10萬 + TC12萬 + 包廂5萬',
    allTimeTitle: '全時段標準方案（24小時）',
    allTimePrice: '300,000 韓元',
    allTimeDesc: '酒水13萬 + TC12萬 + 包廂5萬',
    tableHeading: '各人數定額消費參考（1小時基準）',
    colGuests: '到訪人數',
    colEarly: '21:00 前入場',
    colRegular: '全時段標準',
    rows: [
      { guests: '1 位', early: '270,000 韓元', regular: '300,000 韓元' },
      { guests: '2 位', early: '390,000 韓元', regular: '420,000 韓元' },
      { guests: '3 位', early: '510,000 韓元', regular: '540,000 韓元' },
      { guests: '4 位', early: '630,000 韓元', regular: '660,000 韓元' },
    ],
    tableNote: '＊ 以基本威士忌1瓶＋水果拼盤＋啤酒暢飲為基準',
    customTableHeading: '消費項目與收費表',
    colCustomCat: '類別 / 位置',
    colCustomDetail: '方案細項',
    colCustomPrice: '金額',
    stepsHeading: '消費與入場流程',
    steps: [
      { step: '01', title: '線上/電話諮詢（免訂金）', desc: '提供預計時間與人數，立即確認包廂空房與預算總額' },
      { step: '02', title: '抵達門市', desc: '前往宣陵站東山大樓地下1樓（可搭配代客泊車或免費接送）' },
      { step: '03', title: '安排獨立包廂', desc: '依人數安排合適包廂並備妥基本酒水' },
      { step: '04', title: '透明結帳', desc: '依事前確認金額結算，支援刷卡與韓幣現金' },
    ],
    featuresHeading: '到訪前可留意的優勢',
    features: [
      { title: '事前說明機制', desc: '在諮詢與預約階段即先確認使用規則與預算範圍，資訊清楚。' },
      { title: '多元人數彈性安排', desc: '無論單人造訪、親友同行或團體聚會，皆可依需求配置。' },
      { title: '整潔舒適的現場環境', desc: '維持良好的空間整潔與設施管理，提供自在的體驗氛圍。' },
      { title: '順暢的到店與結帳流程', desc: '動線與付款方式說明明確，首次前往也能輕鬆上手。' },
    ],
    mapHeading: '交通位置與 Google 地圖',
    mapDesc: '首爾特別市江南區德黑蘭路70街16號 東山大廈地下1樓（宣陵站1號出口步行5分鐘）',
    openGoogleMaps: '在 Google 地圖中開啟導航 ↗',
    noticeHeading: '入場前必讀注意事項',
    videoHeading: '🎬 門市介紹影片（靜音自動播放）',
    notices: [
      '外籍旅客請務必攜帶實體護照正本（當地居民請帶身分證或駕照）。',
      '須年滿20歲方可入場，若過度飲酒可能限制入內。',
      '開車前往需另付代客泊車（Valet）費用。',
    ],
    seoTagHeading: '相關搜尋標籤 (SEO Tags)',
    seoKeywords: [
      '韓國 夜生活',
      '首爾 夜生活',
      '江南 夜生活',
      '江南 KTV',
      '韓國 KTV',
      '首爾 KTV',
      '韓國 卡拉OK',
      '江南 卡拉OK',
      '韓國 商務KTV',
      '韓國 KTV 消費',
      '首爾 夜生活 推薦',
      '江南 KTV 預訂',
      '韓國 自由行 夜生活',
    ],
  },
  'zh-cn': {
    back: '← 返回列表',
    telLabel: '门店联系电话',
    callBtn: '拨打电话',
    accessBadge: '● 宣陵站 1号出口 步行约5分钟',
    hoursBadge: '全年无休・24小时营业',
    priceSummaryLabel: '每人1小时参考总额（含酒水、TC及包厢费）',
    priceRange: '27万 〜 30万韩元',
    earlySlotTitle: '早场优惠时段（21:00 前入场）',
    earlySlotPrice: '270,000 韩元',
    earlySlotDesc: '酒水10万 + TC12万 + 包厢5万',
    allTimeTitle: '全时段标准方案（24小时）',
    allTimePrice: '300,000 韩元',
    allTimeDesc: '酒水13万 + TC12万 + 包厢5万',
    tableHeading: '各人数明码标价参考（1小时基准）',
    colGuests: '到店人数',
    colEarly: '21:00 前入场',
    colRegular: '全时段标准',
    rows: [
      { guests: '1 人', early: '270,000 韩元', regular: '300,000 韩元' },
      { guests: '2 人', early: '390,000 韩元', regular: '420,000 韩元' },
      { guests: '3 人', early: '510,000 韩元', regular: '540,000 韩元' },
      { guests: '4 人', early: '630,000 韩元', regular: '660,000 韩元' },
    ],
    tableNote: '* 按基础威士忌1瓶＋果盘＋啤酒畅饮标准计算',
    customTableHeading: '消费项目与收费表',
    colCustomCat: '类别 / 位置',
    colCustomDetail: '套餐明细',
    colCustomPrice: '金额',
    stepsHeading: '到店消费流程',
    steps: [
      { step: '01', title: '提前咨询（无需订金）', desc: '告知预计到店时间与人数，即时确认包厢余量与总价' },
      { step: '02', title: '前往门店', desc: '抵达宣陵站东山大厦地下1层（可享代客泊车或免费接送）' },
      { step: '03', title: '入座独立包厢', desc: '按人数分配包厢并准备基础酒水服务' },
      { step: '04', title: '清晰结账', desc: '按提前确认金额结算，支持银行卡及韩元现金' },
    ],
    featuresHeading: '到店前可参考的核心优势',
    features: [
      { title: '提前沟通确认', desc: '在咨询与预约阶段先行核对规则与预算说明，减少沟通成本。' },
      { title: '适配多种到店规模', desc: '单人休闲、朋友结伴或商务团体均可灵活安排。' },
      { title: '整洁舒适的场地环境', desc: '注重日常维护与空间秩序，营造轻松舒适的到店体验。' },
      { title: '清晰的到店与结算指引', desc: '流程与支付说明直观，初次到访也能顺利体验。' },
    ],
    mapHeading: '交通位置与 Google 地图',
    mapDesc: '首尔特别市江南区德黑兰路70街16号 东山大厦地下1层（宣陵站1号出口步行5分钟）',
    openGoogleMaps: '在 Google 地图中查看导航 ↗',
    noticeHeading: '到店前必看须知',
    videoHeading: '🎬 门店介绍视频（静音自动播放）',
    notices: [
      '请务必携带有效护照原件（韩国本地客人请携带身份证或驾驶证）。',
      '仅限年满20周岁人士入场，醉酒过度可能被拒绝入内。',
      '自驾停车需另付代客泊车费用。',
    ],
    seoTagHeading: '相关搜索标签 (SEO Tags)',
    seoKeywords: [
      '韩国 夜生活',
      '首尔 夜生活',
      '江南 夜生活',
      '韩国 商务KTV',
      '江南 商务KTV',
      '首尔 商务KTV',
      '韩国 KTV 价格',
      '首尔 KTV 消费明细',
      '江南 KTV 订房',
      '韩国 娱乐会所',
    ],
  },
  en: {
    back: '← Back to List',
    telLabel: 'Venue Phone',
    callBtn: 'Call Now',
    accessBadge: '● 5-min walk from Seolleung Stn Exit 1',
    hoursBadge: 'Open 24/7 · 365 Days',
    priceSummaryLabel: 'Estimated total per person / 1 hr (bottle, TC & room included)',
    priceRange: '₩270,000 ~ ₩300,000',
    earlySlotTitle: 'Early Bird (~21:00)',
    earlySlotPrice: '₩270,000',
    earlySlotDesc: 'Bottle 100k + TC 120k + Room 50k',
    allTimeTitle: 'Standard Rate (24 Hours)',
    allTimePrice: '₩300,000',
    allTimeDesc: 'Bottle 130k + TC 120k + Room 50k',
    tableHeading: 'Transparent Rate Guide (1-Hour Basis)',
    colGuests: 'Guests',
    colEarly: 'Before 21:00',
    colRegular: 'Standard Rate',
    rows: [
      { guests: '1 Guest', early: '₩270,000', regular: '₩300,000' },
      { guests: '2 Guests', early: '₩390,000', regular: '₩420,000' },
      { guests: '3 Guests', early: '₩510,000', regular: '₩540,000' },
      { guests: '4 Guests', early: '₩630,000', regular: '₩660,000' },
    ],
    tableNote: '* Based on 1 standard whiskey bottle + fruit platter + unlimited beer',
    customTableHeading: 'Rates & Packages',
    colCustomCat: 'Category / Zone',
    colCustomDetail: 'Details',
    colCustomPrice: 'Price',
    stepsHeading: 'How It Works',
    steps: [
      { step: '01', title: 'Send Inquiry (No Deposit)', desc: 'Share your preferred time and guest count to check room availability and total price' },
      { step: '02', title: 'Arrive at the Venue', desc: 'Head to B1, Dongsan Building near Seolleung Station (valet or pickup available)' },
      { step: '03', title: 'Private Room & Setup', desc: 'Get seated in a private room matched to your group with initial service ready' },
      { step: '04', title: 'Settle Bill', desc: 'Pay the pre-confirmed amount cleanly by card or KRW cash' },
    ],
    featuresHeading: 'Key Strengths Before You Visit',
    features: [
      { title: 'Upfront Info & Guidance', desc: 'Key terms and estimated pricing are shared upfront during inquiry so expectations stay clear.' },
      { title: 'Flexible Group Sizes', desc: 'Accommodates solo visitors, duos, and larger groups comfortably.' },
      { title: 'Well-Kept Venue Environment', desc: 'Consistent space upkeep and organized layout support a smooth visit.' },
      { title: 'Straightforward Visit & Checkout', desc: 'Clear arrival steps and payment options make first-time visits easy to navigate.' },
    ],
    mapHeading: 'Location & Google Maps',
    mapDesc: 'B1, Dongsan Building, 16 Teheran-ro 70-gil, Gangnam-gu, Seoul (5-min walk from Seolleung Stn Exit 1)',
    openGoogleMaps: 'Open in Google Maps ↗',
    noticeHeading: 'Important Notes Before Visiting',
    videoHeading: '🎬 Venue Video (Muted Autoplay)',
    notices: [
      'A physical passport is required for entry (valid Korean ID or driver’s license for residents).',
      'Guests must be 20 or older; entry may be restricted if heavily intoxicated.',
      'Valet parking incurs a separate fee when arriving by car.',
    ],
    seoTagHeading: 'Related Topics & Keywords',
    seoKeywords: [
      'Seoul nightlife guide',
      'Gangnam nightlife',
      'Korea KTV lounge',
      'Gangnam KTV booking',
      'Seoul karaoke bar',
      'Gangnam club VIP table',
      'Gangnam KTV prices',
      'How to book Seoul KTV',
      'Best nightlife in Gangnam',
      'Korean hostess bar guide',
    ],
  },
};

export function generateStaticParams() {
  const params: { lang: string; slug: string }[] = [];
  for (const item of LANGS) {
    for (const slug of SLUGS) {
      params.push({ lang: item.code, slug });
    }
  }
  return params;
}

const BASE_URL = 'https://knights-korea.com';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const spot = await getSpotBySlug(slug, lang);

  if (!spot) return {};

  const spotAny = spot as any;
  const title = spot.title || `${spot.name} | Knights Korea`;
  const description = spot.desc || spotAny.description || '';
  const imageUrl = spotAny.imageUrl || spotAny.image_url;

  // 언어별 SEO 키워드 추출 (지정 언어가 없으면 한국어 기본값 사용)
  const copy = DETAIL_I18N[lang] || DETAIL_I18N.ko;
  const keywords = copy.seoKeywords || [];

  return {
    title,
    description,
    keywords, // 검색 로봇 수집용 메타 키워드 등록
    alternates: {
      canonical: `${BASE_URL}/${lang}/spots/${slug}`,
      languages: {
        ko: `${BASE_URL}/ko/spots/${slug}`,
        ja: `${BASE_URL}/ja/spots/${slug}`,
        'zh-TW': `${BASE_URL}/zh-tw/spots/${slug}`,
        'zh-CN': `${BASE_URL}/zh-cn/spots/${slug}`,
        en: `${BASE_URL}/en/spots/${slug}`,
        'x-default': `${BASE_URL}/en/spots/${slug}`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${BASE_URL}/${lang}/spots/${slug}`,
      siteName: 'Knights Korea',
      locale: lang,
      type: 'article',
      images: imageUrl ? [{ url: imageUrl }] : undefined,
    },
  };
}

async function SpotDetailContent({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  const spot = await getSpotBySlug(slug, lang);

  if (!spot) {
    notFound();
  }

  const copy = DETAIL_I18N[lang] || DETAIL_I18N.ko;
  const spotAny = spot as any;
  const categoryKey: string = spotAny.categoryKey || spotAny.category_key || '';
  const tableRows: { category: string; detail: string; price: string }[] = Array.isArray(spotAny.table_rows)
    ? spotAny.table_rows
    : [];
  const hasTableRows = tableRows.length > 0;
  const youtubeInfo = getYoutubeEmbedInfo(spotAny.videoUrl || spotAny.video_url);

  const masterPhone =
    spotAny.phone ||
    spotAny.spots?.phone ||
    spotAny.spot?.phone ||
    spotAny.phoneNumber ||
    spotAny.phone_number ||
    '';

  const officialPhone = masterPhone;
  const telHref = officialPhone ? `tel:${officialPhone.replace(/[^0-9+]/g, '')}` : '#';

  const isCustomFeatures = Array.isArray(spot.features) && spot.features.length > 0;

  const displayFeatures = isCustomFeatures
    ? spot.features!.map((raw) => {
        const sepMatch = raw.match(/^([^:|\-–—]+)[:|\-–—]\s*(.+)$/);
        if (sepMatch) {
          return {
            title: sepMatch[1].trim(),
            desc: sepMatch[2].trim(),
          };
        }
        return {
          title: '',
          desc: raw.trim(),
        };
      })
    : copy.features;

  const rawNotices =
    spotAny.notices ??
    spotAny.cautions ??
    spotAny.precautions ??
    spotAny.dress_code ??
    spotAny.dressCode ??
    null;

  const parsedNotices: string[] = Array.isArray(rawNotices)
    ? rawNotices.map((v: any) => String(v).trim()).filter(Boolean)
    : typeof rawNotices === 'string' && rawNotices.trim()
    ? rawNotices
        .split(/\r?\n/)
        .map((v) => v.trim())
        .filter(Boolean)
    : [];

  const displayNotices = parsedNotices.length > 0 ? parsedNotices : copy.notices;

  const kakaoValue =
    spotAny.kakao_id || spotAny.kakaoId || spotAny.spots?.kakao_id || '';
  const lineValue =
    spotAny.line_id || spotAny.lineId || spotAny.spots?.line_id || '';
  const wechatValue =
    spotAny.wechat_id || spotAny.wechatId || spotAny.spots?.wechat_id || '';
  const instagramValue =
    spotAny.instagram_id ||
    spotAny.instagramId ||
    spotAny.spots?.instagram_id ||
    'elite_gangnam';
  const whatsappValue =
    spotAny.whatsapp ||
    spotAny.whatsapp_id ||
    spotAny.whatsappId ||
    spotAny.spots?.whatsapp ||
    '';

  const mapAddressText = spot.location || copy.mapDesc;

  const rawKoLocation =
    spotAny.ko_location ||
    spotAny.koLocation ||
    spotAny.spots?.location ||
    (lang === 'ko' ? mapAddressText : '');

  const cleanedKoLocation = String(rawKoLocation || '')
    .replace(/\s*(지하\s*\d*층|\d+층|\d+호).*$/i, '')
    .trim();

  const koSpotName = spotAny.ko_name || spotAny.koName || spotAny.spots?.name || spot.name;

  const mapSearchQuery = encodeURIComponent(
    cleanedKoLocation || `${koSpotName} 서울`
  );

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
      {/* 상단 헤더 */}
      <header
        style={{
          maxWidth: '720px',
          margin: '0 auto',
          padding: '14px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #1e293b',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <a
          href={`/${lang}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '7px 14px',
            background: '#1e293b',
            border: '1px solid #334155',
            borderRadius: '8px',
            color: '#38bdf8',
            textDecoration: 'none',
            fontSize: '13px',
            fontWeight: 'bold',
          }}
        >
          {copy.back}
        </a>

        <div style={{ display: 'flex', gap: '6px', background: '#090d16', padding: '4px', borderRadius: '10px', border: '1px solid #1e293b' }}>
          {LANGS.map((item) => {
            const isActive = lang === item.code;
            return (
              <a
                key={item.code}
                href={`/${item.code}/spots/${slug}`}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  textDecoration: 'none',
                  fontWeight: isActive ? 'bold' : 'normal',
                  background: isActive ? '#38bdf8' : 'transparent',
                  color: isActive ? '#0f172a' : '#94a3b8',
                  transition: '0.15s ease',
                }}
              >
                {item.label}
              </a>
            );
          })}
        </div>
      </header>

      <main style={{ maxWidth: '720px', margin: '0 auto', padding: '24px 20px' }}>
        <SpotViewTracker spotSlug={slug} lang={lang} />

        {/* 1. 매장 대표 이미지 */}
        {spot.imageUrl && (
          <div
            style={{
              width: '100%',
              height: '260px',
              borderRadius: '16px',
              overflow: 'hidden',
              marginBottom: '20px',
              border: '1px solid #334155',
            }}
          >
            <img
              src={spot.imageUrl}
              alt={spot.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        )}

        {/* 상단 뱃지 & 매장 소개 */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', color: '#10b981', fontWeight: 'bold' }}>
            {spot.subway ? `● ${spot.subway}` : copy.accessBadge}
          </span>
          <span style={{ color: '#475569' }}>|</span>
          <span style={{ fontSize: '12px', color: '#94a3b8' }}>
            {copy.hoursBadge || spot.hours}
          </span>
        </div>

        <h1 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '12px' }}>
          {spot.name}
        </h1>

        <p style={{ fontSize: '15px', color: '#94a3b8', lineHeight: '1.6', marginBottom: '24px', whiteSpace: 'pre-line' }}>
          {spot.desc}
        </p>

        {/* 홍보 영상 영역 (쇼츠는 세로 9:16, 일반 영상은 가로 16:9 자동 적용) */}
        {youtubeInfo && (
          <div
            style={{
              background: '#1e293b',
              border: '1px solid #38bdf8',
              borderRadius: '14px',
              padding: '16px',
              marginBottom: '28px',
            }}
          >
            <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#38bdf8', marginBottom: '12px' }}>
              {copy.videoHeading}
            </div>
            <div
              style={{
                width: '100%',
                maxWidth: youtubeInfo.isShort ? '420px' : '100%',
                margin: '0 auto',
                borderRadius: '12px',
                overflow: 'hidden',
                background: '#000',
                border: '1px solid #334155',
              }}
            >
              <iframe
                src={youtubeInfo.embedUrl}
                title={`${spot.name} Promo Video`}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                style={{
                  width: '100%',
                  aspectRatio: youtubeInfo.isShort ? '9 / 16' : '16 / 9',
                  border: 0,
                  display: 'block',
                }}
              />
            </div>
          </div>
        )}

        {/* 2. 핵심 가격/이용 안내 배너 */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.1) 0%, rgba(15, 23, 42, 0.6) 100%)',
            border: '1px solid #38bdf8',
            borderRadius: '14px',
            padding: '16px 20px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
          }}
        >
          <span style={{ fontSize: '22px', lineHeight: '1.4' }}>✨</span>
          <div
            style={{
              fontSize: '15px',
              fontWeight: 'bold',
              color: '#38bdf8',
              lineHeight: '1.6',
              whiteSpace: 'pre-line',
            }}
          >
            {spotAny.price_guide || '추가금 제로! 아래 상세 요금표를 확인해 주세요.'}
          </div>
        </div>

        {/* 3. 맞춤 요금표 (클럽 / 마사지 / 기타) 또는 가라오케 기본 요금표 */}
        {hasTableRows ? (
          <div style={{ marginBottom: '28px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '14px' }}>
              {categoryKey === 'ktv' ? '🎤 ' : categoryKey === 'club' ? '🎧 ' : categoryKey === 'massage' ? '💆 ' : '📋 '}
              {spot.name} {copy.customTableHeading}
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: '#1e293b', color: '#94a3b8' }}>
                    <th style={{ padding: '10px', borderBottom: '1px solid #334155' }}>
                      {copy.colCustomCat}
                    </th>
                    <th style={{ padding: '10px', borderBottom: '1px solid #334155' }}>
                      {copy.colCustomDetail}
                    </th>
                    <th style={{ padding: '10px', borderBottom: '1px solid #334155' }}>
                      {copy.colCustomPrice}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row, idx) => (
                    <tr key={idx}>
                      <td style={{ padding: '12px 10px', borderBottom: '1px solid #1e293b', fontWeight: 'bold' }}>
                        {row.category}
                      </td>
                      <td style={{ padding: '12px 10px', borderBottom: '1px solid #1e293b', color: '#cbd5e1' }}>
                        {row.detail}
                      </td>
                      <td style={{ padding: '12px 10px', borderBottom: '1px solid #1e293b', color: '#10b981', fontWeight: 'bold' }}>
                        {row.price}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div style={{ marginBottom: '28px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '14px' }}>{copy.tableHeading}</h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: '#1e293b', color: '#94a3b8' }}>
                    <th style={{ padding: '10px', borderBottom: '1px solid #334155' }}>{copy.colGuests}</th>
                    <th style={{ padding: '10px', borderBottom: '1px solid #334155' }}>{copy.colEarly}</th>
                    <th style={{ padding: '10px', borderBottom: '1px solid #334155' }}>{copy.colRegular}</th>
                  </tr>
                </thead>
                <tbody>
                  {copy.rows.map((row, idx) => (
                    <tr key={idx}>
                      <td style={{ padding: '12px 10px', borderBottom: '1px solid #1e293b' }}>{row.guests}</td>
                      <td style={{ padding: '12px 10px', borderBottom: '1px solid #1e293b', color: '#38bdf8' }}>{row.early}</td>
                      <td style={{ padding: '12px 10px', borderBottom: '1px solid #1e293b', color: '#cbd5e1' }}>{row.regular}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ fontSize: '11px', color: '#64748b', marginTop: '6px' }}>{copy.tableNote}</div>
            </div>
          </div>
        )}

        {/* 4. 이용 절차 */}
        <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '14px' }}>{copy.stepsHeading}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '28px' }}>
          {copy.steps.map((item, idx) => (
            <div key={idx} style={{ background: '#1e293b', padding: '12px 16px', borderRadius: '10px', display: 'flex', gap: '14px', alignItems: 'center' }}>
              <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#38bdf8' }}>{item.step}</span>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 'bold' }}>{item.title}</div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>{item.desc}</div>
              </div>
            </div>
          ))}
        </div>

        {/* 5. 이용 전 체크할 강점 */}
        <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '14px' }}>{copy.featuresHeading}</h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: displayFeatures.length === 1 ? '1fr' : 'repeat(2, minmax(0, 1fr))',
            gap: '12px',
            marginBottom: '28px',
          }}
        >
          {displayFeatures.map((feat, idx) => (
            <div
              key={idx}
              style={{
                background: '#1e293b',
                padding: '16px',
                borderRadius: '12px',
                border: '1px solid #334155',
              }}
            >
              {feat.title && (
                <div
                  style={{
                    fontWeight: 'bold',
                    fontSize: '14px',
                    lineHeight: '1.5',
                    color: '#38bdf8',
                    marginBottom: feat.desc ? '6px' : '0',
                    whiteSpace: 'pre-line',
                  }}
                >
                  {feat.title}
                </div>
              )}
              {feat.desc && (
                <div
                  style={{
                    fontWeight: isCustomFeatures ? '600' : 'normal',
                    fontSize: '14px',
                    lineHeight: '1.5',
                    color: isCustomFeatures ? '#f8fafc' : '#cbd5e1',
                    whiteSpace: 'pre-line',
                  }}
                >
                  {feat.desc}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* 6. 위치 안내, 전화번호 및 구글 지도 */}
        <section style={{ marginBottom: '28px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '10px' }}>📍 {copy.mapHeading}</h2>

          <div
            style={{
              background: '#1e293b',
              border: '1px solid #334155',
              borderRadius: '12px',
              padding: '14px 16px',
              marginBottom: '12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ fontSize: '13px', color: '#e2e8f0' }}>{mapAddressText}</div>
              <div style={{ fontSize: '13px', color: '#94a3b8' }}>
                {copy.telLabel}: <strong style={{ color: '#38bdf8' }}>{officialPhone || '-'}</strong>
              </div>
            </div>

            {telHref !== '#' && (
              <a
                href={telHref}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  background: '#0284c7',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  textDecoration: 'none',
                }}
              >
                📞 {copy.callBtn}
              </a>
            )}
          </div>

          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '240px',
              borderRadius: '12px',
              overflow: 'hidden',
              border: '1px solid #334155',
              marginBottom: '8px',
            }}
          >
            <iframe
              title="Google Map"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              src={`https://maps.google.com/maps?q=${mapSearchQuery}&hl=ko&z=16&output=embed`}
            />
          </div>
          <div style={{ textAlign: 'right' }}>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${mapSearchQuery}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: '12px', color: '#38bdf8', textDecoration: 'none', fontWeight: 'bold' }}
            >
              {copy.openGoogleMaps}
            </a>
          </div>
        </section>

{/* 7. 방문 전 필수 확인사항 */}
        <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '12px', padding: '16px', marginBottom: '28px' }}>
          <div style={{ fontSize: '13px', fontWeight: 'bold', color: '#f87171', marginBottom: '6px' }}>
            ⚠️ {copy.noticeHeading}
          </div>
          <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '12px', color: '#cbd5e1', lineHeight: '1.6' }}>
            {displayNotices.map((n: string, idx: number) => (
              <li key={idx} style={{ whiteSpace: 'pre-line' }}>
                {n}
              </li>
            ))}
          </ul>
        </div>

        {/* 8. 연관 검색어 및 태그 (SEO & 유입 강화) */}
        <div
          style={{
            background: '#131d31',
            borderRadius: '12px',
            padding: '16px',
            border: '1px solid #1e293b',
            marginBottom: '28px',
          }}
        >
          <div
            style={{
              fontSize: '12px',
              fontWeight: 'bold',
              color: '#64748b',
              marginBottom: '10px',
              letterSpacing: '0.5px',
            }}
          >
            🏷️ {copy.seoTagHeading}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {copy.seoKeywords.map((kw, idx) => (
              <span
                key={idx}
                style={{
                  fontSize: '11px',
                  color: '#94a3b8',
                  background: '#1e293b',
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: '1px solid #334155',
                  lineHeight: '1.4',
                }}
              >
                #{kw}
              </span>
            ))}
          </div>
        </div>
      </main>

      {/* 하단 2버튼 */}
      <SpotContactBar
        lang={lang}
        spotSlug={slug}
        spotName={spot.name}
        kakaoLink={
          kakaoValue
            ? kakaoValue.startsWith('http')
              ? kakaoValue
              : `https://open.kakao.com/o/${String(kakaoValue).replace(/^@/, '')}`
            : 'https://open.kakao.com/'
        }
        lineLink={
          lineValue
            ? lineValue.startsWith('http')
              ? lineValue
              : `https://line.me/R/ti/p/~${String(lineValue).replace(/^@/, '')}`
            : 'https://line.me/R/'
        }
        wechatId={wechatValue || ''}
        whatsappLink={
          whatsappValue
            ? `https://wa.me/${String(whatsappValue).replace(/[^0-9]/g, '')}`
            : officialPhone
            ? `https://wa.me/82${officialPhone.replace(/[^0-9]/g, '').replace(/^0/, '')}`
            : 'https://wa.me/'
        }
        instagramId={instagramValue}
      />
    </div>
  );
}

export default function SpotDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div style={{ backgroundColor: '#0f172a', color: '#94a3b8', minHeight: '100vh', padding: '40px 20px', fontFamily: 'sans-serif' }}>
          Loading...
        </div>
      }
    >
      <SpotDetailContent params={params} />
    </Suspense>
  );
}