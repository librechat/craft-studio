import type { Locale } from './types';

export interface InfoHighlight {
  title: string;
  body: string;
}

export interface InfoSpecItem {
  label: string;
  value: string;
  note: string;
}

export interface InfoStepItem {
  title: string;
  body: string;
}

export interface InfoFaqItem {
  q: string;
  a: string;
}

export interface AboutPageContent {
  pageTitle: string;
  eyebrow: string;
  title: string;
  lead: string;
  ctaLabel: string;
  highlightsHeading: string;
  highlights: InfoHighlight[];
  specsHeading: string;
  specsIntro: string;
  specs: InfoSpecItem[];
  stepsHeading: string;
  steps: InfoStepItem[];
  faqHeading: string;
  faqs: InfoFaqItem[];
}

export interface PrivacySectionLink {
  label: string;
  href: string;
}

export interface PrivacySection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  links?: PrivacySectionLink[];
}

export interface PrivacyPageContent {
  pageTitle: string;
  eyebrow: string;
  title: string;
  updatedLabel: string;
  summaryCallout: string;
  sections: PrivacySection[];
}

export const ABOUT_PAGE_CONTENT: Record<Locale, AboutPageContent> = {
  'zh-TW': {
    pageTitle: '關於與使用指南｜MiruDeck',
    eyebrow: 'ABOUT & CRAFT GUIDE',
    title: '關於 MiruDeck｜推活 B8 硬卡套線上試妝與配色工作室',
    lead: 'MiruDeck 是專為推活與手作玩家打造的免費純前端 B8 硬卡套設計工具。下單買緞帶、蕾絲與貼鑽前，先用自己的偶像小卡在瀏覽器本機端完成吸色、60:30:10 應援配色、三層緞帶邊框試妝，並一鍵產出施工圖與 1:1 實體描圖底紙，大幅減少買錯色與貼歪的試錯成本。',
    ctaLabel: '立即開始試妝 B8 卡套',
    highlightsHeading: '四大核心功能',
    highlights: [
      {
        title: '100% 瀏覽器本機運算，絕不上傳小卡',
        body: '你上傳的偶像小卡、自定義去背配件與透明片，全程透過瀏覽器記憶體與本機 IndexedDB 運算，不經過任何雲端伺服器，徹底守護你的珍藏小卡與版權隱私。',
      },
      {
        title: '顯著性前景吸色 × OKLCH 60:30:10 應援配色',
        body: '自動扣除照片外圍背景並精準鎖定主角服裝與跳色，運用感知均勻的 OKLCH 色彩空間計算 5 套應援風格配方與 120 組靈感配色，同時以 CIEDE2000 對應實際手作材料色名。',
      },
      {
        title: '三層可組合緞帶邊框 × 6 款實物織紋花色',
        body: '自由開關底層寬版大蕾絲裙邊、中層單／雙層立體盒褶緞帶與最內圈細帶滾邊，並支援素色緞面、兩側滾金線、學院格紋、棋盤格、條紋與微透雪紡 6 種布料質感與 52 款向量配件。',
      },
      {
        title: '1080×1350 施工圖 ＋ A4 1:1 實體描圖輔助底紙',
        body: '除可匯出含色票與估算材料用量的社群施工圖外，還能產出 300 DPI A4 一紙雙用 PDF（左：對照成品圖，右：1:1 69×98mm 裁剪描圖底紙與 5cm 校準尺規），支援超商 ibon 或家用印表機列印。',
      },
    ],
    specsHeading: 'B8 硬卡套實體幾何與列印對位規格',
    specsIntro:
      '市面常見偶像小卡（如韓團專輯卡、拍立得、生寫真）多搭配 B8 規格硬卡套。MiruDeck 畫布與匯出皆嚴格鎖定以下實體比例：',
    specs: [
      {
        label: 'B8 硬卡套外框尺寸',
        value: '76 × 101 mm',
        note: '緞帶裙邊與打褶外框的主要黏貼基準範圍。',
      },
      {
        label: 'B8 內框可視與底紙裁剪線',
        value: '69 × 98 mm',
        note: 'A4 描圖底紙沿虛線剪下後，可直接塞入空卡套內部對位。',
      },
      {
        label: '中央臉部安全可視區',
        value: '約 65% 中央區',
        note: '可在畫布開啟「安全區」輔助線，避免蝴蝶結與大配件擋住推的臉。',
      },
      {
        label: 'A4 實體描圖底紙解析度',
        value: '300 DPI · 100% 原寸',
        note: '列印時務必選擇「實際大小 100%」，印出後可用紙上 5cm 尺規實測核對。',
      },
    ],
    stepsHeading: '四步驟完成你的專屬卡套施工配方',
    steps: [
      {
        title: '1. 上傳本機小卡並微調裁切',
        body: '點擊頂欄「上傳小卡」或將圖片拖進畫布（也可先用內建示範卡練習），在畫布內拖拉並縮放至最理想構圖。',
      },
      {
        title: '2. 挑選應援主色與 60:30:10 配色配方',
        body: '系統會自動擷取 3 組小卡重點色；於「整卡應援配方」挑選喜歡的主色與風格，或展開靈感配色庫尋找最合拍色票，再按「一鍵套色」。',
      },
      {
        title: '3. 組合三層邊框、花色、配件與透明片',
        body: '調整大蕾絲裙邊、單雙層緞帶與內圈細帶，從 52 款日系漫畫線稿配件中自由拖拉縮放旋轉，點畫布即可對單一零件換色或套用緞帶花色。',
      },
      {
        title: '4. 匯出施工圖、1:1 描圖底紙或分享配方連結',
        body: '從頂欄「匯出」下載高畫質 PNG 施工圖、列印 A4 1:1 描圖底紙輔助黏貼，或複製「同款配方網址（?r=）」分享給同好一鍵套用。',
      },
    ],
    faqHeading: '常見問題（FAQ）',
    faqs: [
      {
        q: '上傳的小卡照片會被存到伺服器或被別人看到嗎？',
        a: '完全不會。MiruDeck 沒有後端圖床或資料庫，小卡圖片只在你當下使用的瀏覽器本機端處理；即使你點選「複製配方連結」，網址也只記錄邊框、配件與色碼，絕不包含你的照片。',
      },
      {
        q: '為什麼印出來的 A4 描圖底紙尺寸稍微偏小？',
        a: '多數印表機與超商系統預設會勾選「符合紙張邊界（Fit to page）」導致縮小約 3%～5%。請務必改選「實際大小／100% 縮放」，並列印後用尺量測底紙頂部的 5cm 校準尺規確認精準度。',
      },
      {
        q: '緞帶材料清單估算的「碼數」或「公分」怎麼參考？',
        a: 'B8 外框周長約 35.4cm。若是購買平面素緞帶自己手工打盒褶，收縮倍率約 2.5 倍，建議準備 90～100cm（台灣緞帶店通常買 1 碼＝91.4cm 剛剛好）；若直接購買現成打褶緞帶，則約 55～65cm 即可。',
      },
      {
        q: '關閉分頁或重新整理後，排好的卡套會不見嗎？',
        a: '不會。MiruDeck 會將你的排版、色票以及本機上傳圖片自動暫存在你瀏覽器內的 IndexedDB／localStorage；想從頭重做時，只要點通知條上的「恢復全新預設」即可一次清空。',
      },
      {
        q: '發現 Bug 或想許願新的配件與版型，要怎麼回報？',
        a: '歡迎前往我們的 GitHub 專案頁提交 Issue 或建議，也歡迎分享你用 MiruDeck 做出來的成品卡套！',
      },
    ],
  },

  ja: {
    pageTitle: '使い方・サイト案内｜MiruDeck',
    eyebrow: 'ABOUT & CRAFT GUIDE',
    title: 'MiruDeck について｜B8 硬質ケースデコ配色＆配置シミュレーター',
    lead: 'MiruDeck は、推し活・トレカデコを楽しむ方のための無料ブラウザ専用 B8 硬質ケース設計ツールです。リボンやレース、センターパーツを購入する前に、手持ちのトレカ画像を使ってブラウザ内で完結する推し色抽出・60:30:10 配色シミュレーション・3層フリル枠の着せ替え・1:1 実寸配置ガイド台紙の書き出しができます。',
    ctaLabel: 'デコスタジオを開く',
    highlightsHeading: '主な機能',
    highlights: [
      {
        title: '100% ブラウザ内処理・画像アップロードなし',
        body: '読み込んだトレカ画像やカスタムパーツ、クリアシートはすべてお使いの端末ブラウザ内だけで処理されます。外部サーバーへ一切送信されないため、大切なトレカも安心して試せます。',
      },
      {
        title: '前景重視の推し色抽出 × OKLCH 60:30:10 配色',
        body: '背景色を自動で抑えて衣装やアクセントカラーを的確にピックアップ。知覚均等な OKLCH 空間で 5 つのスタイル配色と 120 種のカラーパレットを提案し、手芸資材に近い色名も表示します。',
      },
      {
        title: '3層カスタムリボン枠 × 6種の生地パターン',
        body: '土台ワイドレース・単層／2層フリルリボン・内枠の細リボン／レースを自由に組み合わせ可能。サテン無地、金縁ライン、タータンチェック、ギンガム、ストライプ、透けオーガンジーと 52 種のパーツに対応しています。',
      },
      {
        title: 'レシピ画像 PNG ＋ A4 1:1 実寸配置ガイド PDF',
        body: 'SNS 共有向けの 1080×1350 レシピ画像に加え、300 DPI の A4 印刷用 PDF（左：完成見本、右：69×98mm 実寸カット用配置台紙＆5cm 検尺スケール）を生成。ケースの中に差し込んで貼る位置を確認できます。',
      },
    ],
    specsHeading: 'B8 硬質ケースの実寸と印刷ガイド仕様',
    specsIntro:
      '一般的なトレカ・チェキに使われる B8 硬質ケースの寸法に合わせて、画面表示と印刷データを作成しています。',
    specs: [
      {
        label: 'B8 硬質ケース外寸',
        value: '76 × 101 mm',
        note: 'フリルリボンや土台レースを貼り付ける外周基準サイズです。',
      },
      {
        label: 'B8 内寸（台紙カット線）',
        value: '69 × 98 mm',
        note: 'A4 ガイドの点線に沿って切り抜き、空ケースへ差し込んで位置合わせに使えます。',
      },
      {
        label: '中央セーフゾーン',
        value: '中央 約 65%',
        note: 'キャンバスのセーフゾーン表示をオンにすると、推しの顔にパーツが重なるのを防げます。',
      },
      {
        label: 'A4 印刷ガイド解像度',
        value: '300 DPI・100% 原寸',
        note: '印刷時は必ず「実際のサイズ（100%）」を指定し、上部の 5cm 目盛りを定規で確認してください。',
      },
    ],
    stepsHeading: 'かんたん 4 ステップでレシピ作成',
    steps: [
      {
        title: '1. トレカ画像を読み込んで位置調整',
        body: '上部バーの「画像を選ぶ」から端末内の写真を選択（またはデモ画像で体験）し、ドラッグと拡大縮小でベストな構図に合わせます。',
      },
      {
        title: '2. 推し色と 60:30:10 配色を選ぶ',
        body: '自動抽出された 3 色からベースカラーを選び、5 種の配色スタイルや 120 種のカラーパレットから好みの組み合わせを選んで一括適用できます。',
      },
      {
        title: '3. 3層リボン枠・生地柄・パーツを自由に配置',
        body: '枠の構成や 6 種の生地柄を切り替え、52 種のパーツを直感的に配置。キャンバス上のパーツをタップすると、その場ですぐ色や柄を変更できます。',
      },
      {
        title: '4. レシピ画像・1:1 台紙 PDF・レシピ URL を書き出し',
        body: '「保存・共有」メニューから施工レシピ PNG、A4 1:1 実寸台紙 PDF をダウンロード、またはレシピ共有リンクで同じ配置を友達にシェアできます。',
      },
    ],
    faqHeading: 'よくある質問（FAQ）',
    faqs: [
      {
        q: '読み込んだトレカ写真はサーバーに保存されますか？',
        a: 'いいえ、一切アップロードされません。すべての画像処理はお使いのブラウザ内で完結します。レシピ共有リンク（?r=）にもパーツ配置と色コードのみが含まれ、写真は含まれません。',
      },
      {
        q: 'A4 配置ガイドを印刷したら少し小さく出てしまいました。',
        a: 'プリンターやコンビニプリントの「用紙に合わせる（縮小）」がオンになっていると 3〜5% ほど縮小されます。「実際のサイズ（倍率 100%・拡大縮小なし）」を選び、印刷後に紙面の 5cm スケールを定規で測ってご確認ください。',
      },
      {
        q: '材料リストにあるリボンの長さ（cm・1m 目安）はどう計算していますか？',
        a: 'B8 外周は約 35.4cm です。平リボンから自分でボックスプリーツを折る場合は約 2.5 倍の長さが必要なため 90〜100cm（1m 購入目安）、既製品のフリルリボンを使う場合は 55〜65cm が目安になります。',
      },
      {
        q: 'ページを閉じたり再読み込みするとデザインは消えますか？',
        a: '作業中の配置や配色、読み込んだ画像はブラウザ内のローカル領域（IndexedDB / localStorage）に自動保存されます。初期化したい場合はバナーの「初期状態に戻す」で一括削除できます。',
      },
      {
        q: '不具合報告やパーツ追加のリクエストはどこから送れますか？',
        a: 'GitHub リポジトリの Issues からお気軽にお知らせください。',
      },
    ],
  },

  ko: {
    pageTitle: '소개 및 사용 가이드｜MiruDeck',
    eyebrow: 'ABOUT & CRAFT GUIDE',
    title: 'MiruDeck 소개｜B8 탑로더 꾸미기 배색 & 도안 시뮬레이터',
    lead: 'MiruDeck은 덕질과 탑꾸(탑로더 꾸미기)를 즐기는 분들을 위한 무료 브라우저 전용 B8 탑로더 디자인 스튜디오입니다. 리본과 레이스, 센터파츠를 구매하기 전에 포토카드 이미지를 불러와 최애색 자동 추출, 60:30:10 배색 추천, 3단 리본 프레임 시뮬레이션, 1:1 A4 실물 배치 가이드 PDF 출력까지 한 번에 준비할 수 있습니다.',
    ctaLabel: '탑꾸 스튜디오 시작하기',
    highlightsHeading: '핵심 기능 4가지',
    highlights: [
      {
        title: '100% 브라우저 로컬 처리 · 사진 업로드 없음',
        body: '불러온 포토카드 사진과 커스텀 파츠, 투명 필름 이미지는 모두 사용자의 브라우저 메모리와 로컬 저장소(IndexedDB)에서만 처리되며 외부 서버로 절대 전송되지 않습니다.',
      },
      {
        title: '인물 중심 색상 추출 × OKLCH 60:30:10 배색 엔진',
        body: '배경 비중을 줄이고 의상과 포인트 컬러를 우선 추출한 뒤, 인지 균일 색공간(OKLCH)으로 5가지 스타일 배색과 120종 팔레트를 제안하고 실제 부자재 색명까지 매칭해 드립니다.',
      },
      {
        title: '3단 조합 리본 프레임 × 6종 원단 패턴',
        body: '바깥 와이드 레이스, 단층/2단 프릴 리본, 안쪽 마감 테두리를 자유롭게 조합하고 새틴 솔리드, 골드 라인, 체크, 깅엄, 스트라이프, 시스루 오간자 6종 질감과 52종 파츠를 배치할 수 있습니다.',
      },
      {
        title: '1080×1350 도안 카드 ＋ A4 1:1 실물 배치 가이드',
        body: '색상 코드와 예상 재료량이 담긴 도안 PNG는 물론, 300 DPI A4 인쇄용 PDF(좌측 완성 미리보기, 우측 69×98mm 실물 커팅 가이드 & 5cm 보정 눈금자)를 출력해 빈 탑로더에 끼워 정확하게 붙일 수 있습니다.',
      },
    ],
    specsHeading: 'B8 탑로더 실물 규격 및 인쇄 기준',
    specsIntro:
      '아이돌 포토카드와 폴라로이드에 가장 많이 쓰이는 B8 탑로더 규격에 맞춰 캔버스와 인쇄 가이드를 설계했습니다.',
    specs: [
      {
        label: 'B8 탑로더 외경',
        value: '76 × 101 mm',
        note: '프릴 리본과 외곽 레이스를 부착하는 기준 영역입니다.',
      },
      {
        label: 'B8 내경 (가이드 커팅선)',
        value: '69 × 98 mm',
        note: 'A4 가이드를 점선 따라 오려 빈 탑로더 안쪽에 넣고 위치를 맞출 수 있습니다.',
      },
      {
        label: '중앙 얼굴 안전 영역',
        value: '중앙 약 65%',
        note: '안전 영역 가이드를 켜면 리본이나 큰 파츠가 최애 얼굴을 가리지 않도록 조절할 수 있습니다.',
      },
      {
        label: 'A4 실물 가이드 해상도',
        value: '300 DPI · 실제 크기 100%',
        note: '인쇄 시 반드시 "실제 크기(100%)"로 출력하고 상단 5cm 눈금자를 자로 확인해 주세요.',
      },
    ],
    stepsHeading: '4단계로 완성하는 나만의 탑꾸 도안',
    steps: [
      {
        title: '1. 포토카드 불러오기 및 구도 맞추기',
        body: '상단 바의 사진 업로드 버튼으로 기기 속 포토카드를 불러온 뒤(데모 카드로 바로 체험 가능) 캔버스에서 드래그와 확대로 구도를 맞춥니다.',
      },
      {
        title: '2. 최애색과 60:30:10 배색 선택하기',
        body: '자동 추출된 3가지 핵심 색상 중 원하는 색을 고르고, 5종 스타일 배색이나 120종 추천 팔레트에서 마음에 드는 조합을 선택해 한 번에 적용하세요.',
      },
      {
        title: '3. 3단 프레임, 원단 패턴, 파츠 꾸미기',
        body: '프레임 구성과 6종 리본 패턴을 조합하고 52종 파츠를 자유롭게 배치하세요. 캔버스의 파츠를 탭하면 바로 개별 색상과 패턴을 바꿀 수 있습니다.',
      },
      {
        title: '4. 도안 PNG, 1:1 A4 가이드 또는 레시피 링크 공유',
        body: '내보내기 메뉴에서 도안 이미지와 A4 실물 가이드를 저장하거나, 같은 구성을 불러올 수 있는 레시피 링크(?r=)를 복사해 친구와 공유해 보세요.',
      },
    ],
    faqHeading: '자주 묻는 질문 (FAQ)',
    faqs: [
      {
        q: '불러온 포토카드 사진이 서버에 저장되거나 공개되나요?',
        a: '전혀 그렇지 않습니다. MiruDeck에는 이미지 서버가 없으며 모든 작업이 사용자 브라우저 내부에서만 실행됩니다. 레시피 링크(?r=)에도 파츠 배치와 색상 코드만 담기며 사진은 절대 포함되지 않습니다.',
      },
      {
        q: 'A4 실물 가이드를 인쇄했는데 실제 탑로더보다 조금 작게 나왔어요.',
        a: '프린터 기본 설정이 "용지에 맞추기"로 되어 있으면 3~5% 정도 축소될 수 있습니다. 인쇄 옵션에서 반드시 "실제 크기(100%)"를 선택하고 출력 후 상단 5cm 보정 눈금자를 자로 확인해 주세요.',
      },
      {
        q: '재료 목록에 표시된 리본 길이(cm / 1마)는 어떤 기준인가요?',
        a: 'B8 외곽 둘레는 약 35.4cm입니다. 일반 리본을 직접 주름잡아 붙이면 약 2.5배가 필요해 90~100cm(1마 또는 1m 구매 권장), 기성 프릴 리본을 사용한다면 55~65cm 정도면 충분합니다.',
      },
      {
        q: '새로고침하거나 창을 닫으면 작업하던 도안이 사라지나요?',
        a: '작업 중인 배치, 배색, 로컬 이미지는 브라우저 내부(IndexedDB / localStorage)에 자동 임시 저장됩니다. 처음부터 다시 시작하고 싶을 때는 상단 알림의 기본값 복원 버튼으로 한 번에 비울 수 있습니다.',
      },
      {
        q: '버그 제보나 새로운 파츠 제안은 어디에 남기면 되나요?',
        a: 'GitHub 프로젝트 저장소의 Issues 페이지에 편하게 의견을 남겨 주세요.',
      },
    ],
  },

  en: {
    pageTitle: 'About & Craft Guide｜MiruDeck',
    eyebrow: 'ABOUT & CRAFT GUIDE',
    title: 'About MiruDeck — B8 Toploader Deco Palette & 1:1 Placement Studio',
    lead: 'MiruDeck is a free, browser-based B8 toploader deco planner built for K-pop photocard and anime craft makers. Before buying ribbons, lace trims, and center charms, preview your actual photocard locally with automatic bias-color OKLCH palettes, customizable 3-layer ribbon frames, and 1:1 printable A4 placement guides.',
    ctaLabel: 'Open Deco Studio',
    highlightsHeading: 'Key Features',
    highlights: [
      {
        title: '100% Local Processing — Zero Photo Uploads',
        body: 'Your photocard images, custom transparent charms, and overlays stay strictly inside your browser memory and local IndexedDB storage. Nothing is ever uploaded to any external server.',
      },
      {
        title: 'Foreground Bias-Color Extraction × OKLCH 60:30:10 Engine',
        body: 'Background-aware clustering isolates outfit and accent colors from your photocard, then generates 5 harmonizing OKLCH 60:30:10 recipes plus 120 curated palettes mapped to real craft-material color names.',
      },
      {
        title: '3-Layer Ribbon Frame Builder × 6 Fabric Textures',
        body: 'Mix and match wide outer ruffle lace, single or dual pleated ribbons, and inner satin or slim lace trims across 6 vector textures (solid, gold edge, plaid, gingham, stripe, sheer organdy) and 52 charms.',
      },
      {
        title: '1080×1350 Design Card PNG + 1:1 A4 Placement Guide PDF',
        body: 'Export a social-ready design sheet with hex codes and yardage estimates, or print a 300 DPI A4 side-by-side PDF with a true-size 69×98 mm cutout guide and 5 cm ruler that slips right inside an empty B8 toploader.',
      },
    ],
    specsHeading: 'B8 Toploader Physical Dimensions & Print Specs',
    specsIntro:
      'Standard photocard toploaders follow B8 dimensions. Both the interactive canvas and printable placement guide lock accurately to these measurements:',
    specs: [
      {
        label: 'B8 Outer Frame Size',
        value: '76 × 101 mm',
        note: 'Primary gluing footprint for pleated ribbon and lace borders.',
      },
      {
        label: 'B8 Inner Window / Cutout Line',
        value: '69 × 98 mm',
        note: 'Cut along the dashed A4 guide line and slip it inside an empty toploader while crafting.',
      },
      {
        label: 'Center Face Safe Zone',
        value: '~65% Center Area',
        note: 'Toggle the Safe Zone guide on canvas to keep bows and charms from covering your bias.',
      },
      {
        label: 'A4 Placement Guide Resolution',
        value: '300 DPI · 100% Scale',
        note: 'Always print at "Actual Size (100%)" and verify accuracy using the built-in 5 cm calibration ruler.',
      },
    ],
    stepsHeading: 'Plan Your Toploader in 4 Simple Steps',
    steps: [
      {
        title: '1. Load Your Photocard Locally',
        body: 'Click "Upload Card" in the top bar (or drag and drop onto the canvas), then pan and zoom inside the B8 window until your crop looks just right.',
      },
      {
        title: '2. Pick Your Bias Color & 60:30:10 Recipe',
        body: 'Choose one of the 3 auto-extracted card swatches or a custom hex, select a palette style or curated mood inspiration, and apply the full color harmony in one click.',
      },
      {
        title: '3. Customize 3-Layer Borders, Fabrics & Charms',
        body: 'Combine lace skirts, single or double pleated ribbons, inner trim, overlays, and 52 charms. Tap any piece on the canvas to recolor it or change its ribbon fabric pattern.',
      },
      {
        title: '4. Export Design Card, 1:1 A4 Guide, or Recipe Link',
        body: 'Open the Export menu to save a 1080×1350 PNG recipe card, download a 1:1 A4 placement PDF, or share a lightweight recipe URL (?r=) without exposing your photo.',
      },
    ],
    faqHeading: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'Are my uploaded photocards stored on any server?',
        a: 'No. MiruDeck is a pure static web app with zero backend image storage. Your photos never leave your browser, and shared recipe links (?r=) encode only frame settings, charm coordinates, and hex colors.',
      },
      {
        q: 'Why did my A4 placement guide print slightly smaller than my B8 toploader?',
        a: 'Many printers default to "Fit to Page" or "Shrink to Printable Area", which reduces scale by 3–5%. Switch your print dialog to "Actual Size / 100% Scale" and double-check the printed 5 cm calibration ruler.',
      },
      {
        q: 'How are ribbon yardage and cm estimates calculated?',
        a: 'A B8 outer perimeter measures roughly 35.4 cm. Hand-folding box pleats takes about 2.5× length (~95 cm, or 1 yd), while pre-pleated ruffled ribbon only needs ~55–65 cm.',
      },
      {
        q: 'Will I lose my layout if I refresh the browser?',
        a: 'Your active layout, swatches, and locally loaded images are automatically saved in your browser IndexedDB and localStorage. Use "Reset Default" anytime to wipe local data cleanly.',
      },
      {
        q: 'How can I report a bug or request new charms and carrier sizes?',
        a: 'Feel free to open an issue on our GitHub repository with feedback, bug reports, or charm ideas.',
      },
    ],
  },
};

export const PRIVACY_PAGE_CONTENT: Record<Locale, PrivacyPageContent> = {
  'zh-TW': {
    pageTitle: '隱私權政策｜MiruDeck',
    eyebrow: 'PRIVACY & COOKIE POLICY',
    title: '隱私權政策與廣告 Cookie 聲明',
    updatedLabel: '最後更新日期：2026 年 12 月 30 日',
    summaryCallout:
      '核心承諾：MiruDeck 為純前端靜態網頁工具，你上傳的小卡照片、自定義配件與透明片全程僅於你的瀏覽器本機端處理，絕不上傳、不儲存、也不傳輸至任何伺服器。',
    sections: [
      {
        id: 'local-processing',
        title: '1. 本機圖片運算與零上傳原則',
        paragraphs: [
          '當你在 MiruDeck 上傳偶像小卡照片、自定義去背配件或全版透明片時，系統僅使用瀏覽器原生的 File API、URL.createObjectURL 與 Canvas 2D 在你的裝置本機進行取色、預覽與匯出合成。',
          '本站不設立任何後端圖片伺服器或會員帳號系統，因此我們無法、也不會存取、檢視、備份或蒐集你所上傳的任何個人圖片檔案。',
        ],
      },
      {
        id: 'local-storage',
        title: '2. 瀏覽器本機暫存（localStorage 與 IndexedDB）',
        paragraphs: [
          '為了避免重新整理或切換分頁時遺失辛苦排好的卡套與語系偏好，MiruDeck 會將以下資料僅儲存在你目前使用的瀏覽器本機空間：',
        ],
        bullets: [
          '介面語系偏好（localStorage）與卡套排版配方、色票設定。',
          '本機上傳之暫存小卡、自定義配件與透明片圖檔（IndexedDB，僅保留於你的裝置內）。',
          '你隨時可透過頁面上方的「恢復全新預設」按鈕，或使用瀏覽器「清除網站資料」功能一次完整移除所有本機暫存。',
        ],
      },
      {
        id: 'recipe-urls',
        title: '3. 配方分享連結（URL 參數）',
        paragraphs: [
          '當你主動點選「複製配方連結」或開啟「分享內文帶入同款配方網址」時，系統會將卡套風格、邊框組合、色碼與內建配件位置編碼於網址參數（?r=v1_...）中。',
          '該網址完全不包含你的小卡照片、自定義上傳圖片或任何個人身分資訊。',
        ],
      },
      {
        id: 'adsense-cookies',
        title: '4. Google AdSense 廣告與第三方 Cookie 聲明',
        paragraphs: [
          '為維持免費工具營運與網域主機開銷，本站可能於工作室非操作安全區（如桌機版頁尾下方或指南頁面）展示由 Google AdSense 提供的廣告。',
          '包含 Google 在內的第三方廣告供應商會使用 Cookie（例如 DoubleClick Cookie），根據使用者先前造訪本站或其他網站的紀錄來放送相關廣告。Google 使用廣告 Cookie，可讓 Google 及其合作夥伴依據使用者造訪本站及網際網路上其他網站的紀錄放送個人化廣告。',
          '你隨時可以前往 Google 廣告設定頁面停用個人化廣告，或透過業界共通退訂頁面管理第三方廣告 Cookie：',
        ],
        links: [
          {
            label: 'Google 廣告設定（管理或停用個人化廣告）',
            href: 'https://adssettings.google.com/',
          },
          {
            label: 'Google 廣告技術與 Cookie 說明',
            href: 'https://policies.google.com/technologies/ads',
          },
          {
            label: 'AboutAds.info（第三方廣告 Cookie 退出工具）',
            href: 'https://optout.aboutads.info/',
          },
        ],
      },
      {
        id: 'affiliate',
        title: '5. 外部材料連結與聯盟行銷揭露',
        paragraphs: [
          '本站於未來版本可能於材料建議區塊提供手作材料與工具的外部電商聯盟分潤連結（如蝦皮、Amazon、樂天等）。當你透過這些連結前往電商平台消費時，本站可能獲得微薄佣金以支持免費工具持續維護，且不會增加你的任何購買價格。點擊外部連結後，該電商平台之隱私權與交易規範將依各平台政策為準。',
        ],
      },
      {
        id: 'contact',
        title: '6. 版權聲明、政策修訂與聯絡方式',
        paragraphs: [
          '使用者上傳至本機瀏覽器預覽的小卡圖片、角色與素材之智慧財產權均歸原權利人所有，請僅於合法個人同人創作與手作參考範圍內使用。',
          '本政策可能配合功能更新或法規需求適時修訂並公布於本頁。若對隱私權或網站運作有任何疑問，歡迎透過 GitHub 專案頁與我們聯繫：',
        ],
        links: [
          {
            label: 'MiruDeck GitHub 專案回饋區（Issues）',
            href: 'https://github.com/librechat/craft-studio/issues',
          },
        ],
      },
    ],
  },

  ja: {
    pageTitle: 'プライバシーポリシー｜MiruDeck',
    eyebrow: 'PRIVACY & COOKIE POLICY',
    title: 'プライバシーポリシー・広告配信について',
    updatedLabel: '最終更新日：2026年12月30日',
    summaryCallout:
      '大切な約束：MiruDeck はブラウザ完結型の静的ツールです。読み込んだトレカ画像・カスタムパーツ・クリアシートはすべて端末内のみで処理され、外部サーバーへ送信・保存されることは一切ありません。',
    sections: [
      {
        id: 'local-processing',
        title: '1. 画像のローカル処理（サーバー送信なし）',
        paragraphs: [
          'MiruDeck で読み込んだトレカ写真、カスタムパーツ画像、クリアシートは、お使いのブラウザ標準の File API・URL.createObjectURL・Canvas 2D のみを用いて端末内で色抽出・プレビュー・画像書き出しを行います。',
          '当サイトには画像保存サーバーやアカウント機能がないため、運営者がユーザーの画像データを閲覧・収集・保存することは技術的にも行いません。',
        ],
      },
      {
        id: 'local-storage',
        title: '2. ブラウザ内一時保存（localStorage / IndexedDB）',
        paragraphs: [
          '再読み込み時に作業中のレイアウトや言語設定が失われないよう、以下の情報をお使いのブラウザ内ローカル領域にのみ保存します。',
        ],
        bullets: [
          '表示言語の設定（localStorage）およびパーツ配置・配色レシピ。',
          '端末から読み込んだ作業中の画像データ（IndexedDB・端末外へは送信されません）。',
          '画面上部の「初期状態に戻す」ボタン、またはブラウザのサイトデータ削除からいつでも一括消去できます。',
        ],
      },
      {
        id: 'recipe-urls',
        title: '3. レシピ共有リンク（URL パラメーター）',
        paragraphs: [
          'レシピ共有リンク（?r=v1_...）には、枠の構成・カラーコード・標準パーツの配置情報のみがエンコードされます。読み込んだトレカ画像や個人を特定する情報は一切含まれません。',
        ],
      },
      {
        id: 'adsense-cookies',
        title: '4. Google AdSense 広告および Cookie について',
        paragraphs: [
          '当サイトでは無料ツールの運営・維持のため、PC 版フッター下部や案内ページなど操作を妨げない領域に第三者配信の広告サービス（Google AdSense）を掲載する場合があります。',
          'Google などの第三者広告配信事業者は、ユーザーの興味に応じた広告を表示するために Cookie を使用することがあります。Cookie を使用することで、当サイトや他サイトへの過去のアクセス情報に基づきパーソナライズ広告が配信される場合があります。',
          'パーソナライズ広告は Google の広告設定ページからいつでも無効にできます。また、第三者配信事業者の Cookie 利用については以下のページで管理できます。',
        ],
        links: [
          {
            label: 'Google 広告設定（パーソナライズ広告の無効化）',
            href: 'https://adssettings.google.com/',
          },
          {
            label: 'Google ポリシーと規約（広告と Cookie）',
            href: 'https://policies.google.com/technologies/ads',
          },
          {
            label: 'AboutAds.info（第三者広告 Cookie オプトアウト）',
            href: 'https://optout.aboutads.info/',
          },
        ],
      },
      {
        id: 'affiliate',
        title: '5. アフィリエイトリンク（外部ショップ紹介）について',
        paragraphs: [
          '今後のアップデートにより、手芸資材や道具の紹介欄に Amazon・楽天等のアフィリエイトリンクを掲載する場合があります。リンク経由で商品を購入されても追加費用は発生せず、発生した紹介料は無料ツールの開発・維持費に充てられます。外部サイトでの購入や個人情報管理は各サイトの規約に従います。',
        ],
      },
      {
        id: 'contact',
        title: '6. 著作権・免責事項およびお問い合わせ',
        paragraphs: [
          'ユーザーがご自身のブラウザ内でプレビューに使用する画像・キャラクター等の権利は各権利者に帰属します。個人で楽しむハンドメイド設計の範囲内でご利用ください。',
          '本ポリシーは必要に応じて改定され、本ページに掲載された時点で効力を生じます。お問い合わせや不具合報告は GitHub Issues よりご連絡ください。',
        ],
        links: [
          {
            label: 'MiruDeck GitHub Issues（お問い合わせ・ご要望）',
            href: 'https://github.com/librechat/craft-studio/issues',
          },
        ],
      },
    ],
  },

  ko: {
    pageTitle: '개인정보 처리방침｜MiruDeck',
    eyebrow: 'PRIVACY & COOKIE POLICY',
    title: '개인정보 처리방침 및 광고 쿠키 안내',
    updatedLabel: '최종 업데이트: 2026년 12월 30일',
    summaryCallout:
      '핵심 약속: MiruDeck은 순수 브라우저 기반 정적 웹 도구입니다. 사용자가 불러온 포토카드 사진, 커스텀 파츠, 투명 필름은 모두 사용자 기기의 브라우저 내부에서만 처리되며 외부 서버로 절대 업로드되거나 저장되지 않습니다.',
    sections: [
      {
        id: 'local-processing',
        title: '1. 로컬 이미지 처리 및 무업로드 원칙',
        paragraphs: [
          'MiruDeck에서 포토카드 사진이나 커스텀 파츠, 투명 필름 이미지를 선택하면 브라우저 기본 File API, URL.createObjectURL, Canvas 2D만 사용하여 기기 내부에서 색상 추출과 미리보기, 이미지 내보내기를 수행합니다.',
          '본 사이트는 별도의 백엔드 이미지 서버나 회원 계정을 운영하지 않으므로 사용자의 이미지 파일을 열람하거나 수집, 보관하지 않습니다.',
        ],
      },
      {
        id: 'local-storage',
        title: '2. 브라우저 로컬 임시 저장 (localStorage 및 IndexedDB)',
        paragraphs: [
          '새로고침이나 탭 이동 시 작업 중인 탑꾸 배치와 언어 설정이 사라지지 않도록 아래 정보만 사용자의 브라우저 내부 공간에 저장합니다.',
        ],
        bullets: [
          '인터페이스 언어 설정(localStorage), 프레임 구성 및 배색 레시피.',
          '작업 편의를 위한 로컬 임시 이미지(IndexedDB, 외부 전송 없음).',
          '상단 배너의 기본값 복원 버튼이나 브라우저 사이트 데이터 삭제 기능을 통해 언제든 한 번에 삭제할 수 있습니다.',
        ],
      },
      {
        id: 'recipe-urls',
        title: '3. 레시피 공유 링크 (URL 파라미터)',
        paragraphs: [
          '레시피 링크 복사 시 생성되는 주소(?r=v1_...)에는 프레임 스타일, 색상 코드, 기본 파츠 좌표만 포함되며 사용자가 불러온 사진이나 개인정보는 절대 포함되지 않습니다.',
        ],
      },
      {
        id: 'adsense-cookies',
        title: '4. Google AdSense 광고 및 쿠키 안내',
        paragraphs: [
          '무료 도구 운영과 도메인 유지 비용을 충당하기 위해 데스크톱 하단이나 안내 페이지 등 작업 화면을 방해하지 않는 영역에 Google AdSense 광고가 표시될 수 있습니다.',
          'Google을 포함한 제3자 광고 공급업체는 사용자의 본 사이트 및 다른 웹사이트 방문 기록을 바탕으로 맞춤형 광고를 제공하기 위해 쿠키(DoubleClick 쿠키 등)를 사용할 수 있습니다.',
          '사용자는 언제든지 Google 광고 설정에서 맞춤형 광고를 해제하거나 아래 페이지를 통해 제3자 광고 쿠키 사용을 관리할 수 있습니다.',
        ],
        links: [
          {
            label: 'Google 광고 설정 (맞춤형 광고 해제)',
            href: 'https://adssettings.google.com/',
          },
          {
            label: 'Google 광고 기술 및 쿠키 정책',
            href: 'https://policies.google.com/technologies/ads',
          },
          {
            label: 'AboutAds.info (제3자 광고 쿠키 거부 도구)',
            href: 'https://optout.aboutads.info/',
          },
        ],
      },
      {
        id: 'affiliate',
        title: '5. 외부 재료 쇼핑몰 및 제휴 링크 고지',
        paragraphs: [
          '향후 업데이트를 통해 추천 재료 및 공예 도구 안내 영역에 쿠팡 파트너스, Amazon 등 외부 제휴 링크가 포함될 수 있습니다. 해당 링크를 통해 구매 시 사용자에게 추가 비용은 발생하지 않으며, 소정의 수수료는 무료 도구 유지에 사용됩니다. 외부 사이트에서의 거래 및 개인정보 처리는 각 플랫폼의 정책을 따릅니다.',
        ],
      },
      {
        id: 'contact',
        title: '6. 저작권 안내, 방침 변경 및 문의',
        paragraphs: [
          '사용자가 로컬 미리보기에 사용하는 포토카드 및 캐릭터 이미지의 저작권은 각 원저작권자에게 있으며, 개인 취미 및 수공예 참고 목적 범위 내에서 이용해 주세요.',
          '본 방침은 서비스 변경에 따라 업데이트될 수 있으며, 문의 사항이나 오류 제보는 아래 GitHub 저장소를 통해 전달해 주실 수 있습니다.',
        ],
        links: [
          {
            label: 'MiruDeck GitHub Issues (문의 및 피드백)',
            href: 'https://github.com/librechat/craft-studio/issues',
          },
        ],
      },
    ],
  },

  en: {
    pageTitle: 'Privacy Policy｜MiruDeck',
    eyebrow: 'PRIVACY & COOKIE POLICY',
    title: 'Privacy Policy & Advertising Disclosure',
    updatedLabel: 'Last Updated: December 30, 2026',
    summaryCallout:
      'Core Guarantee: MiruDeck is a 100% client-side static web tool. Any photocard, custom charm, or clear overlay you load is processed solely inside your own browser and is never uploaded to or stored on any external server.',
    sections: [
      {
        id: 'local-processing',
        title: '1. 100% Local Image Processing (Zero Uploads)',
        paragraphs: [
          'When you select a photocard, custom transparent charm, or overlay in MiruDeck, color extraction, live preview rendering, PNG export, and 1:1 A4 PDF creation run exclusively inside your browser using standard Web APIs (File API, URL.createObjectURL, and Canvas 2D).',
          'We do not operate a backend image server or user account database, and we never view, collect, transmit, or retain your uploaded images.',
        ],
      },
      {
        id: 'local-storage',
        title: '2. Browser Local Storage (localStorage & IndexedDB)',
        paragraphs: [
          'To keep your active layout and language preference intact across browser reloads, MiruDeck stores working state strictly on your own device:',
        ],
        bullets: [
          'Interface language preference (localStorage) and current frame/palette recipe settings.',
          'Temporarily cached local photocard, custom charm, and overlay files (IndexedDB, kept strictly on your device).',
          'You can wipe all locally saved data at any time using the "Reset Default" button in the studio banner or via your browser site-data settings.',
        ],
      },
      {
        id: 'recipe-urls',
        title: '3. Shareable Recipe Links (?r= Parameters)',
        paragraphs: [
          'When you copy a recipe link (?r=v1_...), only frame options, hex colors, and built-in charm placement coordinates are encoded into the URL. Your photocard image, custom uploaded graphics, and personal data are never included.',
        ],
      },
      {
        id: 'adsense-cookies',
        title: '4. Google AdSense & Third-Party Advertising Cookies',
        paragraphs: [
          'To keep MiruDeck free to use and cover domain hosting costs, non-intrusive ads served by Google AdSense may appear in safe areas outside the active editing canvas (such as the desktop footer area and informational guide pages).',
          'Third-party vendors, including Google, use cookies (such as the DoubleClick cookie) to serve ads based on a user’s prior visits to this website or other websites. Google’s use of advertising cookies enables it and its partners to serve ads to users based on their visit to MiruDeck and/or other sites on the Internet.',
          'You may opt out of personalized advertising at any time through Google Ads Settings or manage third-party advertising cookies via industry opt-out tools:',
        ],
        links: [
          {
            label: 'Google Ads Settings (Opt out of personalized ads)',
            href: 'https://adssettings.google.com/',
          },
          {
            label: 'How Google uses cookies in advertising',
            href: 'https://policies.google.com/technologies/ads',
          },
          {
            label: 'AboutAds.info (Third-party ad cookie opt-out)',
            href: 'https://optout.aboutads.info/',
          },
        ],
      },
      {
        id: 'affiliate',
        title: '5. Affiliate Links Disclosure',
        paragraphs: [
          'Future versions of MiruDeck may include affiliate links to craft supply marketplaces (such as Amazon, Shopee, Rakuten, or Coupang) in material recommendation panels. Qualifying purchases made through these links may earn a small commission at no extra cost to you, helping support free tool maintenance. External retailers are governed by their own privacy policies.',
        ],
      },
      {
        id: 'contact',
        title: '6. Intellectual Property, Updates & Contact',
        paragraphs: [
          'All copyrights to photocards, artwork, or characters previewed locally remain with their respective owners. Please use MiruDeck strictly for personal DIY craft planning.',
          'This policy may be updated periodically as features evolve. For privacy inquiries, feedback, or bug reports, please reach out via our GitHub repository:',
        ],
        links: [
          {
            label: 'MiruDeck GitHub Issues (Feedback & Contact)',
            href: 'https://github.com/librechat/craft-studio/issues',
          },
        ],
      },
    ],
  },
};

export function getAboutPageContent(locale: Locale): AboutPageContent {
  return ABOUT_PAGE_CONTENT[locale] ?? ABOUT_PAGE_CONTENT['zh-TW'];
}

export function getPrivacyPageContent(locale: Locale): PrivacyPageContent {
  return PRIVACY_PAGE_CONTENT[locale] ?? PRIVACY_PAGE_CONTENT['zh-TW'];
}
