import type { Locale } from './types';

export interface InfoStepItem {
  title: string;
  body: string;
}

export interface InfoFaqItem {
  q: string;
  a: string;
  bullets?: string[];
}

export interface AboutPageContent {
  pageTitle: string;
  eyebrow: string;
  title: string;
  lead: string;
  ctaLabel: string;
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
    eyebrow: 'ABOUT & GUIDE',
    title: '關於 MiruDeck｜推活 B8 硬卡套線上試妝工作室',
    lead: 'MiruDeck 是一款免費的 B8 硬卡套線上試妝與配色工具。買緞帶與貼鑽前，先用自己的小卡在瀏覽器本機完成試色、排版，並直接輸出精簡設計圖與附材料步驟的 1:1 描圖底紙，減少買錯顏色或貼歪的困擾。',
    ctaLabel: '立即開始試妝 B8 卡套',
    stepsHeading: '四步驟完成你的卡套配方',
    steps: [
      {
        title: '1. 上傳小卡',
        body: '點頂欄「上傳小卡」或將圖片拖進畫布（也可先用示範小卡練習），拖拉並縮放照片對準理想位置。',
      },
      {
        title: '2. 挑選配色',
        body: '上傳後會自動抓出 3 個小卡重點色並切換至調色盤；選好喜歡的主色與風格配方（或展開靈感配色庫），一鍵套用整張卡套。',
      },
      {
        title: '3. 選擇邊框與配件',
        body: '自由搭配三層緞帶蕾絲邊框與 6 款布料花色，加入各式蝴蝶結、寶石扣、鍊條、貼紙或透明片；點畫布上的零件即可單獨改色。',
      },
      {
        title: '4. 匯出與分享',
        body: '從頂欄「匯出」下載精簡設計圖分享社群，或輸出含材料清單、開工步驟與找材料入口的 A4 1:1 描圖底紙（支援 PDF / PNG），也能複製同款配方連結。',
      },
    ],
    faqHeading: '常見問題（FAQ）',
    faqs: [
      {
        q: 'MiruDeck 有哪些主要特色？',
        a: '專為手作卡套設計的四大貼心功能：',
        bullets: [
          '100% 瀏覽器本機處理，小卡照片絕不上傳到伺服器。',
          '自動從小卡抓出應援重點色，提供多款風格配方、靈感色票與對應手作材料色名。',
          '支援三層可組合緞帶蕾絲邊框、6 種布料花色、52 款向量配件與卡套內透明片。',
          '一鍵匯出精簡設計圖，以及彙整色碼、材料清單、開工步驟與 1:1 裁剪線的 A4 描圖底紙（PDF / PNG）。',
        ],
      },
      {
        q: '支援什麼尺寸的卡套？A4 描圖底紙怎麼印才不會縮水？',
        a: '本工具對應市面上最常見的標準 B8 硬卡套，列印底紙時請留意以下重點：',
        bullets: [
          '適用規格：B8 硬卡套（外框 76×101mm、內框裁剪線 69×98mm、中央 65% 臉部安全區）。',
          '列印設定：無論家用印表機或 7-11 ibon，請務必選擇「**實際大小 100%**」（取消符合紙張邊界縮放）。',
          '實測核對：印出後可用尺量測紙張上方的 5cm 校準尺規，剪下後塞進空硬卡套就能照著標記點黏貼。',
        ],
      },
      {
        q: '上傳的小卡照片會存到伺服器，或跟著配方連結分享出去嗎？',
        a: '完全不會。所有圖片都在你自己的瀏覽器裡處理；分享的配方連結也只會記錄配色、邊框與內建配件排版，**完全不包含**你的小卡照片與自訂上傳圖片。',
      },
      {
        q: '材料清單估算的緞帶長度怎麼參考？',
        a: 'B8 外框周長約 35.4cm：若買平面素緞帶自己手工折褶，建議準備 90～100cm（台灣緞帶店通常買 1 碼＝91.4cm 剛剛好）；若直接買現成打褶緞帶，約 55～65cm 即可。',
      },
      {
        q: '關閉分頁或重新整理後，排好的卡套會不見嗎？',
        a: '不會。MiruDeck 會自動保存在你的瀏覽器暫存裡，下次打開可接著編輯；想從頭重做時，點上方通知條的「恢復全新預設」就能一次清空。',
      },
    ],
  },

  ja: {
    pageTitle: '使い方・サイト案内｜MiruDeck',
    eyebrow: 'ABOUT & GUIDE',
    title: 'MiruDeck について｜B8 硬質ケースデコ試作スタジオ',
    lead: 'MiruDeck は無料のブラウザ専用 B8 硬質ケースデコ設計ツールです。リボンやパーツを買う前に、手持ちのトレカで配色やレイアウトをブラウザ内で試し、レシピ画像や 1:1 実寸台紙を書き出せます。',
    ctaLabel: 'デコスタジオを開く',
    stepsHeading: 'かんたん 4 ステップ',
    steps: [
      {
        title: '1. トレカ画像を選ぶ',
        body: '上部バーの「画像を選ぶ」またはドラッグ＆ドロップで写真を読み込み（デモ画像でも体験可）、位置と倍率を整えます。',
      },
      {
        title: '2. 配色を選ぶ',
        body: '読み込みと同時に推し色を 3 色自動抽出してパレットを表示。好みのスタイル配色やカラーパレットを選んで一括適用できます。',
      },
      {
        title: '3. 枠とパーツをカスタマイズ',
        body: '3 層リボン＆レース枠や 6 種の生地柄を組み合わせ、リボン・センターパーツ・チェーン・クリアシートを自由に配置。タップで個別変更できます。',
      },
      {
        title: '4. 保存・印刷・シェア',
        body: '「保存・共有」からレシピ PNG 画像や A4 1:1 実寸台紙 PDF を書き出したり、レシピ URL で同じ配置を友達に共有できます。',
      },
    ],
    faqHeading: 'よくある質問（FAQ）',
    faqs: [
      {
        q: 'MiruDeck でできることは？',
        a: '硬質ケースデコ作りに役立つ主な機能は以下のとおりです：',
        bullets: [
          '100% ブラウザ内完結。トレカ写真は外部サーバーへ一切送信されません。',
          'トレカから自動で推し色を抽出し、複数の配色スタイル・120 種のカラーパレット・手芸資材色名を提案します。',
          '3 層カスタムリボン枠・6 種の生地柄・52 種の収録パーツ・ケース内クリアシートに対応しています。',
          'SNS 向けレシピ画像 PNG と、切り抜いてケースに挟める 1:1 実寸配置台紙 PDF を書き出せます。',
        ],
      },
      {
        q: '対応ケースサイズと、A4 配置台紙を原寸で印刷するコツは？',
        a: '市販の標準 B8 硬質ケースに合わせて設計しています。印刷時は下記をご確認ください：',
        bullets: [
          '対応サイズ：B8 硬質ケース（外寸 76×101mm・内寸カット線 69×98mm・中央 65% セーフゾーン）。',
          '印刷設定：家庭用プリンター・コンビニプリントともに「**実際のサイズ（100%・拡大縮小なし）**」を選択してください。',
          '確認方法：印刷後に上部の 5cm 目盛りを定規で確認し、点線で切って空ケースに差し込むと正確に貼れます。',
        ],
      },
      {
        q: '写真データはサーバーに保存されたり、共有リンクに含まれたりしますか？',
        a: '一切ありません。画像はお使いのブラウザ内でのみ処理され、レシピ共有リンクにも配色・枠・収録パーツ配置だけが記録され、トレカ写真やカスタム画像は**一切含まれません**。',
      },
      {
        q: '材料リストのリボン長さはどう計算していますか？',
        a: 'B8 外周は約 35.4cm です。平リボンから手折りでフリルを作る場合は 90〜100cm（1m 購入目安）、既製品のフリルリボンを使う場合は 55〜65cm が目安です。',
      },
      {
        q: 'ページを閉じたり再読み込みするとデザインは消えますか？',
        a: '作業中の配置や画像はブラウザ内に自動一時保存されます。最初からやり直したい場合は、上部バナーの「初期状態に戻す」で一括削除できます。',
      },
    ],
  },

  ko: {
    pageTitle: '소개 및 사용 가이드｜MiruDeck',
    eyebrow: 'ABOUT & GUIDE',
    title: 'MiruDeck 소개｜B8 탑로더 꾸미기 배색 & 도안 스튜디오',
    lead: 'MiruDeck은 무료 브라우저 전용 B8 탑로더 꾸미기 디자인 도구입니다. 리본과 파츠를 사기 전에 내 포토카드로 배색과 배치를 미리 맞춰 보고, 도안 이미지와 1:1 실물 가이드를 바로 출력할 수 있습니다.',
    ctaLabel: '탑꾸 스튜디오 시작하기',
    stepsHeading: '4단계로 완성하는 탑꾸 도안',
    steps: [
      {
        title: '1. 포토카드 업로드',
        body: '상단 바의 업로드 버튼을 누르거나 이미지를 캔버스로 끌어다 놓고(샘플 포카로도 체험 가능), 드래그와 확대로 구도를 맞춥니다.',
      },
      {
        title: '2. 배색 선택',
        body: '업로드하면 핵심 색 3가지를 자동 추출하고 배색 패널로 바로 이동해요. 마음에 드는 스타일 배색이나 추천 팔레트를 한 번에 적용하세요.',
      },
      {
        title: '3. 테두리와 파츠 꾸미기',
        body: '3단 리본·레이스 테두리와 6종 원단 패턴을 조합하고, 다양한 리본·센터파츠·체인·투명 필름을 배치하세요. 캔버스에서 탭하면 개별 색상을 바꿀 수 있어요.',
      },
      {
        title: '4. 내보내기 및 공유',
        body: '상단 "내보내기"에서 도안 PNG나 A4 1:1 실물 가이드를 저장하거나, 같은 구성을 불러오는 레시피 링크를 복사해 공유할 수 있습니다.',
      },
    ],
    faqHeading: '자주 묻는 질문 (FAQ)',
    faqs: [
      {
        q: 'MiruDeck의 주요 기능은 무엇인가요?',
        a: '탑꾸 준비에 꼭 필요한 기능을 한곳에 모았습니다:',
        bullets: [
          '100% 브라우저 로컬 처리로 포토카드 사진이 외부 서버로 절대 전송되지 않습니다.',
          '사진에서 최애색을 자동 추출해 다양한 스타일 배색, 120종 팔레트, 부자재 색명을 제안합니다.',
          '3단 조합 리본 테두리, 6종 원단 패턴, 52종 기본 파츠와 내부 투명 필름을 자유롭게 조합할 수 있습니다.',
          '재료 목록이 담긴 도안 PNG와 빈 탑로더에 끼워 쓰는 1:1 A4 실물 가이드를 바로 출력할 수 있습니다.',
        ],
      },
      {
        q: '지원 탑로더 규격과 A4 1:1 가이드 인쇄 팁은 무엇인가요?',
        a: '표준 B8 탑로더 규격에 맞춰 제작되며, 인쇄 시 아래 사항만 확인해 주세요:',
        bullets: [
          '지원 규격: B8 탑로더 (외경 76×101mm, 내경 커팅선 69×98mm, 중앙 65% 얼굴 안전 영역).',
          '인쇄 옵션: "용지에 맞추기"를 끄고 반드시 "**실제 크기(100%)**"로 인쇄하세요.',
          '확인 방법: 출력 후 상단 5cm 눈금자를 자로 확인한 뒤 점선을 따라 오려 빈 탑로더 안에 끼워 사용하세요.',
        ],
      },
      {
        q: '불러온 사진이 서버에 저장되거나 공유 링크에 포함되나요?',
        a: '전혀 아닙니다. 모든 이미지는 내 브라우저 안에서만 처리되며, 공유 링크에는 배색·테두리·기본 파츠 배치만 담기고 포토카드 사진과 커스텀 이미지는 **절대 포함되지 않습니다**.',
      },
      {
        q: '재료 목록의 리본 길이는 어떤 기준인가요?',
        a: 'B8 외곽 둘레는 약 35.4cm입니다. 일반 리본을 직접 주름잡으면 90~100cm(1마 또는 1m 권장), 기성 프릴 리본은 55~65cm 정도면 충분합니다.',
      },
      {
        q: '새로고침하거나 창을 닫으면 작업하던 도안이 사라지나요?',
        a: '브라우저 임시 저장 공간에 자동으로 보관됩니다. 처음부터 다시 시작하고 싶을 때는 상단 알림의 기본값 복원 버튼으로 한 번에 비울 수 있습니다.',
      },
    ],
  },

  en: {
    pageTitle: 'About & Guide｜MiruDeck',
    eyebrow: 'ABOUT & GUIDE',
    title: 'About MiruDeck — B8 Toploader Deco Planner',
    lead: 'MiruDeck is a free, browser-based B8 toploader deco studio. Preview color palettes, 3-layer ribbon frames, and charms with your own photocard locally—then export a design sheet or 1:1 printable placement guide before you craft.',
    ctaLabel: 'Open Deco Studio',
    stepsHeading: 'Plan Your Toploader in 4 Simple Steps',
    steps: [
      {
        title: '1. Upload Your Photocard',
        body: 'Click "Upload Card" in the top bar or drag an image onto the canvas (or try the demo card), then drag and zoom to frame it.',
      },
      {
        title: '2. Pick Your Palette',
        body: 'MiruDeck pulls 3 key colors from your card and opens the Palette tab automatically—choose a style recipe or curated palette and apply it in one click.',
      },
      {
        title: '3. Customize Frame & Charms',
        body: 'Combine 3-layer ribbon and lace borders across 6 fabric textures, then arrange bows, center gems, chains, stickers, and overlays. Tap any item to recolor it.',
      },
      {
        title: '4. Export & Share',
        body: 'Use "Export" to save a PNG design card, download a 1:1 A4 placement guide PDF, or copy a recipe link to share with friends.',
      },
    ],
    faqHeading: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'What can MiruDeck do?',
        a: 'Everything you need to plan a toploader before gluing:',
        bullets: [
          '100% local in your browser—your photocard images are never uploaded to any server.',
          'Auto-extracts key bias colors with multiple harmonizing styles, 120 curated palettes, and craft color names.',
          'Customizable 3-layer ribbon & lace frames, 6 fabric patterns, 52 built-in charms, and clear overlays.',
          'One-click PNG design sheets with material estimates plus a printable 1:1 A4 placement cutout guide.',
        ],
      },
      {
        q: 'What toploader size is supported, and how should I print the 1:1 A4 guide?',
        a: 'Built for standard B8 toploaders. Keep these quick print tips in mind:',
        bullets: [
          'B8 dimensions: 76×101 mm outer frame, 69×98 mm inner cutout line, and a 65% center face safe zone.',
          'Print scale: Disable "Fit to Page" and choose "**Actual Size (100%)**" in your printer settings.',
          'Verify: Measure the printed 5 cm ruler, cut along the dashed line, and slip it inside an empty toploader as your gluing guide.',
        ],
      },
      {
        q: 'Are my photos saved on a server or included in shared recipe links?',
        a: 'Never. Everything runs locally in your browser, and shared recipe links only save colors, frame settings, and built-in charms—your photocard and custom images are **never included**.',
      },
      {
        q: 'How are ribbon yardage and cm estimates calculated?',
        a: 'A B8 outer perimeter is ~35.4 cm. Hand-pleating flat ribbon takes ~90–100 cm (~1 yd), while pre-pleated ruffled ribbon takes ~55–65 cm.',
      },
      {
        q: 'Will I lose my layout if I refresh the browser?',
        a: 'Your layout and local images are saved automatically in temporary browser storage. Click "Reset Default" anytime to clear everything cleanly.',
      },
    ],
  },
};

export const PRIVACY_PAGE_CONTENT: Record<Locale, PrivacyPageContent> = {
  'zh-TW': {
    pageTitle: '隱私權政策｜MiruDeck',
    eyebrow: 'PRIVACY POLICY',
    title: '隱私權政策',
    updatedLabel: '最後更新日期：2026 年 12 月 31 日',
    summaryCallout:
      '核心承諾：MiruDeck 為純前端靜態網頁工具，你上傳的小卡照片、自定義配件與透明片全程僅於你的瀏覽器本機端處理，絕不上傳、不儲存、也不傳輸至任何伺服器。',
    sections: [
      {
        id: 'local-processing',
        title: '1. 本機圖片運算與零上傳原則',
        paragraphs: [
          '當你在 MiruDeck 上傳偶像小卡照片、自定義去背配件或全版透明片時，系統僅使用瀏覽器內建的圖片處理功能，在你的裝置本機進行取色、預覽與匯出合成。',
          '本站不設立任何後端圖片伺服器或會員帳號系統，因此我們無法、也不會存取、檢視、備份或蒐集你所上傳的任何個人圖片檔案。',
        ],
      },
      {
        id: 'local-storage',
        title: '2. 瀏覽器暫存資料',
        paragraphs: [
          '為了避免重新整理或切換分頁時遺失辛苦排好的卡套與語系偏好，MiruDeck 會將以下資料僅保存在你目前使用的瀏覽器暫存空間：',
        ],
        bullets: [
          '介面語系偏好與卡套排版配方、色票設定。',
          '本機上傳之暫存小卡、自定義配件與透明片圖檔（僅保留於你的裝置內）。',
          '你隨時可透過頁面上方的「恢復全新預設」按鈕，或使用瀏覽器「清除網站資料」功能一次完整移除所有暫存資料。',
        ],
      },
      {
        id: 'recipe-urls',
        title: '3. 配方分享連結',
        paragraphs: [
          '當你主動點選「複製配方連結」或開啟「分享內文帶入同款配方網址」時，系統只會將卡套風格、邊框組合、色碼與內建配件位置寫入分享連結中。',
          '該分享連結**完全不包含**你的小卡照片、自定義上傳圖片或任何個人身分資訊。',
        ],
      },
      {
        id: 'adsense-cookies',
        title: '4. Cookie 與第三方服務',
        paragraphs: [
          '本站可能使用第三方服務（包含 Google AdSense）協助提供網站內容。包含 Google 在內的第三方供應商可能會使用 Cookie（例如 DoubleClick Cookie），依據使用者先前造訪本站或其他網站的紀錄顯示相關資訊。',
          'Google 使用廣告 Cookie，可讓 Google 及其合作夥伴依據使用者造訪本站及網際網路上其他網站的紀錄放送個人化廣告。你隨時可以透過以下官方頁面停用個人化廣告或管理第三方 Cookie：',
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
        id: 'contact',
        title: '5. 外部連結、版權聲明與聯絡方式',
        paragraphs: [
          '本站頁面可能包含指向外部網站與手作材料賣場的連結（其中部分可能為合作夥伴或聯盟連結，購買價格不變）；點擊離開本站後，該網站之隱私權規範與內容將依各網站政策為準。',
          '使用者上傳至本機瀏覽器預覽的小卡圖片、角色與素材之智慧財產權均歸原權利人所有，請僅於合法個人手作參考範圍內使用。',
          '本政策可能配合功能更新或法規需求適時修訂並公布於本頁。若對資料處理或網站運作有任何疑問，歡迎透過 GitHub 專案頁與我們聯繫：',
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
    eyebrow: 'PRIVACY POLICY',
    title: 'プライバシーポリシー',
    updatedLabel: '最終更新日：2026年12月31日',
    summaryCallout:
      '大切な約束：MiruDeck はブラウザ完結型の静的ツールです。読み込んだトレカ画像・カスタムパーツ・クリアシートはすべて端末内のみで処理され、外部サーバーへ送信・保存されることは一切ありません。',
    sections: [
      {
        id: 'local-processing',
        title: '1. 画像のローカル処理（サーバー送信なし）',
        paragraphs: [
          'MiruDeck で読み込んだトレカ写真、カスタムパーツ画像、クリアシートは、お使いのブラウザ標準の画像処理機能のみを用いて端末内で色抽出・プレビュー・画像書き出しを行います。',
          '当サイトには画像保存サーバーやアカウント機能がないため、運営者がユーザーの画像データを閲覧・収集・保存することは技術的にも行いません。',
        ],
      },
      {
        id: 'local-storage',
        title: '2. ブラウザ内の一時保存',
        paragraphs: [
          '再読み込み時に作業中のレイアウトや言語設定が失われないよう、以下の情報をお使いのブラウザ内にのみ一時保存します。',
        ],
        bullets: [
          '表示言語の設定およびパーツ配置・配色レシピ。',
          '端末から読み込んだ作業中の画像データ（端末外へは送信されません）。',
          '画面上部の「初期状態に戻す」ボタン、またはブラウザのサイトデータ削除からいつでも一括消去できます。',
        ],
      },
      {
        id: 'recipe-urls',
        title: '3. レシピ共有リンク',
        paragraphs: [
          'レシピ共有リンクには、枠の構成・カラーコード・収録パーツの配置情報のみが記録されます。',
          '読み込んだトレカ画像・カスタム画像・個人を特定する情報は**一切含まれません**。',
        ],
      },
      {
        id: 'adsense-cookies',
        title: '4. Cookie および第三者配信サービスについて',
        paragraphs: [
          '当サイトでは、第三者配信サービス（Google AdSense を含む）を利用する場合があります。Google などの第三者配信事業者は、当サイトや他サイトへの過去のアクセス情報に基づき関連性の高い情報を表示するため、Cookie を使用することがあります。',
          'Google による広告 Cookie の利用により、Google およびそのパートナーはアクセス情報に基づいてパーソナライズ広告を配信する場合があります。パーソナライズ広告の無効化や Cookie の管理は以下の公式ページからいつでも行えます。',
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
        id: 'contact',
        title: '5. 外部リンク・著作権およびお問い合わせ',
        paragraphs: [
          '当サイトから外部サイトや手芸資材ショップ（一部にPR・提携リンクを含む場合がありますが、購入価格は変わりません）へ移動された場合、移動先サイトで提供される情報やプライバシー管理については各サイトのポリシーに従います。',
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
    eyebrow: 'PRIVACY POLICY',
    title: '개인정보 처리방침',
    updatedLabel: '최종 업데이트: 2026년 12월 31일',
    summaryCallout:
      '핵심 약속: MiruDeck은 순수 브라우저 기반 정적 웹 도구입니다. 사용자가 불러온 포토카드 사진, 커스텀 파츠, 투명 필름은 모두 사용자 기기의 브라우저 내부에서만 처리되며 외부 서버로 절대 업로드되거나 저장되지 않습니다.',
    sections: [
      {
        id: 'local-processing',
        title: '1. 로컬 이미지 처리 및 무업로드 원칙',
        paragraphs: [
          'MiruDeck에서 포토카드 사진이나 커스텀 파츠, 투명 필름 이미지를 선택하면 브라우저 기본 이미지 처리 기능만 사용하여 기기 내부에서 색상 추출과 미리보기, 이미지 내보내기를 수행합니다.',
          '본 사이트는 별도의 백엔드 이미지 서버나 회원 계정을 운영하지 않으므로 사용자의 이미지 파일을 열람하거나 수집, 보관하지 않습니다.',
        ],
      },
      {
        id: 'local-storage',
        title: '2. 브라우저 임시 저장',
        paragraphs: [
          '새로고침이나 탭 이동 시 작업 중인 탑꾸 배치와 언어 설정이 사라지지 않도록 아래 정보만 사용자의 브라우저 내부 공간에 임시 저장합니다.',
        ],
        bullets: [
          '인터페이스 언어 설정, 프레임 구성 및 배색 레시피.',
          '작업 편의를 위한 로컬 임시 이미지(외부 전송 없음).',
          '상단 배너의 기본값 복원 버튼이나 브라우저 사이트 데이터 삭제 기능을 통해 언제든 한 번에 삭제할 수 있습니다.',
        ],
      },
      {
        id: 'recipe-urls',
        title: '3. 레시피 공유 링크',
        paragraphs: [
          '레시피 링크 복사 시 생성되는 주소에는 프레임 스타일, 색상 코드, 기본 파츠 좌표만 기록됩니다.',
          '사용자가 불러온 사진이나 커스텀 이미지, 개인정보는 **절대 포함되지 않습니다**.',
        ],
      },
      {
        id: 'adsense-cookies',
        title: '4. 쿠키 및 제3자 서비스 안내',
        paragraphs: [
          '본 사이트는 Google AdSense를 포함한 제3자 서비스를 이용할 수 있습니다. Google 등 제3자 공급업체는 사용자의 본 사이트 및 다른 웹사이트 방문 기록을 바탕으로 관련 정보를 표시하기 위해 쿠키(DoubleClick 쿠키 등)를 사용할 수 있습니다.',
          '사용자는 언제든지 아래 공식 페이지를 통해 맞춤형 광고를 해제하거나 제3자 쿠키 설정을 관리할 수 있습니다.',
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
        id: 'contact',
        title: '5. 외부 링크, 저작권 및 문의',
        paragraphs: [
          '본 사이트에 포함된 외부 링크 및 재료 쇼핑몰 링크(일부 제휴 링크가 포함될 수 있으며 구매 가격은 동일합니다)를 통해 다른 웹사이트로 이동하는 경우, 해당 사이트의 개인정보 처리 및 이용 약관은 각 사이트의 정책을 따릅니다.',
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
    eyebrow: 'PRIVACY POLICY',
    title: 'Privacy Policy',
    updatedLabel: 'Last Updated: December 31, 2026',
    summaryCallout:
      'Core Guarantee: MiruDeck is a 100% client-side static web tool. Any photocard, custom charm, or clear overlay you load is processed solely inside your own browser and is never uploaded to or stored on any external server.',
    sections: [
      {
        id: 'local-processing',
        title: '1. 100% Local Image Processing (Zero Uploads)',
        paragraphs: [
          'When you select a photocard, custom transparent charm, or overlay in MiruDeck, color extraction, live preview rendering, PNG export, and 1:1 A4 PDF creation run exclusively inside your browser using built-in browser image processing.',
          'We do not operate a backend image server or user account database, and we never view, collect, transmit, or retain your uploaded images.',
        ],
      },
      {
        id: 'local-storage',
        title: '2. Browser Temporary Storage',
        paragraphs: [
          'To keep your active layout and language preference intact across browser reloads, MiruDeck stores working state strictly in your browser’s local cache:',
        ],
        bullets: [
          'Interface language preference and current frame/palette recipe settings.',
          'Temporarily cached local photocard, custom charm, and overlay files (kept strictly on your device).',
          'You can wipe all locally saved data at any time using the "Reset Default" button in the studio banner or via your browser site-data settings.',
        ],
      },
      {
        id: 'recipe-urls',
        title: '3. Shareable Recipe Links',
        paragraphs: [
          'When you copy a shareable recipe link, only frame options, color codes, and built-in charm placement coordinates are stored in the link.',
          'Your photocard image, custom uploaded graphics, and personal data are **never included**.',
        ],
      },
      {
        id: 'adsense-cookies',
        title: '4. Cookies & Third-Party Services',
        paragraphs: [
          'MiruDeck may use third-party services, including Google AdSense. Third-party vendors, including Google, use cookies (such as the DoubleClick cookie) to serve content and ads based on a user’s prior visits to this website or other websites.',
          'Google’s use of advertising cookies enables it and its partners to serve ads based on visits to MiruDeck and/or other sites on the Internet. You may opt out of personalized advertising or manage third-party cookies anytime via these official links:',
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
        id: 'contact',
        title: '5. External Links, Copyright & Contact',
        paragraphs: [
          'Pages on MiruDeck may link to external websites and craft supply retailers (some of which may be partner or affiliate links at no extra cost to you). Once you leave MiruDeck, external sites are governed by their own privacy policies and terms.',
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
