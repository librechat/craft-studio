# 推活 B8 硬卡套試妝工作室 — 四語文案對照審校表（M9）

> 本檔案由 `npm run i18n:review`（`scripts/export-i18n-review.mjs`）直接自 `src/i18n/` 自動生成，供繁中開發者檢視、交付異模型（Claude / GPT / DeepL）交叉盲審，或交由日／韓／英母語推活玩家校對使用。

## 0. 一鍵交叉盲審 Prompt 範本（直接複製給其他 AI 模型審校）

將下方段落與欲審校的表格一起貼給另一個 AI（例如 Claude / ChatGPT / DeepL Write），即可快速抓出非母語翻譯腔或圈內不用詞：

```text
你是熟悉推活／偶像周邊 DIY 文化（日本：推し活・硬質ケースデコ・トレカデコ；韓國：덕질・탑꾸・포카꾸미기；歐美：K-pop toploader deco / photocard deco）的在地母語編輯。
以下是一個「B8 硬卡套線上試妝與配色工具」的四語對照表。請只針對【日本語 / 한국어 / English（請自選欲審語系）】逐行檢查：
1. 是否有像機器翻譯／翻譯腔、母語玩家不會這樣說的詞？
2. 手作與推活圈專用術語（如緞帶裙邊、寶石花盤扣、荷葉擠花、透明片、1:1底紙）是否符合當地圈內慣用語？
3. 是否有長度過長容易在手機 390px 按鈕爆版的詞？
4. 僅列出「建議修改的 Key、目前文案、建議改法、原因」，沒問題的請略過，並務必保留 {變數} 佔位符原樣。
```

## 1. 推活圈四語核心術語詞彙表（Glossary）

| 概念說明 | 繁中（台灣） | 日本語（推し活） | 한국어（덕질/탑꾸） | English (K-pop / DIY) |
| :--- | :--- | :--- | :--- | :--- |
| B8 硬卡套載體 | B8 硬卡套 | B8 硬質ケース | B8 탑로더 | B8 Toploader |
| 卡套裝飾文化 | 推活 / 咕卡 / 痛卡套 | 推し活 / 硬質ケースデコ / トレカデコ | 덕질 / 탑꾸 / 포카꾸미기 | Toploader Deco / Polco / Photocard Deco |
| 偶像代表色 | 應援主色 / 本命色 | 推し色 / メンカラ | 최애색 / 응원색 | Bias Color / Member Color |
| 絲帶痛卡套 | 絲帶痛卡套風 | フリルリボン風 | 리본 탑꾸 스타일 | Ruffle Ribbon Deco |
| 奶油膠浮雕 | 奶油膠浮雕風（荷葉花嘴） | ホイップデコ風（フリル口金） | 데코덴 크림 스타일（프릴 깍지） | Decoden Cream (Ruffle Tip) |
| 韓系貼紙咕卡 | 韓系貼紙咕卡風 | 韓国風シールデコ | 키치 스티커 탑꾸 | K-Style Sticker Deco (Polco) |
| 寶石中心配件 | 寶石花盤扣 | センターパーツ（ビジュー） | 보석 센터파츠 | Center Gem / Cameo |
| 卡套內透明片 | 卡套內透明片（拍立得／閃膜） | クリアシート（チェキ風枠／ホログラムシート） | 내부 투명 필름（폴라로이드／홀로그램） | Clear Overlay / Holo Sleeve |
| 緞帶採購單位 | 碼（1 碼 = 36 吋 ≈ 91cm） | 10cm 単位 / 1m | 1마（碼） / 1m | Yard (yd) / cm |
| 1:1 列印底紙 | 1:1 描圖輔助底紙（支援 7-11 ibon） | 1:1 実寸配置ガイド台紙（ネップリ・100%原寸） | 1:1 실물 배치 가이드（실제 크기 100%） | 1:1 Printable Placement Guide (Actual Size 100%) |

## 2. 介面與輸出文案四語對照表（`src/i18n/messages/*.ts`）

### 2.1 站點標題、品牌與隱私承諾（meta）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `meta.pageTitle` | 推活 B8 硬卡套裝飾配方產生器｜咕卡試妝工作室 | B8 硬質ケースデコ配色レシピメーカー｜推し活トレカデコ工房 | B8 탑꾸 배색 시뮬레이터｜포카 탑로더 꾸미기 스튜디오 | B8 Toploader Deco Studio \| Photocard Palette & Design Maker |
| `meta.pageDescription` | 上傳偶像小卡即自動提取應援主色，線上即時試妝 B8 硬卡套（絲帶痛卡套／韓系咕卡），全程本機運算不上傳照片，一鍵匯出設計圖與 1:1 描圖底紙。 | 推しトレカ写真から自動でメンカラ抽出＆B8硬質ケース（リボンデコ・韓国風デコ）をオンライン試作。写真は端末内のみで処理し外部送信ゼロ、レシピ画像と1:1実寸台紙を保存できます。 | 최애 포토카드 사진에서 대표 색상을 자동 추출해 B8 탑로더(리본 탑꾸·키치 스티커 탑꾸)를 실시간으로 미리 꾸며 보세요! 서버 업로드 없이 기기 내에서 안전하게 도안 PNG와 1:1 실물 가이드를 저장할 수 있어요. | Pull matching colors from your photocard and preview B8 ribbon & sticker toploader designs live. 100% private in your browser with zero uploads — export PNG design cards & 1:1 printable guides. |
| `meta.brandTitleFull` | 推活 B8 硬卡套試妝工作室 | B8 硬質ケースデコ | B8 탑꾸 스튜디오 | B8 Toploader Deco |
| `meta.brandTitleCompact` | B8 卡套 | B8 デコ | B8 탑꾸 | B8 Deco |
| `meta.privacyShort` | 純本機處理 · 零上傳 | 端末内処理 · 送信ゼロ | 기기 내 처리 · 업로드 없음 | 100% Local · Zero Uploads |
| `meta.privacyDetail` | 隱私承諾：所有小卡照片、自訂素材、自動取色、設計圖與 1:1 描圖底紙皆在瀏覽器本機完成，絕不上傳至任何伺服器。 | プライバシー保護：トレカ画像・カスタム素材・配色抽出・レシピPNG・1:1台紙はすべてブラウザ内（ローカル）で完結し、外部サーバーへ送信されません。 | 개인정보 보호: 모든 포카 사진, 커스텀 파츠, 색상 추출, 도안 PNG 및 1:1 A4 가이드는 내 기기(브라우저)에서만 처리되며 외부 서버로 전송되지 않습니다. | Privacy Promise: Your photocards, custom charms, color palettes, PNG cards, and 1:1 printables stay 100% in your browser — nothing is ever uploaded to a server. |
| `meta.diyCtaSlogan` | 看做法與推薦材料道具，照這份草稿動手做吧！ | このレシピを参考に、必要な材料と道具で実際に作ってみよう！ | 이 도안과 추천 재료·도구로 나만의 탑로더를 직접 만들어 보세요! | Craft this exact design with our DIY guide & matching supplies! |

### 2.2 統一頂欄與匯出選單（header）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `header.undo` | 復原上一步 | 戻す | 되돌리기 | Undo |
| `header.redo` | 反復原下一步 | やり直す | 다시 실행 | Redo |
| `header.historyGroupAria` | 操作歷史復原與反復原 | 操作履歴の元に戻す・やり直し | 작업 기록 되돌리기 및 다시 실행 | Undo and redo history |
| `header.undoTooltip` | 復原上一步（Ctrl+Z，可復原 {count} 步） | 1つ前に戻す（Ctrl+Z・残り {count} 回） | 이전 단계로 되돌리기 (Ctrl+Z · {count}회 가능) | Undo last step (Ctrl+Z · {count} left) |
| `header.undoEmptyTooltip` | 目前沒有可復原的操作（Ctrl+Z） | 戻せる操作がありません（Ctrl+Z） | 되돌릴 기록이 없습니다 (Ctrl+Z) | Nothing to undo (Ctrl+Z) |
| `header.redoTooltip` | 反復原（Ctrl+Y，可反復原 {count} 步） | やり直す（Ctrl+Y・残り {count} 回） | 다시 실행 (Ctrl+Y · {count}회 가능) | Redo step (Ctrl+Y · {count} left) |
| `header.redoEmptyTooltip` | 目前沒有可反復原的操作（Ctrl+Y） | やり直せる操作がありません（Ctrl+Y） | 다시 실행할 기록이 없습니다 (Ctrl+Y) | Nothing to redo (Ctrl+Y) |
| `header.brandSubtitle` | 選邊框風格 → 上傳小卡 → 自由搭配件調色 → 一鍵匯出設計圖與 1:1 底紙 | 枠を選ぶ → トレカ選択 → パーツ＆配色 → レシピ画像＆1:1台紙を保存 | 테두리 선택 → 포카 업로드 → 파츠 배치·배색 → 도안 PNG & 1:1 실물 가이드 저장 | Pick frame → Upload photocard → Arrange charms & colors → Export PNG & 1:1 guide |
| `header.uploadCard` | 上傳小卡 | トレカ選択 | 포카 업로드 | Upload Card |
| `header.uploadCardShort` | 上傳 | 画像 | 업로드 | Photo |
| `header.changeCard` | 更換小卡 | 画像変更 | 포카 변경 | Change Card |
| `header.changeCardShort` | 換圖 | 変更 | 변경 | Swap |
| `header.uploadAriaLabel` | 選擇本機偶像小卡照片 | 推しトレカ画像を読み込む（端末内のみで処理） | 포토카드 사진 업로드 (기기 내에서만 처리) | Upload photocard image (processed locally only) |
| `header.uploadTooltip` | 上傳本機偶像小卡照片（全程僅於裝置本機處理，不上傳伺服器） | 推しトレカ写真を読み込む（端末内のみで処理し外部送信しません） | 포토카드 이미지 선택 (기기 내에서만 처리되며 서버로 전송되지 않습니다) | Choose a photocard from your device (stays 100% local, never uploaded) |
| `header.exportBtn` | 匯出 | 保存・共有 | 내보내기 | Export |
| `header.exportMenuAria` | 匯出與分享功能選單 | 保存・シェアメニュー | 내보내기 및 공유 메뉴 | Export and share menu |
| `header.exportPngTitle` | 匯出設計圖 (PNG) | デザイン画像を保存 (PNG) | 디자인 이미지 저장 (PNG) | Export Design Card (PNG) |
| `header.exportPngSub` | 1080×1350 精簡純淨畫布，適合社群曬圖 | 1080×1350 SNS投稿向けすっきり仕上げ | 1080×1350 깔끔한 캔버스 전용 카드 (SNS 공유용) | Clean 1080×1350 showcase card for sharing |
| `header.exportStencilTitle` | 1:1 描圖底紙＆材料 (A4) | 1:1 実寸台紙＆材料 (A4) | 1:1 실물 가이드·재료 (A4) | 1:1 Print Guide & Supplies (A4) |
| `header.exportStencilSub` | {innerMm} 底紙＋材料表、開工步驟與找材料 | {innerMm} ガイド＋材料メモ・手順・資材探し | {innerMm} 도안 + 재료·진행 순서·재료 찾기 | {innerMm} cut-out, supplies, steps & shops |
| `header.copyRecipeTitle` | 複製配方連結 | レシピURLをコピー | 레시피 링크 복사 | Copy Recipe Link |
| `header.copyRecipeCopied` | 已複製配方連結！ | レシピURLをコピーしました！ | 레시피 링크 복사 완료! | Recipe link copied! |
| `header.copyRecipeSub` | 分享同款排版與配色（不含照片） | 同じ配置と配色を共有（写真は含まれません） | 같은 배치와 배색 공유 (사진 미포함) | Share layout & palette (no photo included) |
| `header.shareTitle` | 分享到社群 | SNSでシェア | SNS 공유하기 | Share to Social |
| `header.shareSub` | X / Threads / IG / LINE 帶圖文 | X / Threads / IG / LINE へ投稿 | X / Threads / IG / LINE 공유 | Post to X / Threads / IG / LINE |
| `header.languageAria` | 切換介面語言 | 表示言語を切り替え | 언어 변경 | Switch language |
| `header.demoCardLabel` | 示範無版權小卡 | サンプル用イラストカード | 샘플 포토카드 | Demo Photocard |
| `header.resetWorkspaceAria` | 重置全部內容 | すべてリセット | 전체 초기화 | Reset everything |
| `header.resetWorkspaceTooltip` | 重置所有小卡與畫布內容 | トレカとキャンバスの内容を初期状態に戻す | 포카와 캔버스 내용을 모두 초기화합니다 | Reset photocard and canvas to default |
| `header.resetConfirmTitle` | 確定要重置全部內容？ | すべてリセットしますか？ | 모든 내용을 초기화할까요? | Reset all content? |
| `header.resetConfirmBody` | 這會清除目前已上傳的小卡、自訂素材，並將畫布邊框與配件恢復為預設狀態。（「我的配方收藏」內的配方會保留） | 読み込み済みのトレカ画像・カスタムパーツ・現在のレイアウトをすべて初期状態に戻します。（「マイレシピ保存」の内容はそのまま残ります） | 업로드한 포카, 커스텀 파츠, 현재 테두리와 배치 작업이 모두 기본 상태로 돌아갑니다. (내 레시피 보관함은 유지됩니다) | This will clear your uploaded photocard, custom charms, and current layout back to default. Your Saved Recipes will be kept. |
| `header.resetConfirmCancel` | 取消 | キャンセル | 취소 | Cancel |
| `header.resetConfirmOk` | 確定重置 | リセットする | 초기화 | Reset All |

### 2.3 提示與還原通知條（banners）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `banners.dismissAria` | 關閉提示 | 通知を閉じる | 알림 닫기 | Dismiss notice |
| `banners.restoreDefault` | 恢復預設 | 初期状態に戻す | 초기화 | Reset to Default |
| `banners.sharedRestored` | 已套用分享連結中的 {carrier}配方！直接上傳你的偶像小卡即可試妝。 | 共有リンクの {carrier} レシピを読み込みました！推しのトレカを入れてデザインを試せます。 | 공유된 {carrier} 레시피를 불러왔어요! 최애 포카를 올려 바로 꾸며 보세요. | Loaded shared {carrier} design! Upload your own photocard to try it out. |
| `banners.sharedRestoredPartial` | 分享連結中的配方僅含內建素材（本機上傳圖檔不會隨網址傳送），已為你還原其餘排版與配色。 | 共有リンクは収録パーツのみ復元します（ローカル画像はURLに含まれません）。それ以外の配置・配色を復元しました。 | 공유 링크에는 기본 파츠만 포함돼요 (직접 올린 사진 제외). 나머지 배치와 배색을 복원했어요. | Shared links only include built-in charms (your uploads stay private). Restored the built-in layout & colors. |
| `banners.sharedInvalid` | 分享配方連結不完整或格式不支援，已為你載入預設工作區，不影響使用。 | 共有レシピURLが不完全か非対応形式のため、初期ワークスペースを読み込みました。 | 공유 레시피 링크가 올바르지 않아 기본 작업 화면을 불러왔어요. | The shared recipe link was incomplete or invalid. Loaded the default workspace instead. |
| `banners.localRestoredFull` | 已自動還原你上次編輯的排版、配色，以及本機上傳的小卡與素材檔。 | 前回の配置・配色およびローカルで読み込んだトレカ・素材を自動復元しました。 | 마지막으로 작업하던 배치·배색과 업로드한 포카·커스텀 파츠를 자동 복원했어요. | Restored your last layout, palette, photocard, and custom charms. |
| `banners.localRestoredLight` | 已自動還原你上次編輯的硬卡套排版與配色。 | 前回の硬質ケース配置と配色を自動復元しました。 | 마지막으로 작업하던 탑꾸 배치와 배색을 자동 복원했어요. | Restored your last edited toploader layout & palette. |
| `banners.copiedRecipeNotice` | 已複製同款配方連結！貼給同擔點開即可直接套用這組排版與配色（不含私人照片）。 | レシピURLをコピーしました！リンクを開くと同じ配置と配色を再現できます（写真は含まれません）。 | 레시피 공유 링크를 복사했어요! 링크를 열면 같은 배치와 배색을 바로 적용할 수 있어요 (개인 사진 미포함). | Recipe link copied! Friends can open it to load your exact layout & colors (your photo is never shared). |
| `banners.copiedRecipePartialNotice` | 已複製配方連結（提醒：僅含內建邊框與配件，自定義上傳圖片不隨連結分享） | レシピURLをコピーしました（※カスタム画像はプライバシー保護のためURLに含まれません） | 레시피 링크를 복사했어요 (참고: 직접 업로드한 이미지는 링크에 포함되지 않습니다). | Recipe link copied (note: your custom uploaded images stay private and aren't included in the link). |
| `banners.copyFailedNotice` | 瀏覽器限制無法自動複製，請從「分享到社群」內手動複製網址。 | 自動コピーできませんでした。「SNSでシェア」内からURLをコピーしてください。 | 자동 복사에 실패했어요. 'SNS 공유하기' 메뉴에서 링크를 직접 복사해 주세요. | Could not copy automatically. Copy the link inside "Share to Social". |

### 2.4 手機版抽屜與分頁（mobile）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `mobile.navAria` | 手機版工作區工具分頁 | モバイル版ツール切り替えタブ | 모바일 작업 도구 탭 | Mobile studio tool tabs |
| `mobile.tabBorder` | 邊框 | 枠 | 테두리 | Frame |
| `mobile.tabAccessories` | 配件 | パーツ | 파츠 | Charms |
| `mobile.tabPalette` | 調色盤 | 配色 | 배색 | Colors |
| `mobile.tabOverlay` | 透明片 | シート | 필름 | Overlay |
| `mobile.collapseTools` | 收合工具 | 閉じる | 접기 | Hide |
| `mobile.expandTools` | 展開工具 | ツール開く | 도구 열기 | Tools |
| `mobile.collapsedHint` | 已收合工具區（可自由拖拉／縮放畫布配件） | ツールを閉じました（キャンバス上でパーツを自由に編集できます） | 도구 패널을 접었습니다 (캔버스에서 파츠를 자유롭게 편집하세요) | Drawer hidden (drag, resize & rotate charms freely on canvas) |
| `mobile.drawerTitleBorder` | 卡套邊框風格 | スタイル・枠デザイン | 스타일 & 테두리 | Style & Frame |
| `mobile.drawerTitleAccessories` | 畫板與配件庫 | 使用中＆パーツ一覧 | 배치 파츠 & 보관함 | Placed Charms & Library |
| `mobile.drawerTitlePalette` | 調色盤與應援配方 | 配色＆レシピ | 배색 & 컬러 레시피 | Colors & Palettes |
| `mobile.drawerTitleOverlay` | 卡套內透明片 | クリアシート | 탑로더 내부 투명 필름 | Clear Overlay |
| `mobile.tallTools` | 加高 | 広げる | 넓게 | Expand |
| `mobile.normalHeightTools` | 恢復高度 | 標準 | 기본 | Compact |
| `mobile.expandToolsAria` | 展開工具區 | ツールパネルを開く | 하단 도구 패널 열기 | Expand tool drawer |
| `mobile.collapseToolsAria` | 收合工具區以全螢幕編輯畫布 | ツールパネルを閉じてキャンバスを広く見る | 도구 패널을 접어 캔버스 넓게 보기 | Hide tool drawer for full canvas view |
| `mobile.tallToolsAria` | 加高工具區以便瀏覽更多項目 | ツールパネルを広げて一覧を見やすくする | 도구 패널을 62%로 높여 더 많이 보기 | Expand drawer to 62% height for browsing |
| `mobile.normalHeightToolsAria` | 恢復 35% 標準高度 | ツールパネルを標準の高さ（35%）に戻す | 도구 패널을 기본 35% 높이로 복원 | Restore drawer to 35% height |
| `mobile.scrollLeftAria` | 向左捲動分類 | カテゴリを左へスクロール | 카테고리 왼쪽으로 스크롤 | Scroll categories left |
| `mobile.scrollRightAria` | 向右捲動分類 | カテゴリを右へスクロール | 카테고리 오른쪽으로 스크롤 | Scroll categories right |
| `mobile.customRecipeHint` | 點下方「自訂配方」可各別微調三色 | 下の「カスタム」から3色を自由に調整できます | 아래 "직접 배색"에서 3가지 색을 자유롭게 조정하세요 | Tap "Custom" below to edit all 3 colors freely |
| `mobile.quickSwatchAria` | 情境快速換色條 | クイックカラーバー | 빠른 색상 바 | Quick color bar |
| `mobile.quickSwatchMoreBtn` | 更多 | 詳細 | 더보기 | More |
| `mobile.quickSwatchMoreAria` | 前往完整調色盤調整更多顏色與花色 | パレットで他の色や柄を変更 | 전체 팔레트에서 색상·패턴 변경 | Open full palette for more colors and patterns |
| `mobile.quickSwatchRecentTitle` | 最近使用的顏色 {hex} | 最近使った色 {hex} | 최근 사용 색상 {hex} | Recent color {hex} |

### 2.5 B8 畫布互動與操作把手（stage）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `stage.demoBadge` | 示範小卡 | サンプル | 샘플 포카 | Demo Card |
| `stage.localBadge` | 本機小卡 | マイ画像 | 내 포카 | Your Photo |
| `stage.resetDemoBtn` | 示範圖 | サンプルへ | 샘플로 | Demo |
| `stage.resetDemoTooltip` | 切換回預設無版權示範小卡 | 初期サンプルカードに戻す | 기본 샘플 포카로 되돌리기 | Switch back to demo photocard |
| `stage.controlLayerGroupAria` | 切換卡套內層控制目標 | ドラッグ対象レイヤー切り替え | 캔버스 드래그 대상 전환 | Switch canvas pan target |
| `stage.controlPhotoBtn` | 底圖 | トレカ | 포카 | Photo |
| `stage.controlOverlayBtn` | 透明片 | シート | 필름 | Overlay |
| `stage.controlPhotoTooltip` | 拖移與縮放偶像小卡底圖 | トレカ写真の位置・サイズを調整 | 포카 사진 위치 및 확대 조정 | Move & zoom your photocard |
| `stage.controlOverlayTooltip` | 拖移與縮放卡套內透明片 | ケース内クリアシートの位置・サイズを調整 | 내부 투명 필름 위치 및 확대 조정 | Move & zoom the clear overlay |
| `stage.safeZoneHide` | 隱藏安全區 | ガイドOFF | 얼굴선 끄기 | Hide Guide |
| `stage.safeZoneShort` | 安全區 | 顔ガイド | 얼굴선 | Face Guide |
| `stage.safeZoneFull` | 臉部安全區 {pct}% | お顔ガイド {pct}% | 얼굴 안전 영역 {pct}% | Face Safe Zone ({pct}%) |
| `stage.safeZoneCanvasLabel` | 中央 {pct}% 臉部安全區 | 中央 {pct}% お顔エリア | 중앙 {pct}% 얼굴 안전 영역 | Center {pct}% Face Safe Zone |
| `stage.dropHintTitle` | 放開即可套入 {carrier} | ドロップして {carrier} にセット | 놓으면 {carrier}에 바로 적용돼요 | Drop photo into {carrier} |
| `stage.dropHintSub` | 全程本機處理，不上傳伺服器 | 端末内のみで処理・外部送信なし | 기기 내 로컬 처리 · 서버 전송 없음 | 100% local in browser · never uploaded |
| `stage.decorLayerAria` | {carrier}裝飾圖層 | {carrier} デコレーションレイヤー | {carrier} 데코 레이어 | {carrier} decoration layer |
| `stage.customDecorLayerAria` | 自定義上傳裝飾配件圖層 | カスタム画像パーツレイヤー | 커스텀 업로드 파츠 레이어 | Custom uploaded charm layer |
| `stage.overlayImgAlt` | 卡套內自定義透明片 | ケース内クリアシート | 탑로더 내부 투명 필름 | Clear card overlay |
| `stage.handlesLayerAria` | 部件選取與控制把手疊層 | パーツ選択・変形ハンドルレイヤー | 파츠 선택 및 변형 핸들 레이어 | Selection and transform handles layer |
| `stage.selectBorderAria` | 選取固定邊框：{label} | 固定枠を選択：{label} | 고정 테두리 선택: {label} | Select fixed frame: {label} |
| `stage.selectDecorAria` | 選取並可拖拉配件：{label} | パーツを選択・移動：{label} | 파츠 선택 및 이동: {label} | Select and drag charm: {label} |
| `stage.selectCustomDecorAria` | 選取並可拖拉自定義配件：{label} | カスタムパーツを選択・移動：{label} | 커스텀 파츠 선택 및 이동: {label} | Select and drag custom charm: {label} |
| `stage.duplicateBtnAria` | 複製 {label} | {label} を複製 | {label} 복제 | Duplicate {label} |
| `stage.deleteBtnAria` | 刪除 {label} | {label} を削除 | {label} 삭제 | Delete {label} |
| `stage.scaleHandleAria` | 拖拉縮放 {label} | {label} を拡大・縮小 | {label} 크기 조절 | Resize {label} |
| `stage.rotateHandleAria` | 拖拉旋轉 {label} | {label} を回転 | {label} 회전 | Rotate {label} |
| `stage.canvasBgGroupAria` | 切換畫布與匯出背景 | キャンバスと画像保存の背景切替 | 캔버스 및 이미지 저장 배경 전환 | Canvas & export background |
| `stage.canvasBgMenuTitle` | 畫布背景 | キャンバス背景 | 캔버스 배경 | Canvas Background |
| `stage.canvasBgLabels` | [object Object] | [object Object] | [object Object] | [object Object] |
| `stage.duplicateHandleAria` | 複製此配件 | パーツを複製 | 파츠 복제 | Duplicate charm |
| `stage.duplicateHandleTitle` | 複製同款配件 | 同じパーツを複製 | 같은 파츠 복제 | Duplicate this charm |
| `stage.duplicateLimitTitle` | 已達此款上限 | このパーツは上限です | 최대 수량에 도달했습니다 | Max limit reached |
| `stage.removeHandleAria` | 刪除此配件 | パーツを削除 | 파츠 삭제 | Remove charm |
| `stage.flipHandleAria` | 水平翻轉配件 | 左右反転 | 좌우 반전 | Flip horizontally |
| `stage.scaleRotateHandleAria` | 拖拉縮放與旋轉配件 | ドラッグで拡大縮小・回転 | 드래그하여 크기 조절 및 회전 | Drag to scale & rotate |
| `stage.scaleRotateHandleTitle` | 按住拖拉縮放與旋轉（支援直角磁吸） | ドラッグでサイズ変更＆回転（90°吸着） | 드래그하여 크기 조절·회전 (90° 스냅) | Drag to scale & rotate (snaps at 90°) |
| `stage.zoomOverlayLabel` | 透明片 | シート | 필름 | Overlay |
| `stage.zoomPhotoLabel` | 底圖縮放 | 写真倍率 | 포카 확대 | Photo Zoom |
| `stage.zoomOverlayAria` | 調整透明片縮放比例 | クリアシートの拡大率を調整 | 투명 필름 확대/축소 조절 | Adjust clear overlay zoom |
| `stage.zoomPhotoAria` | 調整小卡底圖縮放比例 | トレカ写真の拡大率を調整 | 포카 사진 확대/축소 조절 | Adjust photocard zoom |
| `stage.resetTransformBtn` | 歸位 | リセット | 원위치 | Reset |
| `stage.resetOverlayTooltip` | 重設透明片位置與縮放 | シートの位置と拡大率をリセット | 필름 위치와 크기 초기화 | Reset overlay position and zoom |
| `stage.resetPhotoTooltip` | 重設底圖位置與縮放 | 写真の位置と拡大率をリセット | 포카 위치와 크기 초기화 | Reset photo position and zoom |
| `stage.brushBannerLabel` | 兩點拉弧：{name} | ドラッグで描く：{name} | 드래그로 그리기: {name} | Drag to draw: {name} |
| `stage.brushDoneBtn` | 完成 | 終了 | 완료 | Done |
| `stage.brushDrawSurfaceAria` | 在畫布拖曳起點至終點繪製 {name} | キャンバス上をドラッグして {name} を描く | 캔버스에서 드래그해 {name} 그리기 | Drag across canvas to draw {name} |
| `stage.curveStartHandleAria` | 拖拉調整起點 | 始点を移動 | 시작점 이동 | Drag start point |
| `stage.curveMidHandleAria` | 拖拉調整弧度 | カーブを調整 | 곡선 휨 조절 | Drag curve arc |
| `stage.curveEndHandleAria` | 拖拉調整終點 | 終点を移動 | 끝점 이동 | Drag end point |
| `stage.flipLaceSideAria` | 翻轉蕾絲花邊朝向 | レースの向きを反転 | 레이스 방향 반전 | Flip lace side |
| `stage.stampBannerLabel` | 印章點放：{name} | スタンプ：{name} | 스탬프: {name} | Stamp: {name} |
| `stage.stampDoneBtn` | 完成 | 完了 | 완료 | Done |
| `stage.stampSurfaceAria` | 點擊畫布放置「{name}」（按 Esc 結束） | キャンバスをタップして「{name}」を配置（Escで終了） | 캔버스를 눌러 {name} 배치 (Esc로 종료) | Tap canvas to place {name} (Esc to finish) |

### 2.6 風格、三層邊框與配件庫（inspector）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `inspector.borderSectionTitle` | 風格與邊框 | スタイル＆枠 | 스타일 & 테두리 | Style & Frame |
| `inspector.resetLayoutBtn` | 重置排版 | 配置リセット | 배치 초기화 | Reset Layout |
| `inspector.resetLayoutTooltip` | 恢復目前風格的預設配件與位置 | 現在のスタイルの初期パーツ配置に戻す | 현재 스타일의 기본 파츠 배치로 초기화 | Restore default charm layout for this style |
| `inspector.creamLegacyNotice` | 目前載入的是舊版奶油膠配方（奶油膠細節精修中，切換風格即可使用全新三層絲帶卡套）。 | 旧ホイップデコ形式のレシピです（ホイップは改良中のため、スタイル切替で3層リボン枠をご利用いただけます）。 | 기존 데코덴 크림 레시피입니다(크림 스타일은 개편 중이며, 스타일 변경 시 3단 리본 탑꾸를 사용할 수 있습니다). | Loaded a legacy decoden cream design (decoden mode is being upgraded — switch styles to try the 3-layer ribbon frame). |
| `inspector.ribbonStructureTitle` | 絲帶邊框三層結構 | リボン3層枠 | 리본 3단 테두리 | 3-Layer Ribbon Frame |
| `inspector.ribbonStructureHint` | 點畫布邊框可各別換色／換花色 | 枠をタップすると各層の色・柄を変更可能 | 캔버스 테두리를 탭해 단별 색상·패턴 변경 | Tap frame on canvas to edit color & pattern |
| `inspector.outerLaceLabel` | 底層大蕾絲 | 土台レース | 바깥 와이드 레이스 | Outer Lace Ruffle |
| `inspector.ribbonLayersLabel` | 中層緞帶裙 | フリルリボン | 메인 리본 프릴 | Pleated Ribbon |
| `inspector.innerTrimLabel` | 內圈滾邊 | 内枠ふちどり | 안쪽 마감 라인 | Inner Trim |
| `inspector.optNone` | 無 | なし | 없음 | None |
| `inspector.optOn` | 開啟 | あり | 있음 | On |
| `inspector.optSingle` | 單層 | 1重 | 1단 | 1-Layer |
| `inspector.optDual` | 雙層 | 2重 | 2단 | 2-Layer |
| `inspector.optFabric` | 布套 | 布カバー | 패브릭 | Fabric |
| `inspector.optSatin` | 細緞帶 | 細リボン | 리본 | Satin |
| `inspector.optLace` | 細蕾絲 | 細レース | 레이스 | Lace |
| `inspector.creamSingleBtn` | 單色擠花 | 単色絞り | 단색 크림 | Single-Color |
| `inspector.creamDualBtn` | 雙色交錯 | 2色交互 | 투톤 크림 | Two-Tone |
| `inspector.fixedBorderBadge` | 固定邊框 | 固定枠 | 고정 테두리 | Fixed Frame |
| `inspector.fixedBorderHint` | 此為底層固定邊框，請於右側「單件換色」點選任一色塊即可換色。 | 固定ベース枠です。右の「パーツ別」から色・柄を変更できます。 | 고정 테두리입니다. 오른쪽 '개별 색상'에서 색상과 패턴을 바꿀 수 있어요. | Fixed base frame. Pick any color or pattern in "Single Part" on the right. |
| `inspector.customDecorHint` | 畫布直接拖拉縮放／旋轉；右側「單件換色」可疊加偏色濾鏡 | キャンバス上で移動・サイズ変更・回転可能／右パネルでカラーフィルター適用 | 캔버스에서 바로 이동·확대·회전 · 오른쪽에서 색감 보정 가능 | Drag, resize, or rotate on canvas · add a color tint on the right |
| `inspector.dualColorHint` | 雙色配件：右側可切換「主色／輔色」獨立上色 | 2色パーツ：右パネルでメイン色／サブ色を切替できます | 투톤 파츠: 오른쪽에서 메인/포인트 색상을 따로 지정하세요 | Two-tone charm: switch between parts to recolor on the right |
| `inspector.normalDecorHint` | 高亮框上可直接拖拉移動／縮放／旋轉、左上複製、右上刪除 | 選択枠で移動・サイズ変更・回転、左上で複製、右上で削除できます | 선택 박스에서 드래그 이동/크기/회전, 좌상단 복제, 우상단 삭제 | Drag to move, scale, or rotate · top-left duplicate · top-right delete |
| `inspector.mobileCategoryAria` | 手機配件分類 | モバイル用パーツカテゴリ | 모바일 파츠 카테고리 | Mobile charm categories |
| `inspector.pillActive` | 使用中 | 使用中 | 사용 중 | On Card |
| `inspector.pillCustom` | 自訂 | カスタム | 커스텀 | Custom |
| `inspector.activeBoardTitle` | 畫板使用中 | 使用中のパーツ | 배치된 파츠 | Placed Charms |
| `inspector.activeBoardSub` | 點圖示輪替高亮 · 點＋新增 | タップで選択切替 · ＋で追加 | 탭해서 차례로 선택 · ＋로 추가 | Tap to select · + to add |
| `inspector.activeBoardEmpty` | 目前畫板無配件，點上方分類快速加入 | まだパーツがありません。上のカテゴリから追加してください | 배치된 파츠가 없어요. 위 카테고리에서 추가해 보세요. | No charms yet. Pick a category above to add one. |
| `inspector.customUploadSectionTitle` | 自定義透明去背配件 | オリジナル透過パーツ | 커스텀 누끼 파츠 업로드 | Custom PNG Charms |
| `inspector.customUploadBtn` | 上傳配件圖 | パーツ追加 | 파츠 올리기 | Upload Charm |
| `inspector.customUploadInputAria` | 上傳自定義透明去背配件圖 | 透過PNGカスタムパーツを読み込む | 투명 배경 커스텀 파츠 이미지 업로드 | Upload transparent PNG custom charm |
| `inspector.customUploadHint` | 支援透明背景 PNG / WebP / SVG · 全程本機處理不上傳 | 透過 PNG / WebP / SVG 対応 · 端末内処理のみ | 투명 PNG / WebP / SVG 지원 · 기기 내 로컬 처리 | Transparent PNG / WebP / SVG · 100% local only |
| `inspector.customUploadEmptyHint` | 尚未上傳自定義去背配件，點上方按鈕即可從本機匯入。 | 透過パーツ画像を読み込むと自由に配置・色変更できます。 | 투명 배경 스티커/파츠 이미지를 올려 자유롭게 배치해 보세요. | Upload transparent stickers or charms to place on your card. |
| `inspector.customAddBtn` | 加到畫板 | 追加する | 추가하기 | Add to Card |
| `inspector.customDeleteAssetAria` | 移除自定義配件 {name} | カスタムパーツ {name} を削除 | 커스텀 파츠 {name} 삭제 | Remove custom charm {name} |
| `inspector.libraryTitle` | 配件庫 | パーツ一覧 | 파츠 보관함 | Charm Library |
| `inspector.libraryHint` | 點展開分類，點圖示新增（預設水平 0°） | カテゴリを開きアイコンをタップで追加（初期角度 0°） | 카테고리를 열어 아이콘을 누르면 추가돼요 (기본 0°) | Open a category and tap any charm to add |
| `inspector.addOneAria` | 新增一個 {name} | {name} を1つ追加 | {name} 1개 추가 | Add one {name} |
| `inspector.placedCountTitle` | 目前畫板 {count}/{max} 個 | 現在 {count}/{max} 個使用中 | 현재 {count}/{max}개 사용 중 | {count}/{max} placed |
| `inspector.clickToCycleTitle` | 點擊輪替高亮畫板上的 {name} | 使用中の {name} を順に選択 | 캔버스의 {name} 차례로 선택 | Select next {name} on card |
| `inspector.clickToAddTitle` | 點擊新增 {name} | {name} を追加 | {name} 추가 | Add {name} |
| `inspector.clickToDrawBrushTitle` | 點選後於畫布兩點拖拉繪製 {name} | 選択してキャンバス上をドラッグし {name} を描く | 선택 후 캔버스에서 드래그해 {name} 그리기 | Select and drag on canvas to draw {name} |
| `inspector.brushActiveBadge` | 繪製中 | 描画中 | 그리는 중 | Drawing |
| `inspector.clickToStampTitle` | 點選進入印章模式，點擊畫布即可連續放置 {name} | 選択してキャンバスをタップし {name} を連続配置 | 선택 후 캔버스를 눌러 {name} 연속 배치 | Select and tap canvas to stamp {name} |
| `inspector.stampActiveBadge` | 蓋章中 | 配置中 | 스탬프 | Stamp |
| `inspector.stampSizeLabel` | 尺寸 | サイズ | 크기 | Size |
| `inspector.stampSizeAria` | 選擇印章點放尺寸 | スタンプのサイズを選択 | 스탬프 크기 선택 | Select stamp size |
| `inspector.stampSizePresets` | [object Object] | [object Object] | [object Object] | [object Object] |
| `inspector.stampRandomAngleBtn` | 隨機傾角 | ランダム角 | 랜덤 각도 | Random Tilt |
| `inspector.stampFixedAngleBtn` | 固定傾角 | 固定角度 | 고정 각도 | Fixed Angle |
| `inspector.stampRandomAngleAria` | 切換印章隨機傾角或固定傾角 | スタンプのランダム角度／固定角度を切替 | 스탬프 랜덤 각도 또는 고정 각도 전환 | Toggle between random tilt and fixed angle for stamps |
| `inspector.maxCountReached` | 已達上限 {max} 個 | 上限 {max} 個に達しました | 최대 {max}개까지 배치 가능 | Max {max} reached |

### 2.7 OKLCH 配色與單件換色面板（palette）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `palette.modeSwitchAria` | 配色模式切換 | 配色モード切替 | 배색 모드 전환 | Color mode switch |
| `palette.tabGlobal` | 整卡應援配方 | 全体配色 | 전체 배색 | Full Palette |
| `palette.tabPart` | 單件換色 | パーツ別 | 개별 색상 | Single Part |
| `palette.mobileSubRecipes` | 主色與 5 風格 | メンカラ＆5種 | 최애색·5종 | Base & 5 Styles |
| `palette.mobileSubCurated` | 靈感配色庫 | 配色カタログ | 추천 배색 | Inspiration |
| `palette.mobileSubSaved` | 收藏 | 保存 | 보관 | Saved |
| `palette.savedRecipesTitle` | 我的配方收藏 | マイレシピ保存 | 내 레시피 보관함 | Saved Recipes |
| `palette.savedRecipePlaceholder` | 輸入配方名稱... | レシピ名を入力... | 레시피 이름 입력... | Recipe name... |
| `palette.savedRecipeFullHint` | 已達上限 5 組 | 上限 5 件に達しました | 최대 5개까지 저장 가능 | Limit 5/5 reached |
| `palette.savedRecipeNameAria` | 輸入要收藏的配方名稱 | 保存するレシピ名 | 저장할 레시피 이름 | Name for saved recipe |
| `palette.savedRecipeSaveBtn` | 儲存 | 保存 | 저장 | Save |
| `palette.savedRecipeMediaNote` | 僅存邊框與排版（不含私人小卡與自訂上傳圖） | 枠・配置のみ保存（マイ画像・カスタム画像は含みません） | 프레임·배치만 저장 (내 포카·커스텀 이미지 제외) | Saves frame & layout only (no local photos) |
| `palette.savedRecipeEmpty` | 尚未收藏任何配方（最多 5 組） | 保存されたレシピはありません（最大 5 件） | 저장된 레시피가 없습니다 (최대 5개) | No saved recipes yet (up to 5) |
| `palette.savedRecipeDeleteBtn` | 刪除 | 削除 | 삭제 | Delete |
| `palette.savedRecipeDeleteAria` | 刪除收藏配方 {name} | {name} を削除 | {name} 삭제 | Delete saved recipe {name} |
| `palette.bringToFrontBtn` | 置頂圖層 | 最前面へ | 맨 앞으로 | Bring to Front |
| `palette.flipHorizontalBtn` | 水平翻轉 | 左右反転 | 좌우 반전 | Flip Horizontally |
| `palette.flipLaceSideBtn` | 翻轉花邊 | 向き反転 | 방향 반전 | Flip Side |
| `palette.brushWidthLabel` | 筆刷粗細 | ブラシ太さ | 브러시 굵기 | Brush Width |
| `palette.brushThicknessAria` | 調整路徑筆刷粗細 | ブラシの太さを調整 | 브러시 굵기 조절 | Adjust brush thickness |
| `palette.brushWidthPresets` | [object Object] | [object Object] | [object Object] | [object Object] |
| `palette.customTextInputAria` | 輸入自訂文字貼紙內容 | 文字シールのテキストを入力 | 커스텀 글자 스티커 입력 | Edit custom text sticker |
| `palette.customTextFontGroupAria` | 選擇文字貼紙字型 | フォントスタイル | 글꼴 스타일 | Text sticker font style |
| `palette.customTextFonts` | [object Object] | [object Object] | [object Object] | [object Object] |
| `palette.reExtractShort` | 抓色 | 再抽出 | 재추출 | Extract |
| `palette.reExtractBtn` | 重新抓色 | 色を再抽出 | 색상 재추출 | Pull Colors |
| `palette.reExtractTooltip` | 依目前小卡的可視範圍重新提取 3 個主要色票 | 現在表示中のトリミング範囲から3色を抽出 | 현재 보이는 포카 영역에서 대표 3색 다시 추출 | Re-extract 3 colors from the current visible crop |
| `palette.applyAllBtn` | 一鍵套色 | 全体に適用 | 전체 적용 | Apply All |
| `palette.applyAllDone` | 已套色 | 適用済み | 적용 완료 | Applied |
| `palette.applyAllTooltip` | 將目前顯示的 60:30:10 配方重新套用至整張卡套（保留目前配件位置與數量） | 現在の 60:30:10 配色をケース全体に反映（パーツ配置はそのまま） | 현재 60:30:10 배색을 전체 프레임과 파츠에 적용 (배치 유지) | Re-apply current 60:30:10 palette to the whole frame & charms |
| `palette.step1Title` | 1. 選擇應援基準色 | 1. ベースの推し色を選ぶ | 1. 기준 최애색 선택 | 1. Pick Base Color |
| `palette.step2Title` | 2. 套用風格配方 | 2. 配色スタイルを選ぶ | 2. 스타일 배색 적용 | 2. Pick a Color Style |
| `palette.customSeedBtn` | 自訂主色 | カスタム色 | 직접 선택 | Custom |
| `palette.customSeedShort` | 自訂 | カスタム | 직접 | Custom |
| `palette.customSeedOpenTitle` | 自由挑選或輸入基準應援色碼 | 好きなカラーコードから配色を生成 | 원하는 HEX 코드로 배색 생성 | Pick or type a custom base hex color |
| `palette.customSeedPickerAria` | 選擇自訂應援基準色 | ベースの推し色を選択 | 기준 최애색 선택 | Pick custom base color |
| `palette.customSeedHexAria` | 輸入自訂應援基準色 Hex | ベースの推し色 HEX を入力 | 기준 최애색 HEX 입력 | Enter custom base hex color |
| `palette.customRecipeName` | 自訂配方 | カスタム | 직접 배색 | Custom |
| `palette.customRecipeTagline` | 自選 60:30:10 三色，自由配出你的專屬應援色票 | 60:30:10 の3色を自由に組んでオリジナル配色を作成 | 60:30:10 세 가지 색을 원하는 대로 조합 | Customize your own 60:30:10 three-color recipe |
| `palette.customRecipeHint` | 點下方三格色塊或輸入 Hex 直接微調 60 / 30 / 10 配方 | 下の3色をタップ、または HEX 入力で調整 | 아래 3칸을 눌러 60 / 30 / 10 색상을 직접 수정하세요 | Tap the 3 swatches below or enter hex codes to customize |
| `palette.customRecipeSlotPickerAria` | 選擇自訂配方 {ratio}% 顏色 | カスタム配色 {ratio}% の色を選択 | 직접 배색 {ratio}% 색상 선택 | Pick {ratio}% custom recipe color |
| `palette.customRecipeSlotHexAria` | 輸入自訂配方 {ratio}% Hex 色碼 | カスタム配色 {ratio}% の HEX を入力 | 직접 배색 {ratio}% HEX 입력 | Enter {ratio}% custom recipe hex |
| `palette.customRecipeEyedropperAria` | 吸色管直接吸取 {ratio}% 顏色 | スポイトで {ratio}% の色を取得 | 스포이드로 {ratio}% 색상 추출 | Eyedropper for {ratio}% color |
| `palette.customRecipePickingHint` | 吸色中：點任一色票直接填入 {ratio}% | 取得中：好きな色をタップして {ratio}% に反映 | 추출 중: 원하는 색상을 탭해 {ratio}%에 적용 | Picking: tap any swatch to fill {ratio}% |
| `palette.copyHexTitle` | 點擊複製色碼 {hex} | クリックで {hex} をコピー | 클릭하여 {hex} 복사 | Click to copy {hex} |
| `palette.copiedBadge` | 已複製 | コピー済 | 복사됨 | Copied |
| `palette.ratioPrimary` | 主色 60% | メイン 60% | 메인 60% | Main 60% |
| `palette.ratioSecondary` | 配色 30% | サブ 30% | 서브 30% | Secondary 30% |
| `palette.ratioAccent` | 點綴 10% | アクセント 10% | 포인트 10% | Accent 10% |
| `palette.expandCuratedBtn` | 展開更多靈感配色 | もっと配色カタログを見る | 추천 배색 더 보기 | More Inspiration Palettes |
| `palette.curatedMoodAria` | 靈感配色分類 | 配色カタログのテイスト分類 | 추천 배색 무드 분류 | Inspiration mood categories |
| `palette.bestMatchBadge` | 最搭 | 相性◎ | 찰떡 | Best |
| `palette.goPartColorPrompt` | 想單獨改底層邊框或單顆配件顏色？ | 枠やリボン1つだけ色を変えたいですか？ | 테두리나 파츠 하나만 색을 바꾸고 싶나요? | Want to recolor just one frame layer or charm? |
| `palette.goPartColorCta` | 前往單件換色 → | パーツ別 → | 개별 색상 → | Single Part → |
| `palette.paintingTargetPrefix` | 正在上色： | 選択中： | 색상 변경:  | Coloring:  |
| `palette.targetKindBorder` | 固定邊框 | 固定枠 | 고정 테두리 | Frame |
| `palette.targetKindOverlay` | 卡套透明片 | クリアシート | 투명 필름 | Clear Overlay |
| `palette.targetKindDecor` | 裝飾配件 | パーツ | 데코 파츠 | Charm |
| `palette.tintStatusActive` | 偏色 {hex} | フィルター {hex} | 색감 {hex} | Tint {hex} |
| `palette.tintStatusOriginal` | 原圖色彩 | 元の色 | 원본 색상 | Original |
| `palette.colorStatusNormal` | {hex} | {hex} | {hex} | {hex} |
| `palette.dualChannelGroupAria` | 雙色配件選色部位切換 | 2色パーツの色変更部位を切替 | 투톤 파츠 색상 부위 전환 | Switch two-tone charm part |
| `palette.tintStrengthLabel` | 偏色強度 | 色の濃さ | 색감 강도 | Tint Strength |
| `palette.tintStrengthShort` | 強度 | 濃さ | 강도 | Tint |
| `palette.tintStrengthAria` | 調整偏色濾鏡強度 | カラーフィルターの濃さを調整 | 색감 강도 조절 | Adjust color tint strength |
| `palette.restoreOriginalBtn` | 原色 | 元の色 | 원본 | Reset |
| `palette.restoreOriginalShort` | 原色 | 元の色 | 원본 | Reset |
| `palette.noTargetMobileHint` | 點畫布邊框或配件即可換色 | 枠やパーツをタップして色を選択 | 테두리나 파츠를 탭한 뒤 색을 고르세요 | Tap a frame or charm on canvas to color |
| `palette.noTargetDesktopTitle` | 未選取物件 | パーツ未選択 | 파츠 미선택 | No part selected |
| `palette.noTargetDesktopSub` | 點畫布上的邊框或配件即可單獨換色 | キャンバス上の枠やパーツをクリックして個別に色変更 | 캔버스의 테두리나 파츠를 클릭해 개별 색상 변경 | Click any frame or charm on canvas to recolor |
| `palette.ribbonPatternTitle` | 緞帶花色／紋理 | リボン柄・素材感 | 리본 패턴 / 원단 | Ribbon Pattern & Fabric |
| `palette.ribbonPatternHint` | 即時預覽並同步匯出 | リアルタイム反映＆画像保存対応 | 실시간 미리보기 및 내보내기 연동 | Shown in live preview & exports |
| `palette.ribbonPatternChannelHint` | 目前套用於「{channel}」 | 適用先：「{channel}」 | 적용 부위: "{channel}" | Editing "{channel}" |
| `palette.customTextureTitle` | 自訂材質紋理 | カスタム柄画像 | 커스텀 패턴 이미지 | Custom Texture |
| `palette.customTextureUploadBtn` | 上傳材質紋理圖 | 柄画像を読み込む | 패턴 이미지 업로드 | Upload Texture Image |
| `palette.customTextureChangeBtn` | 更換 | 変更 | 변경 | Change |
| `palette.customTextureRemoveAria` | 移除自訂材質紋理圖 | カスタム柄画像を削除 | 커스텀 패턴 이미지 제거 | Remove custom texture image |
| `palette.customTextureScaleLabel` | 紋理縮放 | 柄サイズ | 패턴 크기 | Pattern Scale |
| `palette.customTextureScaleAria` | 調整自訂材質紋理大小 | カスタム柄のサイズを調整 | 커스텀 패턴 크기 조절 | Adjust custom texture scale |
| `palette.customTextureInputAria` | 上傳自訂材質紋理圖片 | カスタム柄画像を読み込む | 커스텀 패턴 이미지 업로드 | Upload custom texture image |
| `palette.groupRecipeColors` | 應援配方 | 推し配色 | 배색 레시피 | Palette |
| `palette.groupCardColors` | 小卡主色 | トレカ抽出 | 포카 추출색 | Card Colors |
| `palette.commonColorsTitle` | 常用色 | 定番色 | 자주 쓰는 색 | Essentials |
| `palette.commonColorsHint` | 點白恢復白底黑邊 | 白で元の白黒線画に戻す | 화이트 선택 시 기본 선화 복원 | White restores clean line art |
| `palette.applyCommonAria` | 套用{name} {hex} | {name} ({hex}) を適用 | {name} ({hex}) 적용 | Apply {name} {hex} |
| `palette.applyRecipeColorTitle` | 套用應援配方 {name} ({hex}) | 推し配色 {name} ({hex}) を適用 | 배색 레시피 {name} ({hex}) 적용 | Apply palette color {name} ({hex}) |
| `palette.applyCardColorTitle` | 套用小卡主色 {index} ({hex}) | トレカ抽出色 {index} ({hex}) を適用 | 포카 추출색 {index} ({hex}) 적용 | Apply card color {index} ({hex}) |
| `palette.customPartToggleBtn` | 自訂色 | 色指定 | 색지정 | Hex |
| `palette.customPartToggleTitle` | 開啟自訂色盤與最近自訂色 | カラーピッカーと履歴を開く | 직접 색상 선택 및 최근 색상 열기 | Open custom hex picker and recent colors |
| `palette.customPartTitle` | 自訂色碼 | カスタム HEX | 직접 HEX | Custom Hex |
| `palette.customPartPickerAria` | 選擇此部件自訂顏色 | パーツの色を選択 | 선택 파츠 색상 선택 | Pick custom color for this part |
| `palette.customPartHexAria` | 手動輸入此部件 Hex 色碼 | パーツの HEX コードを入力 | 선택 파츠 HEX 코드 입력 | Enter hex code for this part |
| `palette.applyBtn` | 套用 | 適用 | 적용 | Apply |
| `palette.recentCustomTitle` | 最近套用自訂色 | 最近使ったカスタムカラー | 최근 사용한 커스텀 색 | Recent Custom Colors |
| `palette.recentCustomAria` | 最近使用的自訂色 | 最近使ったカスタムカラー | 최근 사용한 커스텀 색 | Recent custom colors |
| `palette.recentCustomEmpty` | 尚無用過的自訂色 | 履歴なし | 최근 기록 없음 | No recent colors |
| `palette.applyRecentAria` | 套用最近自訂色 {hex} | 最近使った色 {hex} を適用 | 최근 커스텀 색 {hex} 적용 | Apply recent custom color {hex} |
| `palette.swatchRoleFocus` | 焦點 | 主役 | 메인 | Focus |
| `palette.swatchRolePop` | 跳色 | 差し色 | 포인트 | Pop |
| `palette.swatchRoleAmbient` | 氛圍 | ベース | 무드 | Mood |
| `palette.swatchRoleDefault` | 主色 | 抽出 | 추출 | Main |
| `palette.swatchRoleLightExt` | 淺階 | 明るめ | 라이트 | Light |
| `palette.swatchRoleDarkExt` | 深階 | 深め | 딥톤 | Deep |

### 2.8 卡套內透明片面板（overlay）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `overlay.sectionTitle` | 卡套內透明片 | クリアシート | 내부 투명 필름 | Clear Overlay |
| `overlay.privacyHint` | 塞於底圖之上、所有裝飾之下 | トレカのすぐ上・枠とパーツの下に重なります | 포카 바로 위 · 테두리와 파츠 아래 배치 | Sits above your photo, beneath frame & charms |
| `overlay.builtinTitle` | 內建透明片款式 | 収録シートデザイン | 기본 제공 필름 | Built-in Overlays |
| `overlay.uploadBtn` | 上傳自訂透明片 | シート画像を追加 | 커스텀 필름 올리기 | Upload Custom Overlay |
| `overlay.replaceUploadBtn` | 更換自訂透明片 | シート画像を変更 | 필름 이미지 변경 | Replace Custom Overlay |
| `overlay.uploadInputAria` | 上傳自定義全版透明底圖 | カスタムクリアシート画像を読み込む | 커스텀 전체 투명 필름 업로드 | Upload custom full-card clear overlay |
| `overlay.removeBtn` | 移除透明片 | シートを外す | 필름 제거 | Remove Overlay |
| `overlay.removeAria` | 移除卡套內透明片 | ケース内クリアシートを削除 | 내부 투명 필름 제거 | Remove clear overlay |
| `overlay.uploadedBadge` | 自訂上傳 | カスタム | 업로드 | Uploaded |
| `overlay.builtinBadge` | 內建款式 | 収録 | 기본 | Built-in |
| `overlay.opacityLabel` | 透明片不透明度 | シート不透明度 | 필름 불투명도 | Overlay Opacity |
| `overlay.opacityAria` | 調整卡套內透明片不透明度 | クリアシートの不透明度を調整 | 투명 필름 불투명도 조절 | Adjust clear overlay opacity |
| `overlay.zoomLabel` | 透明片縮放 | シート拡大率 | 필름 확대/축소 | Overlay Zoom |
| `overlay.zoomAria` | 調整卡套內透明片縮放比例 | クリアシートの拡大率を調整 | 투명 필름 크기 조절 | Adjust clear overlay zoom |
| `overlay.resetAlignBtn` | 重設對位 | 位置リセット | 위치 초기화 | Reset Position |
| `overlay.tintActiveHint` | 已套用偏色 {hex} · 切至「透明片」模式點調色盤可隨時換色 | カラーフィルター {hex} 適用中 ·「シート」モードで配色パネルから変更可 | 색감 {hex} 적용 중 · '필름' 모드에서 배색 탭을 눌러 변경 | Tint {hex} · switch to "Overlay" mode & pick a color to recolor |
| `overlay.tintOriginalHint` | 原色透明片 · 切至「透明片」模式後點調色盤可直接套偏色 | フィルターなし ·「シート」モードにして色タップで色味を変えられます | 원본 상태 · '필름' 모드에서 배색을 탭하면 색감을 입힐 수 있어요 | Original colors · switch to "Overlay" mode & pick a color to tint |
| `overlay.openTintPaletteBtn` | 前往調色盤調偏色 | 配色パネルで色味調整 | 배색 탭에서 색감 조정 | Recolor in Colors Tab |
| `overlay.emptyHint` | 可選用上方內建閃膜／相框，或上傳透明 PNG 疊於偶像小卡表面。 | 上のホロ／レース枠を選ぶか、透過PNGをトレカの上に重ねられます。 | 위의 기본 홀로그램/프레임을 고르거나 투명 PNG를 포카 위에 겹쳐 보세요. | Pick a holographic/lace preset above or upload a transparent PNG overlay. |

### 2.9 PNG 施工圖匯出與社群分享彈窗（exportModal）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `exportModal.dialogAria` | 匯出設計圖與社群分享 | デザイン画像の保存とSNSシェア | 디자인 내보내기 및 SNS 공유 | Export design card and share |
| `exportModal.title` | 設計圖匯出與社群分享 | デザイン画像保存＆SNSシェア | 디자인 이미지 저장 & SNS 공유 | Export Design Card & Share |
| `exportModal.subtitle` | 1080×1350 無標題純畫布＋高頻色票（適配 IG / X / Threads 置中縮圖） | 1080×1350 タイトルなしシンプルカード（使用カラー5色・IG / X / Threads 対応） | 1080×1350 타이틀 없는 심플 카드 (주요 5색 포함 · IG / X / Threads 최적화) | 1080×1350 clean canvas + top 5 colors (centered for IG / X / Threads) |
| `exportModal.previewImgAlt` | {carrier}試妝設計圖 PNG | {carrier} デコデザイン画像 PNG | {carrier} 탑꾸 디자인 PNG | {carrier} deco design PNG |
| `exportModal.closeAria` | 關閉視窗 | 閉じる | 창 닫기 | Close modal |
| `exportModal.renderingText` | 正在本機合成 1080×1350 高解析設計圖... | 1080×1350 高解像度レシピ画像を生成中... | 1080×1350 고화질 도안 이미지를 생성하는 중... | Creating 1080×1350 design card on your device... |
| `exportModal.retryBtn` | 重新產生設計圖 | 画像を再生成 | 다시 생성 | Regenerate |
| `exportModal.downloadPngBtn` | 下載 PNG 設計圖 | PNG画像を保存 | 도안 PNG 저장 | Download PNG |
| `exportModal.systemShareBtn` | 系統分享（帶圖） | 画像付きでシェア | 이미지와 함께 공유 | Share with Image |
| `exportModal.iosLongPressTip` | iPhone Safari / LINE 內建瀏覽器若點擊下載未反應，直接「長按上方設計圖 → 加入照片」即可儲存！ | iPhone Safari / LINE内ブラウザで保存できない場合は、上の画像を「長押し → 写真に保存」してください。 | iPhone Safari / 인앱 브라우저에서 다운로드가 안 될 경우 위 이미지를 길게 눌러 "사진에 저장"해 주세요! | On iOS Safari or in-app browsers, if download does not trigger, long-press the image above and choose "Save to Photos". |
| `exportModal.shareSectionTitle` | 一鍵分享到推活社群 | 推し活SNSへかんたん投稿 | 덕질 SNS 원클릭 공유 | Share Your Design |
| `exportModal.includeRecipeToggleLabel` | 分享內文帶入同款配方網址 | 投稿文に同じレシピURLを含める | 공유 문구에 내 레시피 링크 포함 | Include shareable recipe link in caption |
| `exportModal.includeRecipeSwitchAria` | 切換分享內文是否帶入同款配方網址 | 投稿文にレシピURLを含めるかを切り替え | 공유 문구에 레시피 링크 포함 여부 전환 | Toggle including shareable recipe link in caption |
| `exportModal.includeRecipeToggleOnSub` | 對方點連結就能一鍵套用你的排版與配色試妝（不含私人照片） | リンクから同じ配置＆配色をそのまま再現可能（写真は非公開） | 링크를 열면 같은 배치와 배색으로 바로 미리보기 가능 (사진 제외) | Others can click to load your exact layout & colors (photo stays private) |
| `exportModal.includeRecipeToggleOffSub` | 僅附網站首頁與文字介紹，不帶入配方參數 | サイトトップURLのみ載せ、レシピ情報は含めません | 사이트 기본 주소만 공유 (배치·배색 레시피 제외) | Share the studio link only (without your layout) |
| `exportModal.recipePrivacyNote` | 連結僅記錄配色、邊框與內建配件排版，**不包含**你的小卡照片、自訂圖片或個人資訊。 | リンクには配色・枠・収録パーツ配置のみが含まれ、トレカ写真・カスタム画像・個人情報は**一切含まれません**。 | 링크에는 배색·테두리·기본 파츠 배치만 저장되며, 포토카드 사진·커스텀 이미지·개인정보는 **포함되지 않습니다**. | This link only saves colors, frame settings, and built-in charms—it **never includes** your photocard, custom images, or personal data. |
| `exportModal.nonShareableWarning` | 注意：畫板上的 {detail} 屬本機檔案，基於隱私不會寫入分享網址；其餘風格、配色與內建配件皆會完整還原。 | ※ {detail} はローカル画像のためURLには含まれません。その他の枠・配色・収録パーツはすべて復元されます。 | 참고: {detail}은(는) 로컬 파일이므로 개인정보 보호상 링크에 포함되지 않습니다. 나머지 배치와 배색은 그대로 복원됩니다. | Note: {detail} won't be included in the link (local files stay private). Your built-in frame, colors & charms will still load. |
| `exportModal.nonShareableDecor` | {count} 件自訂上傳配件 | カスタム画像パーツ {count} 点 | 커스텀 파츠 {count}개 | {count} custom charm(s) |
| `exportModal.nonShareableOverlay` | 1 張自訂上傳透明片 | カスタムクリアシート 1 枚 | 커스텀 필름 1장 | 1 custom overlay |
| `exportModal.nonShareableFabric` | 1 張自訂材質紋理 | カスタム柄画像 1 枚 | 커스텀 패턴 이미지 1장 | 1 custom texture image |
| `exportModal.recipeLinkLabel` | 同款配方網址 | 再現用レシピURL | 레시피 공유 링크 | Shareable Recipe URL |
| `exportModal.copyRecipeBtn` | 複製配方連結 | URLコピー | 링크 복사 | Copy Link |
| `exportModal.copiedShort` | 已複製 | コピー済 | 복사됨 | Copied |
| `exportModal.shareCopyLabel` | 自動帶入之分享短文（可自由修改） | 投稿テンプレート文（自由に編集できます） | 자동 생성 공유 문구 (자유롭게 수정 가능) | Pre-filled Caption (editable) |
| `exportModal.copyTextBtn` | 複製內文 | 本文コピー | 문구 복사 | Copy Text |
| `exportModal.platformThreadsNote` | 開啟發文頁帶入短文 | 投稿画面を開いて本文入力 | 글쓰기 화면으로 문구 전달 | Open composer with caption |
| `exportModal.platformXNote` | 開啟推文頁帶入短文 | ポスト作成画面を開く | X 게시물 작성 화면 열기 | Open X post composer |
| `exportModal.platformIgNote` | 系統帶圖分享／存圖貼文 | 画像保存してInstagramへ | 이미지 저장 후 인스타그램 공유 | Save image to post on IG |
| `exportModal.platformLineNote` | 開啟 LINE 分享傳給同擔 | LINEで推し仲間に共有 | LINE으로 친구에게 공유 | Share via LINE chat |
| `exportModal.privacyFooter` | 所有圖片合成皆在你的裝置完成，小卡照片絕不外傳。 | 画像はすべてお使いの端末で生成され、トレカ写真は外部送信されません。 | 모든 이미지 합성은 기기 내에서 처리되며 포카 사진은 절대 전송되지 않습니다. | Rendered 100% on your device. Your photocard is never uploaded. |
| `exportModal.statusDownloaded` | 已下載設計圖 PNG！ | レシピPNG画像を保存しました！ | 도안 PNG 이미지를 저장했습니다! | Design card PNG downloaded! |
| `exportModal.statusTextCopied` | 已複製分享內文！ | 投稿文をコピーしました！ | 공유 문구를 복사했습니다! | Caption copied! |
| `exportModal.statusRecipeCopied` | 已複製同款配方網址！ | レシピURLをコピーしました！ | 레시피 링크를 복사했습니다! | Recipe link copied! |
| `exportModal.statusCopyFallback` | 請手動全選上方欄位複製。 | 上の入力欄から手動でコピーしてください。 | 위 입력창에서 직접 복사해 주세요. | Please copy the text manually from the field above. |
| `exportModal.statusSharedWithImg` | 已透過系統分享送出設計圖與內文！ | 共有シートから画像と本文を送信しました！ | 시스템 공유로 이미지와 문구를 전달했습니다! | Shared image and caption via system share! |
| `exportModal.statusClipboardAndOpen` | 已自動將設計圖複製到剪貼簿並開啟 {platform}，貼上（Ctrl+V）即可發文！ | 画像をクリップボードにコピーし {platform} を開きました。貼り付け(Ctrl+V)で投稿できます！ | 이미지를 클립보드에 복사하고 {platform}을(를) 열었습니다. Ctrl+V로 붙여넣어 주세요! | Copied image & opened {platform}. Paste (Ctrl+V / ⌘V) to post! |
| `exportModal.statusDownloadedAndOpen` | 已下載設計圖並開啟 {platform} 發文頁，附加剛下載的圖片即可發文！ | 画像を保存し {platform} を開きました。保存画像を添付して投稿してください！ | 이미지를 저장하고 {platform}을(를) 열었습니다. 저장된 이미지를 첨부해 보세요! | Downloaded image & opened {platform}. Attach the PNG to post! |
| `exportModal.statusIgCopied` | 已複製分享內文與設計圖，請打開 Instagram 貼文使用！ | 本文と画像をコピーしました。Instagramを開いて投稿してください！ | 문구와 이미지를 복사했습니다. 인스타그램에서 바로 게시해 보세요! | Copied caption & image — open Instagram to post! |
| `exportModal.statusIgDownloaded` | 已複製內文並下載設計圖，請於 Instagram 貼文附加圖片！ | 本文をコピーし画像を保存しました。Instagram投稿に添付してください！ | 문구를 복사하고 이미지를 저장했습니다. 인스타그램에 첨부해 주세요! | Copied caption & saved PNG — attach it in Instagram! |
| `exportModal.canvasEyebrow` | 推活硬卡套試妝 · 設計圖 | 推し活 硬質ケースデコ · デザイン | TOPLOADER DECO STUDIO · DESIGN | TOPLOADER DECO STUDIO · DESIGN |
| `exportModal.canvasMainTitle` | {template} × {palette} | {template} × {palette} | {template} × {palette} | {template} × {palette} |
| `exportModal.canvasPaletteHeading` | 應援 60:30:10 配色配方 | 推し活 60:30:10 配色レシピ | 60:30:10 배색 레시피 | 60:30:10 Color Recipe |
| `exportModal.canvasExtraColorsLabel` | 畫板額外用色 | その他の使用色 | 추가 사용 색상 | Extra Colors Used |
| `exportModal.canvasMaterialsHeading` | 精簡施工材料清單 | 材料・パーツメモ | 간편 재료 리스트 | Supply List |
| `exportModal.canvasMaterialsCount` | 共 {count} 項 | 全 {count} 点 | 총 {count}종 | {count} items |
| `exportModal.canvasWatermarkSub` | 純本機免費試妝 · 照片零上傳 | 端末内完結・写真アップロード不要 | 100% 로컬 처리 · 사진 업로드 없음 | 100% Local & Free · Zero Photo Uploads |

### 2.10 A4 1:1 描圖輔助底紙彈窗與圖面文字（stencilModal）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `stencilModal.dialogAria` | 匯出 1:1 實體尺寸 {code} 描圖輔助底紙 | 1:1 実寸 {code} 配置ガイド台紙を保存 | 1:1 실물 크기 {code} 배치 가이드 내보내기 | Export 1:1 actual-size {code} placement guide |
| `stencilModal.title` | A4 一紙雙用：1:1 描圖底紙＋材料與步驟（{innerMm}） | A4 実寸1:1 配置ガイド＋材料＆手順シート（{innerMm}） | A4 1:1 실물 가이드 + 재료·진행 순서 ({innerMm}) | All-in-One A4 Guide: 1:1 Stencil, Supplies & Steps ({innerMm}) |
| `stencilModal.subtitle` | 含 1:1 成品對照、剪下對位底紙、採買材料清單與開工步驟 · 支援 PDF / PNG | 完成見本・カット用配置台紙・購入材料リスト・制作ステップを1枚に集約 · PDF / PNG対応 | 완성 시안, 오리기용 배치 도안, 재료 목록과 만들기 순서까지 한 장에 · PDF / PNG 지원 | 1:1 reference, cut-out placement guide, shopping checklist & craft steps · PDF / PNG export |
| `stencilModal.previewImgAlt` | A4 1:1 {code} 實體描圖輔助底紙預覽 | A4 1:1 {code} 実寸配置ガイド台紙プレビュー | A4 1:1 {code} 실물 배치 가이드 미리보기 | A4 1:1 {code} printable placement guide preview |
| `stencilModal.closeAria` | 關閉視窗 | 閉じる | 창 닫기 | Close modal |
| `stencilModal.renderingText` | 正在產生 A4 300 DPI 1:1 底紙... | A4 300 DPI 実寸1:1台紙を生成中... | A4 300 DPI 1:1 실물 도안을 생성하는 중... | Generating 300 DPI 1:1 A4 guide... |
| `stencilModal.retryBtn` | 重新產生底紙 | 台紙を再生成 | 도안 다시 생성 | Regenerate |
| `stencilModal.printModeLabel` | 列印配色模式 | 印刷カラー設定 | 인쇄 색상 모드 | Print Color Mode |
| `stencilModal.modeColorTitle` | 彩色雙用 | カラー印刷 | 컬러 인쇄 | Full Color |
| `stencilModal.modeColorSub` | 左彩圖對照＋右淡彩描圖 | 左フルカラー見本＋右うすめガイド | 왼쪽 컬러 시안 + 오른쪽 연한 가이드 | Color preview + light placement guide |
| `stencilModal.modeGrayTitle` | 黑白省墨 | 白黒エコ印刷 | 흑백 절약 인쇄 | B&W Ink Saver |
| `stencilModal.modeGraySub` | 超商黑白列印清晰線稿 | コンビニ白黒印刷向けくっきり線画 | 흑백 프린터용 선명한 라인 도안 | Crisp B&W outlines for monochrome printers |
| `stencilModal.privacyCardTitle` | 隱私保護（超商列印推薦） | プライバシー保護（コンビニ印刷に便利） | 개인정보 보호 (프린트 카페 추천) | Privacy Mode (Great for Print Shops) |
| `stencilModal.privacyHiddenBadge` | 已開啟隱私保護 | プライバシー保護ON | 개인정보 보호 ON | Privacy Mode ON |
| `stencilModal.privacyHiddenTitle` | 已隱藏小卡照片 | トレカ写真を隠す（ON） | 포카 사진 숨기기 (ON) | Photocard Hidden |
| `stencilModal.privacyShownTitle` | 左側對照圖顯示小卡照片 | トレカ写真を表示する | 포카 사진 함께 표시 | Show Photocard |
| `stencilModal.privacyHiddenSub` | 左側對照圖不含私人小卡，超商列印零隱私顧慮 | 左見本から写真を除外し、安心してコンビニ印刷できます | 왼쪽 시안에서 포카 사진을 제외해 외부 출력 시 안심 | Excludes your photo from the reference card for safe shop printing |
| `stencilModal.privacyShownSub` | 左側完整印出小卡與裝飾對位效果 | 左見本にトレカ写真とパーツ位置を合わせて印刷します | 왼쪽 시안에 포카 사진과 파츠 위치를 함께 인쇄 | Prints your photocard inside the left reference card |
| `stencilModal.downloadPdfBtn` | 下載 A4 列印用 PDF（推薦 1:1） | 印刷用 A4 PDF を保存（推奨 1:1） | 인쇄용 A4 PDF 저장 (1:1 인쇄 권장) | Download A4 PDF (Best for 1:1) |
| `stencilModal.ibonBtn` | 下載 PDF 並前往 7-11 ibon 雲端列印 | PDF保存＆印刷サービスを開く | PDF 저장 후 인쇄 | Download A4 PDF |
| `stencilModal.downloadPngBtn` | 下載 A4 PNG 圖檔 | A4 PNG 画像を保存 | A4 PNG 이미지 저장 | Download A4 PNG |
| `stencilModal.directPrintBtn` | 本機直接列印 | このまま印刷 | 바로 인쇄하기 | Print Directly |
| `stencilModal.craftShortcutHeading` | 動手做捷徑 | 制作サポート | 만들기 도우미 | Craft Shortcuts |
| `stencilModal.findMaterialsBtn` | 找材料 | 材料を探す | 재료 찾기 | Find Supplies |
| `stencilModal.watchTutorialBtn` | 看教學 | 作り方動画 | 제작 영상 | Tutorials |
| `stencilModal.watchTutorialTitle` | 在 YouTube 搜尋「{query}」 | YouTubeで「{query}」を検索 | YouTube에서 "{query}" 검색 | Search "{query}" on YouTube |
| `stencilModal.materialsDesignHeading` | 這張草稿的精準材料（{count} 項） | このレシピの材料リスト（{count}点） | 이 도안의 재료 목록 ({count}종) | Supplies for This Design ({count}) |
| `stencilModal.materialsToolsHeading` | 新手必備手作道具 | あると便利な基本道具 | 초보자 필수 도구 | Essential Craft Tools |
| `stencilModal.shopLinkBtn` | 逛賣場 | 探す | 찾기 | Shop |
| `stencilModal.affiliateDisclosure` | ※ 部分為合作賣場連結，購買價格不變 | ※ 一部にPR・提携リンクを含みます（購入価格は変わりません） | ※ 일부 제휴 링크가 포함될 수 있으며 구매 가격은 동일합니다 | ※ Some links are partner links; your price stays the same |
| `stencilModal.printTipTitle` | 7-11 ibon 印出精準 1:1 小撇步 | A4 1:1 実寸でズレずに印刷するコツ | A4 1:1 실제 크기로 정확하게 인쇄하는 팁 | Tips for Accurate 1:1 Printing |
| `stencilModal.printTipStep1` | 點上方綠色按鈕會先下載 A4 PDF 並開啟 print.ibon.com.tw，將 PDF 上傳即可拿取件碼。 | 上のボタンから A4 PDF を保存し、ご自宅プリンターまたはコンビニのネットプリント（ネップリ）へ登録します。 | 위 버튼으로 A4 PDF를 저장한 뒤 가정용 프린터 또는 무인 프린트기에서 열어 주세요. | Download the A4 PDF above to print at home or at a local print shop. |
| `stencilModal.printTipStep2` | 到門市 ibon 機台列印時選擇 A4、原尺寸／實際大小（勿勾選自動符合紙張）。 | 印刷設定は必ず「A4・実際のサイズ（100%）」を選び、「用紙に合わせる」のチェックを外してください。 | 인쇄 옵션에서 반드시 "A4 · 실제 크기(100%)"를 선택하고 "용지에 맞춤"을 해제하세요. | Set paper to A4 and scale to "Actual Size / 100%" (turn OFF "Fit to Page"). |
| `stencilModal.printTipStep3` | 印出後先拿直尺量左上角校準尺規確認 = 5.0 cm，沿粗虛線剪下 {innerMmCompact} 塞進空硬卡套即可照著貼！ | 印刷後に定規で左上の目盛りが = 5.0 cm あることを確認し、右の点線（{innerMmCompact}）を切って空ケースに挟めばOK！ | 출력 후 자로 왼쪽 상단 눈금이 정확히 5.0 cm인지 확인하고, 오른쪽 점선({innerMmCompact})을 오려 빈 탑로더에 넣으면 완성! | Check the top-left ruler to confirm it measures 5.0 cm, then cut along the {innerMmCompact} dashed box and slip it inside an empty toploader! |
| `stencilModal.mobileBrowserTip` | LINE／IG 內建瀏覽器若無法下載檔案，建議點右上角「以預設瀏覽器開啟（Safari / Chrome）」再下載 PDF，或長按左側預覽圖儲存。 | LINE / IG 内ブラウザで保存できない場合は、右上のメニューから Safari / Chrome で開いてお試しください。 | 인앱 브라우저에서 저장이 안 될 경우 Safari / Chrome으로 열어 다운로드해 주세요. | If an in-app browser blocks PDF downloads, open in Safari or Chrome first, or long-press the preview image. |
| `stencilModal.statusPdfDownloaded` | 已下載 1:1 A4 PDF！列印時請選「實際大小 100%」。 | 1:1 A4 PDF を保存しました！印刷時は「実際のサイズ 100%」を選んでください。 | 1:1 A4 PDF를 저장했습니다! 인쇄 시 "실제 크기 100%"를 선택해 주세요. | 1:1 A4 PDF downloaded! Print at 100% Actual Size. |
| `stencilModal.statusIbonOpened` | 已下載 A4 PDF 並開啟 ibon 上傳頁，請選取剛下載的 PDF！ | A4 PDF を保存しました。 | A4 PDF를 저장했습니다. | A4 PDF downloaded! |
| `stencilModal.statusPngDownloaded` | 已下載 300 DPI A4 PNG 底紙！ | 300 DPI A4 PNG 台紙を保存しました！ | 300 DPI A4 PNG 도안을 저장했습니다! | 300 DPI A4 PNG sheet downloaded! |
| `stencilModal.statusPrintPopupBlocked` | 瀏覽器攔截了列印視窗，請改用「下載 A4 PDF」開啟列印。 | 印刷ウィンドウがブロックされました。A4 PDF を保存して印刷してください。 | 인쇄 팝업이 차단되었습니다. A4 PDF를 저장해 인쇄해 주세요. | Print popup blocked. Download the A4 PDF to print instead. |
| `stencilModal.canvasTitle` | 1:1 實體施工對照 ＋ 描圖輔助底紙（A4 一紙雙用） | 1:1 実寸完成見本 ＋ デコ配置ガイド台紙（A4実寸シート） | 1:1 완성 시안 + 탑꾸 배치 도안 (A4 1장 구성) | 1:1 Reference + Cut-Out Placement Guide (2-in-1 A4) |
| `stencilModal.canvasSubtitle` | {template} × {palette} · 請務必以「A4 實際大小 100%」列印，勿勾選自動符合紙張 | {template} × {palette} · 必ず「A4 実際のサイズ 100%」で印刷（拡大縮小なし） | {template} × {palette} · 반드시 "A4 실제 크기 100%"로 인쇄하세요 (자동 맞춤 해제) | {template} × {palette} · Print on A4 at "100% Actual Size" (disable Fit to Page) |
| `stencilModal.canvasBadge` | A4 · 300 DPI · 1:1 | A4 · 300 DPI · 1:1 | A4 · 300 DPI · 1:1 | A4 · 300 DPI · 1:1 |
| `stencilModal.canvasRulerLabel` | ▲ 實體校準尺規（請用尺實測 = 5.0 cm） | ▲ 実寸チェック目盛り（定規で = 5.0 cm を確認） | ▲ 실물 크기 확인 눈금자 (자로 측정 = 5.0 cm) | ▲ Scale Check Ruler (Should measure 5.0 cm) |
| `stencilModal.canvasStepsHeading` | 一紙雙用施工步驟 | 使い方ガイド | 사용 방법 | How to Use |
| `stencilModal.canvasStep1` | ① 左邊保留當 1:1 完整成品對照圖；右邊沿粗虛線剪下 {innerMmCompact} 描圖底紙 | ① 左は1:1完成見本として机に置き、右の太点線（{innerMmCompact}）を切り抜きます | ① 왼쪽은 1:1 완성 시안으로 참고하고, 오른쪽 굵은 점선({innerMmCompact})을 따라 오려 주세요 | ① Keep left side as your 1:1 reference; cut out the right dashed box ({innerMmCompact}) |
| `stencilModal.canvasStep2` | ② 將描圖底紙塞進空白{carrier}，照輪廓與標記 ①②③ 黏貼／擠花，完成抽出換偶像小卡！ | ② 切り抜いた台紙を空の{carrier}に入れ、番号 ①②③ に合わせて貼れば完成！ | ② 오린 종이를 빈 {carrier} 안에 넣고 번호 ①②③ 위치에 맞춰 파츠를 붙여 완성하세요! | ② Slip the cut-out inside an empty {carrier}, place charms over markers ①②③, then swap in your photocard! |
| `stencilModal.canvasLeftHeading` | ◀ 左側：1:1 完整施工對照圖（保留放桌上參考） | ◀ 左側：1:1 完成見本（作業中の確認用） | ◀ 왼쪽: 1:1 완성 시안 (작업 참고용) | ◀ LEFT: 1:1 Finished Reference (Keep on Desk) |
| `stencilModal.canvasRightHeading` | ▶ 右側：1:1 描圖輔助底紙（✂ 剪下塞進空硬卡套） | ▶ 右側：1:1 配置ガイド台紙（✂ 切り抜いてケース内へ） | ▶ 오른쪽: 1:1 배치 가이드 (✂ 오려서 빈 탑로더에 삽입) | ▶ RIGHT: 1:1 Placement Guide (✂ Cut & Slip Inside) |
| `stencilModal.canvasPhotoHiddenLabel` | 小卡照片已隱藏（保護隱私） | トレカ写真非表示（プライバシー保護） | 포카 사진 숨김 (개인정보 보호) | Photocard Hidden (Privacy Mode) |
| `stencilModal.canvasLeftCaptionWithPhoto` | 1:1 成品參考（{outerMm} · 含小卡對照） | 1:1 完成見本（{outerMm} · 写真あり） | 1:1 완성 참고 ({outerMm} · 포카 포함) | 1:1 Reference ({outerMm} · with photo) |
| `stencilModal.canvasLeftCaptionNoPhoto` | 1:1 成品參考（{outerMm} · 純卡套外框） | 1:1 完成見本（{outerMm} · 枠のみ） | 1:1 완성 참고 ({outerMm} · 프레임만) | 1:1 Reference ({outerMm} · frame only) |
| `stencilModal.canvasRightSafeLabel` | 中央 {pct}% 臉部保留區 | 中央 {pct}% お顔エリア | 중앙 {pct}% 얼굴 안전 영역 | Center {pct}% Face Safe Area |
| `stencilModal.canvasRightCutLabel` | CUT {innerMm} ({code}) | CUT {innerMm} ({code}) | CUT {innerMm} ({code}) | CUT {innerMm} ({code}) |
| `stencilModal.canvasRightCaption` | ✂ 沿粗虛線剪下 {innerMm} 塞進空硬卡套 | ✂ 太点線 {innerMm} でカットして空ケースにセット | ✂ 굵은 점선({innerMm})을 따라 오려 빈 탑로더에 삽입 | ✂ Cut dashed {innerMm} & slip inside empty toploader |
| `stencilModal.canvasPaletteSection` | 應援 60:30:10 色票 | 60:30:10 推し配色 | 60:30:10 배색 컬러칩 | 60:30:10 Swatches |
| `stencilModal.canvasBordersSection` | 底層邊框色碼 | ベース枠カラー | 테두리 컬러 코드 | Frame Colors |
| `stencilModal.canvasPlacementHeading` | 表層配件 1:1 定位對照表（對齊右側標記 ①②③，共 {count} 件） | パーツ 1:1 配置リスト（右図の番号 ①②③ に対応・全 {count} 点） | 파츠 1:1 배치 목록 (오른쪽 번호 ①②③ 기준 · 총 {count}개) | 1:1 Charm Placement Key (Matches Markers ①②③ · {count} total) |
| `stencilModal.canvasPlacementEmpty` | 目前畫板未配置表層配件（可自由依外框輪廓黏貼） | パーツなし（枠ラインに沿って自由にデコれます） | 배치된 파츠 없음 (테두리 라인을 따라 자유롭게 꾸며 보세요) | No charms placed yet (decorate freely along frame lines) |
| `stencilModal.canvasPlacementOverflow` | ※ 尚有 {extra} 件配件未列出（所有標記點均已繪於右側底紙） | ※ 他 {extra} 点のパーツは省略（右ガイドには全点描画済み） | ※ 외 {extra}개 파츠 생략 (오른쪽 도안에는 전체 표기됨) | * {extra} more charm(s) not listed (all markers shown on guide) |
| `stencilModal.canvasOriginalColor` | 原圖原色 | 元の色 | 원본 색상 | Original Image |
| `stencilModal.canvasTintedPrefix` | 偏色 {name} | カラー {name} | {name} 톤 | Tint {name} |
| `stencilModal.canvasMaterialsHeading` | 採買材料清單（共 {count} 項） | 購入材料リスト（全 {count} 点） | 재료 쇼핑 리스트 (총 {count}종) | Shopping Checklist ({count} items) |
| `stencilModal.canvasToolsPrefix` | 必備道具： | 基本道具： | 필수 도구:  | Tools:  |
| `stencilModal.canvasCraftStepsHeading` | 動手做開工步驟 | かんたん制作ステップ | 만들기 진행 순서 | Quick Craft Steps |
| `stencilModal.canvasFooterNote` | 純本機產生 · 小卡照片零上傳 · 請以實際大小 100% 列印並實測 5cm 尺規 | 端末内生成・写真送信ゼロ · 100%原寸印刷後に 5cm 目盛りをご確認ください | 100% 로컬 생성 · 사진 업로드 없음 · 100% 실제 크기 인쇄 후 5cm 눈금 확인 | 100% Local · Zero Uploads · Print at 100% Actual Size & verify 5 cm ruler |

### 2.11 社群分享預填文案與 Hashtags（share）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `share.lineIntro` | 剛幫本命配好一套【{template} × {palette}】{carrier}設計圖（共 {count} 件配件）✨ | 推し用に【{template} × {palette}】の{carrier}レシピを作ったよ（パーツ{count}点）✨ | 최애 포카 [{template} × {palette}] {carrier} 탑꾸 도안 완성 (파츠 {count}개) ✨ | Made a {template} × {palette} {carrier} design ({count} charms) ✨ |
| `share.linePalette` | 60:30:10 配色：{pName} {pHex} / {sName} {sHex} / {aName} {aHex} | 60:30:10 配色：{pName} {pHex} / {sName} {sHex} / {aName} {aHex} | 60:30:10 배색: {pName} {pHex} / {sName} {sHex} / {aName} {aHex} | 60:30:10 Palette: {pName} {pHex} / {sName} {sHex} / {aName} {aHex} |
| `share.lineRecipeCta` | 點連結直接套用我的同款配方試妝 👉 {url} | このリンクから同じ配置＆配色を試せるよ 👉 {url} | 링크를 열면 똑같은 배치와 배색으로 바로 꾸며 볼 수 있어요 👉 {url} | Try my exact layout & palette 👉 {url} |
| `share.lineSiteCta` | 免費本機試妝做自己的咕卡配方 👉 {url} | 写真送信なしで無料デコシミュレーション 👉 {url} | 사진 업로드 없는 무료 탑꾸 시뮬레이터 👉 {url} | Design your own toploader deco free (no uploads) 👉 {url} |
| `share.hashtags` | #推活 #咕卡 #B8硬卡套 #痛卡套 | #硬質ケースデコ #トレカデコ #トレカケースデコ #推し活 | #탑꾸 #포카꾸미기 #리본탑꾸 #탑로더꾸미기 | #toploaderdeco #polco #photocarddeco #kpopdiy |

### 2.12 材料清單與在地化採購單位（materials）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `materials.baseCarrierName` | {code} 雙面覆膜硬卡套 | {code} 硬質カードケース（両面保護フィルム） | {code} 양면 보호필름 탑로더 | {code} Clear Toploader |
| `materials.baseCarrierQty` | 1 個（外框 {outerMm}） | 1 枚（外寸 {outerMm}） | 1개 (외경 {outerMm}) | 1 pc (Outer {outerMm}) |
| `materials.baseCarrierColor` | 高透明 | クリア | 투명 | Clear |
| `materials.outerLaceName` | 底層寬版大蕾絲裙邊（{color}） | 土台ワイドレース（{color}） | 바깥 와이드 레이스 프릴 ({color}) | Wide Ruffle Lace Trim ({color}) |
| `materials.outerLaceQty` | 約 65cm（買 1 碼 · 寬 2.5～3cm） | 約 65cm（1m 目安・幅 2.5〜3cm） | 약 65cm (1마/1m 권장 · 폭 2.5~3cm) | ~0.7 yd / 65 cm (buy 1 yd · 2.5–3 cm wide) |
| `materials.ribbonOuterDualPrefix` | 外層 | 外側 | 바깥층 | Outer |
| `materials.ribbonOuterSinglePrefix` | 寬版 | 幅広 | 와이드 | Wide |
| `materials.ribbonOuterName` | {prefix}打褶緞帶裙邊（{pattern}{color}） | {prefix}フリルリボン（{pattern}{color}） | {prefix} 프릴 리본 ({pattern}{color}) | {prefix} Pleated Ribbon ({pattern}{color}) |
| `materials.ribbonOuterQty` | 手摺約 90cm（買 1 碼 · 現成褶 60cm） | 平リボン約 95cm（1m 目安・フリル済 60cm） | 직접 주름잡기 약 95cm (1마·1m / 기성 프릴 60cm) | ~1 yd / 95 cm (~60 cm if pre-pleated) |
| `materials.fabricBorderName` | 平布套包邊布料（{pattern}{color}） | 生地・布カバー（{pattern}{color}） | 패브릭 커버 원단 ({pattern}{color}) | Flat Fabric Cover Cloth ({pattern}{color}) |
| `materials.fabricBorderQty` | 約 15×20cm 拼布／小花布 1 塊 | 約 15×20cm カットクロス（1 枚） | 약 15×20cm 컷 원단 1장 | ~15×20 cm fabric swatch (1 pc) |
| `materials.ribbonMidName` | 內層疊加緞帶裙邊（{pattern}{color}） | 内側重ねフリルリボン（{pattern}{color}） | 안쪽 레이어드 프릴 리본 ({pattern}{color}) | Inner Pleated Ribbon ({pattern}{color}) |
| `materials.ribbonMidQty` | 手摺約 85cm（買 1 碼 · 現成褶 55cm） | 平リボン約 85cm（1m 目安・フリル済 55cm） | 직접 주름잡기 약 85cm (1마·1m / 기성 프릴 55cm) | ~1 yd / 85 cm (~55 cm if pre-pleated) |
| `materials.innerSatinName` | 內側細緞帶滾邊（{pattern}{color}） | 内枠細サテンリボン（{pattern}{color}） | 안쪽 얇은 새틴 리본 마감 ({pattern}{color}) | Inner Narrow Satin Ribbon ({pattern}{color}) |
| `materials.innerSatinQty` | 約 45cm（買 1 碼夠用 · 寬 6～9mm） | 約 45cm（50cm 目安・幅 6〜9mm） | 약 45cm (50cm/1마 권장 · 폭 6~9mm) | ~0.5 yd / 45 cm (6–9 mm satin trim) |
| `materials.innerLaceName` | 內側細蕾絲滾邊（{color}） | 内枠細レース（{color}） | 안쪽 얇은 레이스 마감 ({color}) | Inner Narrow Lace Trim ({color}) |
| `materials.innerLaceQty` | 約 45cm（買 1 碼夠用 · 寬 8～12mm） | 約 45cm（50cm 目安・幅 8〜12mm） | 약 45cm (50cm/1마 권장 · 폭 8~12mm) | ~0.5 yd / 45 cm (8–12 mm slim lace) |
| `materials.creamDualName` | 雙色交錯荷葉擠花奶油膠（{colorA}／{colorB}） | 2色フリル絞りデコホイップ（{colorA}／{colorB}） | 투톤 프릴 데코덴 크림 ({colorA}/{colorB}) | Two-Tone Decoden Cream ({colorA} / {colorB}) |
| `materials.creamDualQty` | 2 管各 15g ＋ 荷葉花嘴 | 15g × 2本 ＋ フリル口金 | 15g × 2개 + 프릴 깍지 | 2 × 15g tubes + ruffle tip |
| `materials.creamSingleName` | 單色荷葉擠花奶油膠（{colorA}） | 単色フリル絞りデコホイップ（{colorA}） | 단색 프릴 데코덴 크림 ({colorA}) | Single-Color Decoden Cream ({colorA}) |
| `materials.creamSingleQty` | 1 管約 25g ＋ 荷葉花嘴 | 約 25g × 1本 ＋ フリル口金 | 약 25g × 1개 + 프릴 깍지 | 1 × 25g tube + ruffle tip |
| `materials.koreanBaseName` | 細鑽金屬邊框飾條（{color}） | ラインストーンチェーン（{color}） | 슬림 큐빅 체인 ({color}) | Rhinestone Chain Trim ({color}) |
| `materials.koreanBaseQty` | 約 38cm（四周框邊 · 建議備 45cm） | 約 38cm（50cm 目安・外周用） | 약 38cm (50cm 권장 · 테두리용) | ~15 in / 38 cm (buy 0.5 yd / 45 cm) |
| `materials.koreanGemsName` | 切面水鑽／爪鑽亮片（{color}） | 爪付きラインストーン（{color}） | 커팅 큐빅 / 네일 스톤 ({color}) | Flatback Rhinestones ({color}) |
| `materials.koreanGemsQty` | 約 30～40 顆 | 約 30〜40 粒 | 약 30~40개 | ~30–40 pcs |
| `materials.overlayName` | 卡套內透明片：{name} | ケース内シート：{name} | 내부 필름: {name} | Clear Overlay / Sleeve: {name} |
| `materials.overlayBuiltinQty` | 1 張（內建透明片 · 塞入卡套內） | 1 枚（ケース内デコシート） | 1장 (기본 제공 투명 필름) | 1 sheet (deco sleeve / overlay) |
| `materials.overlayCustomQty` | 1 張（自訂透明片 · 不透明度 {pct}%） | 1 枚（カスタムシート・不透明度 {pct}%） | 1장 (커스텀 필름 · 불투명도 {pct}%) | 1 sheet (custom overlay · {pct}% opacity) |
| `materials.overlayColorTinted` | 偏色 {color} | カラー {color} | {color} 톤 | Tint {color} |
| `materials.overlayColorOriginal` | 原圖色彩 | 元の色 | 원본 색상 | Original |
| `materials.customDecorName` | 自定義配件（{name}） | カスタムパーツ（{name}） | 커스텀 파츠 ({name}) | Custom Charm ({name}) |
| `materials.customDecorQty` | 共 {count} 件 | {count} 個（ローカル画像） | {count}개 (로컬 이미지) | {count} pc(s) (local image) |
| `materials.customDecorColor` | 自訂原圖／偏色 | 元の色／フィルター | 원본/색감 | Original / Tint |
| `materials.decorItemQty` | 共 {count} 件 | {count} 個 | {count}개 | {count} pc(s) |
| `materials.pathBrushQty` | {count} 條（約 {cm}cm） | {count}本（約{cm}cm） | {count}줄 (약 {cm}cm) | {count} pcs (~{cm}cm) |
| `materials.colorListEtc` | 等 | ほか |  등 |  etc. |
| `materials.colorJoiner` | ／ | ／ | / |  /  |

### 2.13 錯誤防呆提示（errors）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `errors.invalidPhotoFile` | 請選擇圖片檔案（支援 JPG、PNG、WebP 等格式） | 画像ファイル（JPG / PNG / WebP など）を選択してください。 | 이미지 파일(JPG, PNG, WebP 등)을 선택해 주세요. | Please select an image file (JPG, PNG, WebP, etc.). |
| `errors.invalidCustomAccessoryFile` | 自定義配件僅支援圖片檔（推薦去背 PNG / WebP / SVG） | カスタムパーツは透過 PNG / WebP / SVG 画像に対応しています。 | 커스텀 파츠는 이미지 파일(투명 PNG / WebP / SVG 권장)만 지원합니다. | Custom charms require an image file (transparent PNG / WebP / SVG recommended). |
| `errors.invalidOverlayFile` | 全版透明片僅支援圖片檔（推薦透明背景 PNG / WebP / SVG） | クリアシートは画像ファイル（透過 PNG / WebP / SVG 推奨）に対応しています。 | 투명 필름은 이미지 파일(투명 PNG / WebP / SVG 권장)만 지원합니다. | Clear overlays require an image file (transparent PNG / WebP / SVG recommended). |
| `errors.invalidFabricFile` | 自訂材質僅支援圖片檔（JPG / PNG / WebP） | カスタム柄は画像ファイル（JPG / PNG / WebP など）に対応しています。 | 커스텀 패턴은 이미지 파일(JPG / PNG / WebP)만 지원합니다. | Custom textures require an image file (JPG / PNG / WebP). |
| `errors.customAccessoryLoadFailed` | 自定義配件圖片讀取失敗，請確認檔案未損毀。 | カスタムパーツ画像の読み込みに失敗しました。 | 커스텀 파츠 이미지를 불러오지 못했습니다. | Couldn't load the custom charm image. Please check the file and try again. |
| `errors.overlayLoadFailed` | 透明片圖片讀取失敗，請確認檔案未損毀。 | クリアシート画像の読み込みに失敗しました。 | 투명 필름 이미지를 불러오지 못했습니다. | Couldn't load the overlay image. Please check the file and try again. |
| `errors.fabricLoadFailed` | 自訂材質圖片讀取失敗，請確認檔案未損毀。 | カスタム柄画像の読み込みに失敗しました。 | 커스텀 패턴 이미지를 불러오지 못했습니다. | Couldn't load the custom texture image. Please check the file and try again. |
| `errors.extractFailed` | 取色過程發生錯誤，已套用預設應援色票。 | 色抽出に失敗したため、デフォルト配色を適用しました。 | 색상 추출 중 오류가 발생해 기본 배색을 적용했습니다. | Couldn't pull colors from the image. Applied the default palette instead. |
| `errors.exportFailed` | 設計圖合成失敗，請重新嘗試。 | レシピ画像の生成に失敗しました。もう一度お試しください。 | 도안 이미지 합성에 실패했습니다. 다시 시도해 주세요. | Failed to generate design card PNG. Please try again. |
| `errors.stencilFailed` | 1:1 描圖底紙產生失敗，請重新嘗試。 | 1:1 配置ガイド台紙の生成に失敗しました。もう一度お試しください。 | 1:1 A4 가이드 생성에 실패했습니다. 다시 시도해 주세요. | Failed to generate the 1:1 A4 placement guide. Please try again. |

### 2.14 頁尾、關於與隱私導覽（footer）

| Key | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `footer.infoBtnAria` | 開啟簡易使用說明 | かんたん使い方ガイドを開く | 간단 사용 가이드 열기 | Open quick guide |
| `footer.quickGuideTitle` | 簡易使用說明 | かんたん使い方ガイド | 간단 사용 가이드 | Quick Guide |
| `footer.quickGuideCloseAria` | 關閉使用說明 | ガイドを閉じる | 가이드 닫기 | Close guide |
| `footer.privacyCloseAria` | 關閉隱私權政策 | プライバシーポリシーを閉じる | 개인정보 처리방침 닫기 | Close privacy policy |
| `footer.openStandalonePage` | 獨立頁面開啟 | 別ページで開く | 단독 페이지로 열기 | Open full page |
| `footer.aboutGuide` | 關於與使用指南 | 使い方・サイト案内 | 소개 및 사용 가이드 | About & Guide |
| `footer.privacyPolicy` | 隱私權政策 | プライバシーポリシー | 개인정보 처리방침 | Privacy Policy |
| `footer.adLabel` | 廣告 | 広告 | 광고 | Advertisement |
| `footer.backToStudio` | 返回試妝工作室 | デコスタジオに戻る | 스튜디오로 돌아가기 | Back to Studio |
| `footer.siteInfoHeading` | 網站資訊 | サイト案内 | 사이트 안내 | Site Info |
| `footer.copyright` | © {year} MiruDeck · 全程本機運算，絕不上傳小卡 | © {year} MiruDeck · ブラウザ内完結・画像アップロードなし | © {year} MiruDeck · 브라우저 로컬 처리 · 사진 업로드 없음 | © {year} MiruDeck · 100% Local Processing · Zero Uploads |
| `footer.mobileShortCopyright` | © {year} MiruDeck | © {year} MiruDeck | © {year} MiruDeck | © {year} MiruDeck |

## 3. 風格、花色、透明片、配件與色系目錄（`src/i18n/catalog.ts`）

### 3.1 卡套風格套版（3 套）

| Template ID | 繁中 | 日本語 | 한국어 | English |
| :--- | :--- | :--- | :--- | :--- |
| `ribbon_ita` | **絲帶痛卡套風**（絲帶痛卡套）<br>三層可組合緞帶／蕾絲裙邊（大蕾絲底層、單／雙層緞帶裙邊、細緞帶或細蕾絲內框）與 6 款花色紋理。 | **フリルリボン風**（フリルリボン）<br>3層カスタム枠（土台レース・1〜2重フリルリボン・内枠細リボン/レース）＋6種リボン柄対応。 | **프릴 리본 탑꾸**（리본 탑꾸）<br>3단 조합 리본·레이스 테두리(바깥 레이스·1~2단 프릴·안쪽 마감)와 6종 리본 패턴 지원. | **Ruffle Ribbon Deco**（Ribbon Deco）<br>Customizable 3-layer ribbon & lace frame (outer lace, 1–2 layer pleated ribbon, inner trim) with 6 fabric patterns. |
| `cream_glue` | **奶油膠浮雕風**（奶油膠浮雕）<br>四周波浪荷葉擠花邊框（支援單色／雙色交錯）搭配黃金三角大配件。 | **ホイップデコ風**（ホイップデコ）<br>フリル口金の波型ホイップ枠（単色／2色交互）＋大きめパーツ配置。 | **데코덴 크림 탑꾸**（데코덴 크림）<br>프릴 깍지 웨이브 크림 테두리(단색·투톤)와 포인트 파츠 조합. | **Decoden Cream**（Decoden）<br>Ruffle-piped cream frame (single or two-tone) with statement charms. |
| `korean_guka` | **韓系貼紙咕卡風**（韓系貼紙咕卡）<br>細鑽金屬邊框飾條與亮片，搭配對角線貼紙與字母貼清爽留白構圖。 | **韓国風シールデコ**（韓国風シール）<br>ラインストーン枠＋対角線シール＆英字タグの抜け感レイアウト。 | **키치 스티커 탑꾸**（스티커 탑꾸）<br>슬림 큐빅 테두리와 대각선 스티커·레터링 태그의 깔끔한 여백 구도. | **Korean Sticker Deco**（Sticker Deco）<br>Polco-style slim rhinestone frame with airy diagonal stickers & word tags. |

### 3.2 緞帶花色／紋理（6 款）

| Pattern ID | 繁中（全名／短標） | 日本語 | 한국어 | English |
| :--- | :--- | :--- | :--- | :--- |
| `solid` | 素色緞面 / `素色` | 無地サテン / `無地` | 무지 새틴 / `무지` | Solid Satin / `Solid` |
| `gold_edge` | 兩側滾金線 / `滾金線` | ゴールドエッジ / `金ライン` | 골드 라인 / `골드선` | Gold Edge / `Gold` |
| `plaid` | 學院格紋 / `學院格` | タータンチェック / `タータン` | 타탄 체크 / `타탄` | Tartan Plaid / `Plaid` |
| `gingham` | 棋盤格 / `棋盤格` | ギンガムチェック / `ギンガム` | 깅엄 체크 / `깅엄` | Gingham / `Gingham` |
| `stripe` | 條紋 / `條紋` | ストライプ / `ストライプ` | 스트라이프 / `줄무늬` | Striped / `Stripe` |
| `sheer_organdy` | 微透雪紡 / `雪紡` | シアーオーガンジー / `シアー` | 시스루 오간자 / `오간자` | Sheer Organza / `Sheer` |

### 3.3 內建透明片（3 款）

| Preset ID | 繁中 | 日本語 | 한국어 | English |
| :--- | :--- | :--- | :--- | :--- |
| `polaroid_frame` | **拍立得白邊**（拍立得）<br>經典下厚相框與角落小愛心 | **チェキ風白枠**（チェキ枠）<br>定番の下広フレーム＋角のミニハート | **폴라로이드 프레임**（폴라로이드）<br>클래식 화이트 프레임과 하단 미니 하트 | **Polaroid Frame**（Polaroid）<br>Classic instant-photo white frame with mini heart |
| `lace_window` | **蕾絲窗框**（蕾絲窗框）<br>日系精緻花邊拱門與星點窗框 | **レースアーチ枠**（レース枠）<br>繊細なアーチ型レース＆きらめき星フレーム | **레이스 프레임**（레이스）<br>우아한 레이스 아치와 별빛 프레임 | **Lace Window**（Lace）<br>Delicate arched lace border with starlight dots |
| `holo_sparkle` | **星幻閃膜**（星幻閃膜）<br>細緻十字星芒與斜向光束閃膜 | **ホログラムシート**（ホログラム）<br>繊細なキラキラ星＆斜めオーロラ光沢 | **별빛 홀로그램**（홀로그램）<br>영롱한 별빛 반짝이와 사선 광택 필름 | **Holo Sparkle**（Holo）<br>Starlight holographic shimmer & diagonal sheen |

### 3.4 配件庫 7 大分類

| Group ID | 繁中（全名／膠囊短標） | 日本語 | 한국어 | English |
| :--- | :--- | :--- | :--- | :--- |
| `path_brushes` | 拉弧筆刷 / `拉弧筆刷` | カーブブラシ / `ブラシ` | 커브 브러시 / `브러시` | Curve Brushes / `Brushes` |
| `scatter_stamps` | 散點印章 / `散點印章` | スタンプ配置 / `スタンプ` | 스탬프 배치 / `스탬프` | Scatter Stamps / `Stamps` |
| `ribbons_chains` | 蝴蝶結與緞帶 / `蝴蝶結` | リボン・パーツ / `リボン` | 리본 & 장식 / `리본` | Bows & Ribbons / `Bows` |
| `wings_headwear` | 翅膀與頭飾 / `翅膀頭飾` | 羽・けもみみ・角 / `羽・耳` | 날개 & 동물귀 / `날개·귀` | Wings & Ears / `Wings` |
| `fruits_sweets` | 水果與甜點 / `水果甜點` | フルーツ・スイーツ / `スイーツ` | 과일 & 디저트 / `디저트` | Fruits & Sweets / `Sweets` |
| `charms_metals` | 吊飾與珠寶 / `吊飾珠寶` | チャーム・ビジュー / `チャーム` | 참 & 주얼리 / `참·주얼` | Charms & Jewels / `Charms` |
| `stickers_deco` | 應援文字 / `文字` | 推し文字シール / `文字` | 레터링 스티커 / `레터링` | Text & Word Tags / `Text` |

### 3.5 全部 56 款配件（含雙色通道名稱）

| Accessory ID | 繁中 | 日本語 | 한국어 | English |
| :--- | :--- | :--- | :--- | :--- |
| `brush_pearl_chain` | 拉弧珍珠鍊 / `珍珠鍊` | カーブパールチェーン / `パール` | 커브 진주 체인 / `진주줄` | Curved Pearl Chain / `Pearls` |
| `brush_metal_chain` | 拉弧金屬鍊 / `金屬鍊` | カーブメタルチェーン / `チェーン` | 커브 메탈 체인 / `메탈줄` | Curved Metal Chain / `Chain` |
| `brush_lace_trim` | 單邊蕾絲條 / `單邊蕾絲` | 片山レース / `片山レース` | 한쪽 레이스 / `단면레이스` | Single-Edge Lace / `1-Side Lace` |
| `brush_lace_double` | 雙邊蕾絲條 / `雙邊蕾絲` | 両山レース / `両山レース` | 양쪽 레이스 / `양면레이스` | Double-Edge Lace / `2-Side Lace` |
| `brush_ribbon_pleat` | 拉弧褶皺帶 / `褶皺帶` | カーブフリルリボン / `フリル` | 커브 프릴 리본 / `프릴띠` | Curved Pleated Ribbon / `Pleated` |
| `brush_ribbon_flat` | 拉弧平緞帶 / `平緞帶` | カーブサテンリボン / `サテン` | 커브 사틴 리본 / `리본띠` | Curved Flat Ribbon / `Ribbon` |
| `bow` | 雙層有尾蝴蝶結 / `有尾結`<br>*(外層主色 / 內層輔色)* | タレ付き2重リボン / `大リボン`<br>*(外側メイン / 内側サブ)* | 2단 더블 리본 / `2단리본`<br>*(바깥 리본 / 안쪽 리본)* | Double Ribbon Bow / `Big Bow`<br>*(Outer / Inner)* |
| `bow_tie` | 無尾領結 / `領結` | タレなしリボン / `リボン` | 보타이 리본 / `보타이` | Bow Tie / `Bow Tie` |
| `ribbon_lace_up` | X形細帶 / `X形細帶` | 編み上げリボン / `編み上げ` | 레이스업 리본 / `레이스업` | Lace-Up Ribbon / `Lace-Up` |
| `ribbon_lace_corner` | 三角蕾絲角飾 / `角蕾絲` | 三角コーナーレース / `角レース` | 삼각 코너 레이스 / `코너장식` | Corner Lace / `Corner` |
| `ribbon_rose` | 緞帶折玫瑰 / `緞帶花` | 巻きバラリボン / `巻きバラ` | 리본 장미 / `리본장미` | Ribbon Rose / `Rosette` |
| `pearl_corner` | 珍珠轉角鏈（舊版） / `轉角鏈` | 角パールチェーン（旧） / `角パール` | 코너 진주 체인(구) / `코너진주` | Corner Pearl (Legacy) / `Pearl Trim` |
| `pearl_dot` | 珍珠 / `珍珠` | 半円パール / `パール` | 반진주 / `진주` | Flatback Pearl / `Pearl` |
| `rhinestone_gem` | 水鑽 / `水鑽` | ラインストーン / `ストーン` | 큐빅 스톤 / `큐빅` | Rhinestone / `Gem` |
| `bijou_brooch` | 寶石花盤扣 / `寶石扣`<br>*(寶石主色 / 花盤金屬框)* | センターパーツ / `ビジュー`<br>*(ビジュー色 / 台座メタル)* | 보석 센터 파츠 / `센터파츠`<br>*(보석 색상 / 금속 프레임)* | Center Gem / `Cameo`<br>*(Gem / Frame)* |
| `cream_heart` | 立體愛心 / `立體心` | ぷっくりハート / `ハート` | 입체 하트 / `하트` | Puffy Heart / `Heart` |
| `cream_star` | 立體星星 / `立體星` | ぷっくり星 / `星` | 입체 별 / `별` | Puffy Star / `Star` |
| `cream_crown` | 閃亮皇冠 / `皇冠`<br>*(皇冠主體 / 鑲嵌寶石)* | ミニ王冠 / `王冠`<br>*(王冠本体 / 宝石色)* | 미니 왕관 / `왕관`<br>*(왕관 본체 / 장식 보석)* | Sparkle Crown / `Crown`<br>*(Crown / Jewel)* |
| `wing_angel` | 天使翅膀 / `天使翅` | 天使の羽 / `天使羽` | 천사 날개 / `천사날개` | Angel Wing / `Angel` |
| `wing_devil` | 惡魔翅膀 / `惡魔翅` | 悪魔の羽 / `悪魔羽` | 악마 날개 / `악마날개` | Devil Wing / `Devil` |
| `headwear_cat_ears` | 貓耳頭飾 / `貓耳` | 猫耳 / `猫耳` | 고양이 귀 / `고양이귀` | Cat Ears / `Cat Ears` |
| `headwear_bunny_ears` | 兔耳頭飾 / `兔耳` | うさ耳 / `うさ耳` | 토끼 귀 / `토끼귀` | Bunny Ears / `Bunny` |
| `headwear_dog_ears` | 狗耳頭飾 / `狗耳` | たれ耳（いぬ） / `犬耳` | 강아지 귀 / `강아지귀` | Puppy Ears / `Puppy` |
| `headwear_fox_ears` | 狐狸耳頭飾 / `狐狸耳` | きつね耳 / `狐耳` | 여우 귀 / `여우귀` | Fox Ears / `Fox Ears` |
| `headwear_angel_halo` | 天使光圈 / `天使環` | 天使の輪 / `天使の輪` | 천사 링 / `천사링` | Angel Halo / `Halo` |
| `headwear_devil_horns` | 惡魔角 / `惡魔角` | デビル角 / `悪魔角` | 악마 뿔 / `악마뿔` | Devil Horns / `Horns` |
| `fruit_strawberry` | 草莓 / `草莓` | いちご / `いちご` | 딸기 / `딸기` | Strawberry / `Berry` |
| `fruit_cherry` | 櫻桃 / `櫻桃` | さくらんぼ / `チェリー` | 체리 / `체리` | Cherry / `Cherry` |
| `fruit_lemon` | 檸檬片 / `檸檬` | レモンスライス / `レモン` | 레몬 슬라이스 / `레몬` | Lemon Slice / `Lemon` |
| `sweet_gummy_bear` | 軟糖小熊 / `軟糖熊` | くまグミ / `くまグミ` | 곰돌이 젤리 / `곰젤리` | Gummy Bear / `Gummy` |
| `sweet_candy` | 糖果 / `糖果` | キャンディ / `キャンディ` | 캔디 / `캔디` | Wrapped Candy / `Candy` |
| `sweet_lollipop` | 棒棒糖 / `棒棒糖` | ペロペロキャンディ / `ロリポップ` | 롤리팝 / `롤리팝` | Lollipop / `Lollipop` |
| `sweet_macaron` | 馬卡龍 / `馬卡龍` | マカロン / `マカロン` | 마카롱 / `마카롱` | Macaron / `Macaron` |
| `flower_daisy` | 小花 / `小花` | お花 / `小花` | 데이지 꽃 / `데이지` | Daisy Flower / `Daisy` |
| `flower_rose` | 玫瑰花 / `玫瑰` | ローズ / `バラ` | 장미꽃 / `장미` | Rose / `Rose` |
| `shell_scallop` | 扇貝 / `扇貝` | シェルパーツ / `貝殻` | 조개껍데기 / `조개` | Scallop Shell / `Shell` |
| `shell_conch` | 海螺 / `海螺` | 巻貝 / `巻貝` | 소라 껍데기 / `소라` | Conch Shell / `Conch` |
| `clear_bubble` | 透明泡泡 / `泡泡` | シャボン玉 / `シャボン` | 투명 버블 / `버블` | Clear Bubble / `Bubble` |
| `clear_bubble_single` | 單顆泡泡 / `圓泡泡` | 丸シャボン玉 / `丸シャボン` | 원형 버블 / `둥근방울` | Single Bubble / `Dot Bubble` |
| `clear_ice_cube` | 透明冰塊 / `冰塊` | アイスキューブ / `氷` | 투명 얼음 / `얼음` | Ice Cube / `Ice` |
| `clear_water_drop` | 透明水滴 / `水滴` | クリアしずく / `しずく` | 투명 물방울 / `물방울` | Water Drop / `Drop` |
| `charm_cross` | 哥德十字架 / `十字架` | ゴシッククロス / `十字架` | 고딕 십자가 / `십자가` | Gothic Cross / `Cross` |
| `charm_heart_lock` | 愛心鎖頭 / `愛心鎖` | ハート南京錠 / `ハート錠` | 하트 자물쇠 / `자물쇠` | Heart Padlock / `Lock` |
| `charm_safety_pin` | 金屬別針 / `別針` | 安全ピン / `安全ピン` | 옷핀 참 / `옷핀` | Safety Pin / `Pin` |
| `charm_button` | 可愛鈕扣 / `鈕扣` | ミニボタン / `ボタン` | 미니 단추 / `단추` | Mini Button / `Button` |
| `sticker_sparkle` | 星芒貼紙 / `星芒` | キラキラシール / `キラキラ` | 반짝이 스티커 / `반짝이` | Sparkle Sticker / `Sparkle` |
| `sticker_butterfly` | 精緻蝴蝶 / `蝴蝶` | バタフライ / `蝶々` | 나비 스티커 / `나비` | Butterfly / `Butterfly` |
| `sticker_letter_tag` | 應援短字標 / `短字標` | 推し文字タグ / `文字タグ` | 레터링 태그 / `태그` | Word Tag / `Tag` |
| `sticker_doodle_heart` | 塗鴉愛心 / `塗鴉心` | 手描きハート / `手描き♡` | 낙서 하트 / `낙서하트` | Doodle Heart / `Doodle` |
| `sticker_music_single` | 單八分音符 / `單音符` | 8分音符（♪） / `音符♪` | 8분음표 (♪) / `음표♪` | Single Eighth Note / `Note ♪` |
| `sticker_music_note` | 雙八分音符 / `雙音符` | 連8分音符（♫） / `音符♫` | 연결 음표 (♫) / `음표♫` | Double Eighth Note / `Notes ♫` |
| `sticker_washi_tape` | 紙膠帶 / `紙膠帶` | マスキングテープ / `マステ` | 마스킹 테이프 / `마테` | Washi Tape / `Washi` |
| `sticker_word_cute` | 短字貼 CUTE / `CUTE貼` | 文字シール CUTE / `CUTE` | 레터링 CUTE / `CUTE` | CUTE Sticker / `CUTE` |
| `sticker_word_angel` | 短字貼 ANGEL / `ANGEL貼` | 文字シール ANGEL / `ANGEL` | 레터링 ANGEL / `ANGEL` | ANGEL Sticker / `ANGEL` |
| `sticker_custom_text` | 自訂文字貼紙 / `自訂字`<br>*(字色 / 描邊色)* | カスタム文字シール / `文字入力`<br>*(文字色 / ふち色)* | 커스텀 레터링 / `글자입력`<br>*(글자색 / 테두리)* | Custom Text / `Text`<br>*(Text / Outline)* |
| `custom_image` | 自定義配件 / `自訂圖` | カスタムパーツ / `カスタム` | 커스텀 파츠 / `커스텀` | Custom Charm / `Custom` |

### 3.6 5 套 OKLCH 應援配色風格 ＋ 5 大靈感分類

| Style / Mood ID | 繁中 | 日本語 | 한국어 | English |
| :--- | :--- | :--- | :--- | :--- |
| `style:idol_stage` | **王道舞台風**（王道舞台）<br>高辨識度應援主色 × 暖白／深藍重心 × 香檳金點綴 | **王道アイドル風**（王道）<br>華やかメンカラ × アイボリー/ネイビー × シャンパンゴールド | **정석 아이돌 무대**（정석 무대）<br>선명한 최애색 × 크림 화이트/네이비 × 샴페인 골드 | **Idol Classic**（Idol Stage）<br>Vivid signature hue × warm white or navy × champagne gold |
| `style:morandi_soft` | **日系溫柔莫蘭迪**（溫柔莫蘭迪）<br>降飽和粉霧主色 × 奶油米白 × 深階同色系緞帶點綴 | **くすみパステル風**（くすみ系）<br>優しいくすみ推し色 × クリーム白 × 深み同系色リボン | **소프트 뮤트 파스텔**（뮤트 톤）<br>차분한 뮤트 톤 × 크림 아이보리 × 딥 톤온톤 포인트 | **Soft Dusty Pastel**（Dusty）<br>Muted pastel hue × creamy ivory × deeper tonal ribbon |
| `style:dark_academy` | **暗黑學院風**（暗黑學院）<br>質感炭黑基底 × 高對比應援配色 × 純白蕾絲／冷銀點綴 | **ゴシック・地雷系**（地雷・ゴス）<br>漆黒ベース × 高コントラスト推し色 × 白レース／シルバー | **다크 고딕 아카데미아**（다크 고딕）<br>차콜 블랙 베이스 × 선명한 대비색 × 화이트 레이스/실버 | **Dark Gothic**（Dark Gothic）<br>Charcoal black base × bold contrast accent × white lace & silver |
| `style:y2k_sweet_cool` | **甜酷撞色 Y2K**（甜酷 Y2K）<br>高能量應援主色 × 分裂互補撞色 × 液態銀黑金屬 | **甘辛Y2Kポップ**（甘辛 Y2K）<br>鮮やか推し色 × 反対色アクセント × メタリック銀・黒 | **키치 Y2K 팝**（키치 Y2K）<br>비비드 메인색 × 강렬한 보색 포인트 × 메탈 실버/블랙 | **Y2K Cyber Pop**（Y2K Pop）<br>High-energy hue × bold contrast pop × liquid silver & black |
| `style:macaron_duo` | **馬卡龍糖果雙色**（馬卡龍雙色）<br>夢幻糖果主色 × 鄰近柔和跳色雙搭 × 糖霜珍珠點綴 | **ゆめかわマカロン**（マカロン）<br>ゆめかわ推し色 × 隣り合うパステル2色 × パール白 | **마카롱 투톤 캔디**（마카롱）<br>달콤 파스텔 메인 × 부드러운 파스텔 투톤 × 슈가 화이트 | **Macaron Pastel Duo**（Macaron）<br>Dreamy candy hue × matching pastel pair × pearl white |
| `mood:sweet` | 甜美粉嫩 | 甘めガーリー | 스윗 파스텔 | Sweet Pastel |
| `mood:fresh` | 清爽氣泡 | 爽やかソーダ | 청량 소다 | Fresh & Fizzy |
| `mood:dreamy` | 夢幻星空 | ゆめかわ星空 | 몽환 별빛 | Starry Dream |
| `mood:cool` | 酷帥暗黑 | クール・地雷 | 시크 다크 | Cool & Dark |
| `mood:vintage` | 復古奶茶 | レトロラテ | 빈티지 라떼 | Vintage Latte |

### 3.7 31 組 CIEDE2000 材料基準色名 ＋ 6 款常用色

| Color ID / Hex | 繁中 | 日本語 | 한국어 | English |
| :--- | :--- | :--- | :--- | :--- |
| `red-idol` (#D62839) | 應援正紅 | トゥルーレッド | 트루 레드 | True Red |
| `red-wine` (#7A1F2E) | 酒紅絲絨 | ワインレッド | 와인 벨벳 | Wine Red |
| `red-rose` (#B55365) | 乾燥玫瑰紅 | くすみローズ | 말린 장미 | Dusty Rose |
| `pink-sakura` (#F4A5BA) | 櫻花粉 | 桜ピンク | 벚꽃 핑크 | Sakura Pink |
| `pink-mist` (#DDB7C2) | 霧面粉煙 | ミルキーピンク | 미스트 핑크 | Misty Pink |
| `pink-magenta` (#E34B88) | 甜心桃紅 | ベリーピンク | 핫 마젠타 | Berry Magenta |
| `pink-dusty` (#B98796) | 莫蘭迪灰粉 | ダスティピンク | 더스티 핑크 | Dusty Mauve |
| `coral-peach` (#F28E76) | 蜜桃珊瑚粉 | ピーチコーラル | 피치 코랄 | Peach Coral |
| `orange-apricot` (#E6B298) | 杏桃奶橘 | アプリコット | 살구 크림 | Apricot Cream |
| `orange-vivid` (#E66E2B) | 活力橘 | ビタミンオレンジ | 비비드 오렌지 | Vivid Orange |
| `yellow-butter` (#F3DF98) | 奶油鵝黃 | クリームイエロー | 버터 옐로우 | Butter Yellow |
| `gold-champagne` (#DFBE74) | 香檳金 | シャンパンゴールド | 샴페인 골드 | Champagne Gold |
| `yellow-sun` (#EAB308) | 應援亮黃 | サンイエロー | 선샤인 옐로우 | Sunny Yellow |
| `green-mint` (#8AD2B8) | 薄荷蘇打綠 | ミントグリーン | 민트 소다 | Mint Green |
| `green-sage` (#9EB29F) | 莫蘭迪鼠尾草綠 | セージグリーン | 세이지 그린 | Sage Green |
| `green-emerald` (#2F855A) | 翡翠森林綠 | エメラルド | 에메랄드 그린 | Emerald Green |
| `blue-baby` (#90C4EA) | 寶寶天藍 | ベビーブルー | 베이비 블루 | Baby Blue |
| `blue-haze` (#96ACC0) | 霧霾灰藍 | くすみブルー | 헤이즈 블루 | Dusty Blue |
| `blue-idol` (#2F88DD) | 晴空應援藍 | スカイブルー | 스카이 블루 | Sky Blue |
| `navy-royal` (#284EA8) | 寶石皇室藍 | ロイヤルブルー | 로열 블루 | Royal Blue |
| `navy-deep` (#1E2C4D) | 深海軍藍 | ディープネイビー | 딥 네이비 | Deep Navy |
| `purple-lavender` (#C4AADF) | 薰衣草粉紫 | ラベンダー | 라벤더 | Lavender |
| `purple-taro` (#A08CAE) | 霧面芋泥紫 | くすみパープル | 타로 밀크 | Dusty Lilac |
| `purple-stage` (#7F4EC2) | 星夜亮紫 | スターパープル | 스타 퍼플 | Vivid Purple |
| `brown-oat` (#CBB8A6) | 燕麥奶茶 | ミルクティー | 오트 밀크티 | Oat Beige |
| `brown-cocoa` (#6E4F40) | 深可可摩卡 | モカブラウン | 다크 모카 | Dark Cocoa |
| `white-pure` (#FFFFFF) | 純白蕾絲 | ピュアホワイト | 퓨어 화이트 | Pure White |
| `white-cream` (#FAF0E2) | 奶油米白 | アイボリー | 크림 아이보리 | Cream Ivory |
| `gray-silver` (#D0D3DA) | 質感亮銀 | シルバーグレー | 실버 그레이 | Bright Silver |
| `gray-smoke` (#7C808B) | 霧面煙灰 | スモークグレー | 스모크 그레이 | Smoke Gray |
| `black-charcoal` (#211F26) | 暗夜炭黑 | チャコールブラック | 차콜 블랙 | Charcoal Black |
| `common:#D4AF37` | 香檳金 / `金` | ゴールド / `金` | 골드 / `골드` | Gold / `Gold` |
| `common:#C8D0D8` | 冷調銀 / `銀` | シルバー / `銀` | 실버 / `실버` | Silver / `Silver` |
| `common:#E0A29A` | 玫瑰金 / `玫金` | ローズゴールド / `ローズ` | 로즈골드 / `로즈` | Rose Gold / `Rose` |
| `common:#1F1D24` | 漆黑 / `黑` | ブラック / `黒` | 블랙 / `블랙` | Black / `Black` |
| `common:#FFFFFF` | 純白（漫畫原色） / `白` | 純白（線画色） / `白` | 화이트 (기본) / `화이트` | White (Default) / `White` |
| `common:#FAF1E4` | 蕾絲色（奶油米白） / `蕾絲白` | レース色（生成り） / `生成り` | 레이스 크림 / `크림` | Lace Cream / `Cream` |

## 4. 靈感配色庫完整四語對照表（共 120 組）

<details>
<summary>點此展開全部 120 組靈感配色庫四語對照表</summary>

| ID / Mood | 繁中 (zh-TW) | 日本語 (ja) | 한국어 (ko) | English (en) |
| :--- | :--- | :--- | :--- | :--- |
| `sw-red-1` (sweet) | **草莓糖葫蘆**<br>正紅果糖 × 牛奶蕾絲白 × 香檳金點綴 | **いちご飴レース**<br>真っ赤ないちご × ミルク白 × シャンパンゴールド | **딸기 탕후루**<br>트루 레드 × 밀크 화이트 × 샴페인 골드 | **Strawberry Tanghulu**<br>Candy red × milky white lace × champagne gold |
| `sw-red-2` (sweet) | **覆盆子瑪德蓮**<br>微甜覆盆紅 × 奶油杏仁白 × 柔粉蝴蝶結 | **木苺マドレーヌ**<br>甘酸っぱい赤 × アーモンド白 × 淡ピンク | **라즈베리 마들렌**<br>라즈베리 레드 × 아몬드 크림 × 베이비 핑크 | **Raspberry Madeleine**<br>Sweet berry red × almond cream × soft pink |
| `sw-pink-1` (sweet) | **草莓牛奶泡泡**<br>甜粉草莓 × 奶油牛奶白 × 覆盆莓果點綴 | **いちごミルクホイップ**<br>甘い苺ピンク × ミルク白 × ベリー差し色 | **딸기우유 버블**<br>딸기 핑크 × 밀크 화이트 × 베리 포인트 | **Strawberry Milk Foam**<br>Sweet strawberry × milk white × berry accent |
| `sw-pink-2` (sweet) | **棉花糖粉藍**<br>夢幻櫻花粉 × 蘇打雲朵藍 × 莓果桃紅收邊 | **綿あめピンク＆水色**<br>桜ピンク × ソーダ水色 × ベリーピンク | **솜사탕 핑크블루**<br>벚꽃 핑크 × 소다 스카이 × 베리 포인트 | **Cotton Candy Sky**<br>Sakura pink × pastel sky blue × berry trim |
| `sw-orange-1` (sweet) | **蜜桃奶油泡芙**<br>元氣蜜桃橘 × 奶霜象牙白 × 珊瑚紅收邊 | **白桃シュークリーム**<br>ピーチオレンジ × アイボリー × コーラル赤 | **복숭아 슈크림**<br>피치 오렌지 × 아이보리 × 코랄 레드 | **Peach Cream Puff**<br>Bright peach × ivory cream × coral red |
| `sw-orange-2` (sweet) | **杏桃果醬派**<br>柔和杏桃橘 × 奶油米黃 × 焦糖粉橘點綴 | **あんずジャムパイ**<br>優しい杏色 × クリーム黄 × コーラル差し色 | **살구잼 파이**<br>소프트 살구 × 크림 옐로우 × 피치 코랄 | **Apricot Jam Pie**<br>Soft apricot × buttery cream × caramel coral |
| `sw-yellow-1` (sweet) | **香草檸檬布丁**<br>柔嫩鵝蛋黃 × 櫻花粉奶油 × 焦糖可可點綴 | **バニラレモンプリン**<br>たまご黄 × 桜ピンク × キャラメル茶 | **바닐라 레몬 푸딩**<br>버터 옐로우 × 벚꽃 핑크 × 캐러멜 브라운 | **Vanilla Lemon Pudding**<br>Pastel yellow × sakura cream × caramel cocoa |
| `sw-yellow-2` (sweet) | **蜂蜜戚風蛋糕**<br>暖甜蜂蜜黃 × 鮮奶白霜 × 草莓粉點綴 | **はちみつシフォン**<br>蜂蜜イエロー × 生クリーム白 × 苺ピンク | **허니 시폰 케이크**<br>허니 옐로우 × 생크림 화이트 × 딸기 핑크 | **Honey Chiffon Cake**<br>Warm honey yellow × whipped white × berry pink |
| `sw-green-1` (sweet) | **開心果馬卡龍**<br>粉嫩開心果綠 × 玫瑰奶油白 × 莓果粉收邊 | **ピスタチオマカロン**<br>ピスタチオ緑 × ローズ白 × ベリーピンク | **피스타치오 마카롱**<br>피스타치오 × 로즈 크림 × 베리 핑크 | **Pistachio Macaron**<br>Pastel pistachio × rose cream × berry pink |
| `sw-green-2` (sweet) | **青提奶油塔**<br>柔和青蘋果綠 × 香草白奶霜 × 蜜桃粉點綴 | **マスカットタルト**<br>青りんご緑 × バニラ白 × ピーチピンク | **청포도 크림 타르트**<br>그린 애플 × 바닐라 크림 × 피치 핑크 | **Muscat Cream Tart**<br>Soft apple green × vanilla cream × peach pink |
| `sw-mint-1` (sweet) | **薄荷蜜桃霜**<br>粉霧薄荷青 × 軟甜蜜桃粉 × 奶油白珍珠 | **ミントピーチホイップ**<br>ミントグリーン × ピーチピンク × クリーム白 | **민트 피치 크림**<br>민트 그린 × 피치 핑크 × 크림 화이트 | **Mint Peach Frost**<br>Misty mint × soft peach pink × creamy pearl |
| `sw-mint-2` (sweet) | **奶昔薄荷糖**<br>冰甜薄荷綠 × 牛奶糖粉白 × 櫻桃紅收邊 | **ミントミルクキャンディ**<br>アイスミント × ミルクピンク × チェリー赤 | **민트 밀크 캔디**<br>아이스 민트 × 밀크 핑크 × 체리 레드 | **Mint Milkshake**<br>Icy mint × blush milk white × cherry red |
| `sw-sky-1` (sweet) | **寶寶藍奶霜**<br>軟萌寶寶天藍 × 棉花糖粉紅 × 珍珠純白 | **ベビーブルーホイップ**<br>ベビー水色 × 綿あめピンク × 純白パール | **베이비 블루 크림**<br>베이비 블루 × 솜사탕 핑크 × 퓨어 화이트 | **Baby Blue Cream**<br>Baby sky blue × cotton candy pink × pure pearl |
| `sw-sky-2` (sweet) | **藍莓優格杯**<br>清甜優格藍 × 鮮奶油白 × 淺杏蜜桃點綴 | **ブルーベリーヨーグルト**<br>ヨーグルト水色 × 生クリーム × 杏ピーチ | **블루베리 요거트**<br>요거트 블루 × 크림 화이트 × 살구 피치 | **Blueberry Yogurt**<br>Sweet yogurt blue × fresh cream × soft apricot |
| `sw-royal-1` (sweet) | **學院粉藍領結**<br>優雅寶藍緞帶 × 甜粉蝴蝶結 × 珍珠白蕾絲 | **スクール青ピンクリボン**<br>ロイヤルブルー × 甘いピンク × パール白 | **스쿨 핑크블루 리본**<br>로열 블루 × 스위트 핑크 × 진주 화이트 | **Preppy Blue & Pink**<br>Royal ribbon blue × sweet pink × pearl lace |
| `sw-royal-2` (sweet) | **夜空草莓派**<br>深靛藍緞底 × 軟嫩草莓奶 × 暖金星光 | **夜空いちごパイ**<br>濃インディゴ × いちごミルク × 星屑金 | **밤하늘 딸기 파이**<br>딥 인디고 × 딸기우유 × 웜 골드 | **Starry Berry Pie**<br>Deep indigo × strawberry milk × warm gold |
| `sw-purple-1` (sweet) | **芋泥牛奶麻糬**<br>甜柔粉紫芋泥 × 鮮奶米白 × 莓果紫收邊 | **タロミルク大福**<br>優しい藤紫 × ミルク白 × ベリー紫 | **타로 밀크 모찌**<br>타로 라벤더 × 밀크 화이트 × 베리 퍼플 | **Taro Milk Mochi**<br>Soft taro lavender × milky white × berry purple |
| `sw-purple-2` (sweet) | **丁香蜜桃糖**<br>夢幻丁香紫 × 蜜桃粉橘 × 奶油珍珠白 | **ライラック桃キャンディ**<br>ライラック紫 × ピーチピンク × パール白 | **라일락 피치 캔디**<br>라일락 퍼플 × 피치 코랄 × 크림 화이트 | **Lilac Peach Drop**<br>Dreamy lilac × peach pink × creamy pearl |
| `sw-magenta-1` (sweet) | **莓果蘇打雙色**<br>櫻桃桃紅 × 棉花糖粉藍 × 純白亮鑽 | **ベリー×ソーダ**<br>チェリーピンク × 綿あめ水色 × 純白ダイヤ | **베리 소다 투톤**<br>체리 핑크 × 솜사탕 블루 × 퓨어 화이트 | **Berry Soda Duo**<br>Cherry rose × baby sky blue × pure white |
| `sw-magenta-2` (sweet) | **芭蕾絲絨玫瑰**<br>柔和覆盆玫粉 × 奶油白蕾絲 × 香檳粉金 | **バレエローズレース**<br>くすみベリー × クリームレース × ピンクゴールド | **발레 벨벳 로즈**<br>뮤트 로즈 × 크림 레이스 × 샴페인 핑크 | **Ballet Velvet Rose**<br>Soft berry rose × cream lace × blush pink |
| `sw-brown-1` (sweet) | **草莓巧克力捲**<br>暖甜牛奶可可 × 草莓奶霜粉 × 奶油米白 | **苺チョコロール**<br>ミルクココア × 苺ピンク × クリーム白 | **딸기 초코 롤**<br>밀크 코코아 × 딸기 크림 × 크림 화이트 | **Choco Berry Roll**<br>Milk cocoa × strawberry cream × warm ivory |
| `sw-brown-2` (sweet) | **焦糖布丁奶昔**<br>焦糖牛奶棕 × 香草奶泡白 × 嫩粉桃點綴 | **キャラメルシェイク**<br>キャラメル茶 × バニラ白 × 桃ピンク | **캐러멜 푸딩 쉐이크**<br>캐러멜 브라운 × 바닐라 화이트 × 피치 핑크 | **Caramel Pudding**<br>Caramel brown × vanilla foam × blush pink |
| `sw-mono-1` (sweet) | **白兔蕾絲糖霜**<br>純淨糖霜白 × 櫻花淡粉 × 香檳淡金點綴 | **白うさぎレース**<br>砂糖菓子白 × 桜淡ピンク × シャンパンゴールド | **하얀 토끼 레이스**<br>슈가 화이트 × 벚꽃 핑크 × 샴페인 골드 | **White Bunny Lace**<br>Frosting white × sakura pink × pale gold |
| `sw-mono-2` (sweet) | **珍珠銀粉蝴蝶**<br>柔和珍珠銀灰 × 草莓奶昔粉 × 純白蕾絲 | **シルバーピンクの蝶**<br>パールシルバー × 苺ミルク × 純白レース | **진주 실버 핑크**<br>실버 그레이 × 딸기 핑크 × 퓨어 화이트 | **Pearl Silver Pink**<br>Soft pearl silver × berry milk × pure white lace |
| `fr-red-1` (fresh) | **西瓜氣泡蘇打**<br>清爽西瓜紅 × 冰晶薄荷綠 × 氣泡純白 | **すいかソーダ**<br>爽やかスイカ赤 × 氷ミント × 炭酸白 | **수박 스파클링**<br>수박 레드 × 아이스 민트 × 탄산 화이트 | **Watermelon Soda**<br>Crisp watermelon × icy mint × fizzy white |
| `fr-red-2` (fresh) | **紅柚冰茶氣泡**<br>鮮甜紅柚紅 × 檸檬冰水白 × 晴空藍點綴 | **ルビーアイスティー**<br>グレープフルーツ赤 × アイスホワイト × スカイブルー | **자몽 아이스티**<br>자몽 레드 × 레몬 아이스 × 스카이 블루 | **Ruby Iced Tea**<br>Grapefruit red × ice white × sky blue pop |
| `fr-pink-1` (fresh) | **水蜜桃氣泡飲**<br>清透桃粉紅 × 冰感蘇打藍 × 氣泡白珠 | **白桃スパークリング**<br>透けピーチ × アイスソーダ × パールホワイト | **복숭아 스파클링**<br>투명 피치 × 소다 블루 × 화이트 버블 | **Sparkling Peach**<br>Sheer peach pink × icy blue × fizzy white |
| `fr-pink-2` (fresh) | **粉紅葡萄柚**<br>元氣粉柚色 × 清新嫩葉綠 × 冰霜純白 | **ピンクグレープフルーツ**<br>元気ピンク × 若葉グリーン × 氷白 | **핑크 자몽 소다**<br>핑크 자몽 × 프레시 라임 × 아이스 화이트 | **Pink Grapefruit**<br>Bright pink × fresh leaf green × frost white |
| `fr-orange-1` (fresh) | **柳橙海鹽蘇打**<br>鮮榨活力橘 × 海鹽淺冰藍 × 浪花純白 | **ソルティオレンジソーダ**<br>ビタミンオレンジ × ソルティブルー × 波ホワイト | **오렌지 씨솔트**<br>비비드 오렌지 × 씨솔트 블루 × 딥 오션 | **Sea-Salt Orange**<br>Zesty orange × sea-salt ice × ocean blue |
| `fr-orange-2` (fresh) | **夏日柑橘汽水**<br>明亮柑橘澄 × 清爽青檸白 × 薄荷翠綠點綴 | **夏みかんサイダー**<br>みかん橙 × ライム白 × ミント緑 | **여름 감귤 사이다**<br>만다린 오렌지 × 라임 화이트 × 민트 그린 | **Summer Citrus Pop**<br>Bright tangerine × lime white × mint green |
| `fr-yellow-1` (fresh) | **檸檬海鹽蘇打**<br>明亮檸檬黃 × 海鹽淺水藍 × 深海藍收邊 | **塩レモンソーダ**<br>鮮やかレモン × 淡い水色 × 深海ネイビー | **레몬 씨솔트 소다**<br>레몬 옐로우 × 아쿠아 블루 × 딥 네이비 | **Sea-Salt Lemon**<br>Bright lemon × sea-salt blue × deep marine |
| `fr-yellow-2` (fresh) | **鳳梨冰沙泡泡**<br>陽光鳳梨黃 × 冰霜薄荷白 × 青檸翠綠點綴 | **パインフラッペ**<br>太陽パイン黄 × ミント氷白 × ターコイズ | **파인애플 슬러시**<br>파인 옐로우 × 민트 아이스 × 아쿠아 민트 | **Pineapple Slush**<br>Sunny pineapple × mint frost × aqua pop |
| `fr-green-1` (fresh) | **白葡萄冰沙**<br>青提嫩果綠 × 冰霜奶白 × 森林翠綠收邊 | **白ぶどうフラッペ**<br>マスカット緑 × ミルク氷白 × 森グリーン | **청포도 스무디**<br>청포도 그린 × 아이스 밀크 × 포레스트 그린 | **Green Grape Slush**<br>Fresh grape green × frosted milk × forest trim |
| `fr-green-2` (fresh) | **青蘋果蘇打**<br>鮮爽蘋果綠 × 清澈水冰藍 × 檸檬亮黃點綴 | **青りんごサイダー**<br>爽やか青りんご × 氷水色 × レモン黄 | **청사과 사이다**<br>그린 애플 × 아이스 블루 × 레몬 옐로우 | **Green Apple Soda**<br>Crisp apple green × glacier blue × lemon pop |
| `fr-mint-1` (fresh) | **薄荷氣泡蘇打**<br>薄荷青綠 × 冰晶牛奶白 × 蘇打天藍 | **ミントスパークリング**<br>ミント緑 × 氷ミルク白 × スカイブルー | **민트 스파클링**<br>민트 그린 × 아이스 화이트 × 스카이 블루 | **Mint Fizz Soda**<br>Mint green × icy milk white × sky blue |
| `fr-mint-2` (fresh) | **湖水冰晶青**<br>清透湖水青 × 浪花雪白 × 珊瑚柑橘點綴 | **氷の湖ターコイズ**<br>クリアターコイズ × スノー白 × コーラル | **아이스 레이크 민트**<br>에메랄드 틸 × 스노우 화이트 × 코랄 포인트 | **Glacier Lake Teal**<br>Clear lake teal × snow white × coral accent |
| `fr-sky-1` (fresh) | **晴空雲朵奶蓋**<br>清澈晴空藍 × 雲朵奶白 × 星光香檳金 | **青空クリーム雲**<br>晴天ブルー × 雲ホワイト × シャンパンゴールド | **맑은 하늘 구름**<br>스카이 블루 × 클라우드 화이트 × 샴페인 골드 | **Blue Sky Clouds**<br>Clear sky blue × cloud white × champagne gold |
| `fr-sky-2` (fresh) | **彈珠汽水冰藍**<br>透亮冰川青 × 氣泡冰薄荷 × 亮銀細鑽 | **ラムネ氷ブルー**<br>氷河シアン × 炭酸ミント × 爽やか青 | **라무네 아이스 블루**<br>글래시어 블루 × 탄산 민트 × 코발트 블루 | **Ramune Ice Blue**<br>Crystal cyan × fizzy mint × cobalt pop |
| `fr-royal-1` (fresh) | **地中海浪花藍**<br>清爽海洋寶藍 × 浪花純白 × 陽光檸檬黃 | **地中海ウェーブ青**<br>オーシャン青 × 波純白 × レモン黄 | **지중해 오션 블루**<br>오션 블루 × 웨이브 화이트 × 레몬 옐로우 | **Mediterranean Wave**<br>Ocean royal blue × foam white × sunny lemon |
| `fr-royal-2` (fresh) | **夏夜水手領結**<br>海軍水手藍 × 冰爽蘇打青 × 純白蕾絲 | **夏夜セーラー**<br>マリン紺 × 氷ソーダ青 × 純白レース | **여름밤 세일러**<br>세일러 네이비 × 아이스 소다 × 퓨어 화이트 | **Summer Sailor Bow**<br>Sailor navy × icy aqua × pure white lace |
| `fr-purple-1` (fresh) | **藍莓冰沙氣泡**<br>清透丁香紫藍 × 冰塊薄荷白 × 蘇打青綠 | **ブルーベリーフィズ**<br>クリアブルー紫 × ミントアイス × アクアグリーン | **블루베리 소다**<br>라일락 블루 × 아이스 화이트 × 아쿠아 민트 | **Blueberry Ice Fizz**<br>Sheer periwinkle × ice white × aqua mint |
| `fr-purple-2` (fresh) | **繡球花雨滴**<br>雨後紫陽花 × 淺天空水藍 × 葉脈翠綠 | **あじさい雨粒**<br>紫陽花パープル × 空水色 × 若葉緑 | **수국 빗방울**<br>수국 퍼플 × 스카이 블루 × 리프 그린 | **Hydrangea Rain**<br>Rainy hydrangea × sky blue × fresh leaf |
| `fr-magenta-1` (fresh) | **火龍果冰飲**<br>鮮活火龍果紅 × 冰涼青檸白 × 薄荷電光青 | **ドラゴンフルーツアイス**<br>鮮烈マゼンタ × ライム氷白 × ミント青 | **드래곤프루트 에이드**<br>드래곤 핑크 × 라임 화이트 × 네온 민트 | **Dragonfruit Cooler**<br>Vibrant magenta × lime ice × electric mint |
| `fr-magenta-2` (fresh) | **洛神檸檬冰茶**<br>清亮洛神莓紅 × 淺檸檬黃 × 冰霜純白 | **ハイビスカスレモンティー**<br>鮮やかベリー × 淡レモン黄 × 氷白 | **히비스커스 레몬티**<br>히비스커스 × 소프트 레몬 × 아이스 화이트 | **Hibiscus Lemon Tea**<br>Bright hibiscus × pale lemon × frost white |
| `fr-brown-1` (fresh) | **冰磚拿鐵薄荷**<br>輕盈燕麥冰棕 × 清涼薄荷青 × 冰霜奶白 | **アイスミントラテ**<br>オーツ茶 × 涼やかミント × 氷白 | **아이스 민트 라떼**<br>오트 브라운 × 쿨 민트 × 아이스 밀크 | **Iced Mint Latte**<br>Light oat brown × cool mint × frosted milk |
| `fr-brown-2` (fresh) | **海鹽焦糖蘇打**<br>焦糖脆餅褐 × 清澈海鹽藍 × 純白奶蓋 | **塩キャラメルソーダ**<br>キャラメルブラウン × ソルティブルー × ホワイトフォーム | **씨솔트 캐러멜 소다**<br>캐러멜 브라운 × 씨솔트 블루 × 화이트 폼 | **Salted Caramel Fizz**<br>Biscuit caramel × sea-salt blue × white foam |
| `fr-mono-1` (fresh) | **冰晶透白雪花**<br>透亮雪花白 × 冰川淺藍 × 銀霜細鑽 | **クリスタルスノー**<br>透け雪白 × 氷河水色 × クール灰 | **아이스 스노우**<br>스노우 화이트 × 글래시어 블루 × 실버 그레이 | **Crystal Snowflake**<br>Sheer snow white × glacier blue × cool slate |
| `fr-mono-2` (fresh) | **銀白汽水氣泡**<br>清爽銀霧灰 × 蘇打薄荷綠 × 純白珍珠 | **シルバーソーダ**<br>クールシルバー × ミントグリーン × 純白パール | **실버 소다 버블**<br>실버 미스트 × 민트 그린 × 퓨어 화이트 | **Silver Soda Fizz**<br>Crisp silver mist × soda mint × pure pearl |
| `dr-red-1` (dreamy) | **星河紅寶石**<br>浪漫紅寶石 × 暮色淡粉紫 × 星光碎金 | **銀河ルビー**<br>ロマンチックレッド × 淡ラベンダー × 星屑ゴールド | **은하수 루비**<br>로맨틱 루비 × 라벤더 미스트 × 스타 골드 | **Starlight Ruby**<br>Romantic ruby × twilight lavender × stardust gold |
| `dr-red-2` (dreamy) | **童話紅蘋果**<br>幻夢緋紅 × 銀河夜空藍 × 月光暖金 | **童話の赤りんご**<br>幻想レッド × 夜空ネイビー × 月光金 | **동화 속 빨간 사과**<br>판타지 레드 × 은하수 네이비 × 문라이트 골드 | **Fairytale Apple**<br>Dreamy crimson × galaxy navy × moonlight gold |
| `dr-pink-1` (dreamy) | **晚霞幻彩流光**<br>落日珊瑚粉 × 暮色丁香紫 × 暖陽碎金 | **夕焼けオーロラ**<br>サンセットピンク × 夕暮れ紫 × ウォームゴールド | **노을빛 오로라**<br>선셋 코랄 × 트와일라잇 퍼플 × 웜 골드 | **Sunset Aurora**<br>Sunset coral pink × dusk lilac × warm gold |
| `dr-pink-2` (dreamy) | **極光櫻花雲**<br>雲霞櫻花粉 × 夢幻星月白 × 紫羅蘭碎鑽 | **オーロラ桜雲**<br>雲桜ピンク × 星月ホワイト × すみれ紫 | **오로라 벚꽃 구름**<br>벚꽃 클라우드 × 문 화이트 × 바이올렛 | **Aurora Sakura Cloud**<br>Sakura cloud pink × starlight white × violet gem |
| `dr-orange-1` (dreamy) | **魔幻黃昏彩霞**<br>落日蜜桃橘 × 暮靄薰衣草 × 星空靛紫 | **魔法の黄昏空**<br>夕焼けピーチ × ラベンダー × 星空インディゴ | **마법의 황혼 노을**<br>선셋 피치 × 라벤더 × 스타 인디고 | **Magic Twilight**<br>Sunset peach × dusk lavender × starry indigo |
| `dr-orange-2` (dreamy) | **星塵珊瑚海**<br>夢幻珊瑚橘 × 冰晶粉天藍 × 暖星碎金 | **星屑サンゴ海**<br>夢コーラル × 氷水色 × 星屑ゴールド | **스타더스트 코랄**<br>드림 코랄 × 아이스 블루 × 스타 골드 | **Stardust Coral Sea**<br>Dreamy coral × icy sky blue × starlight gold |
| `dr-yellow-1` (dreamy) | **月光小王子**<br>星辰月光黃 × 午夜星空藍 × 銀河純白 | **月光の王子さま**<br>月光イエロー × 真夜中ネイビー × 銀河白 | **달빛 어린왕자**<br>문라이트 옐로우 × 미드나잇 블루 × 갤럭시 화이트 | **Moonlight Prince**<br>Moonlight yellow × midnight blue × galaxy white |
| `dr-yellow-2` (dreamy) | **精靈金粉星塵**<br>柔光奶油金 × 幻彩粉紫霧 × 珍珠暖白 | **妖精のゴールドダスト**<br>淡いクリーム金 × 幻想ラベンダー × パールホワイト | **요정의 금빛 별가루**<br>크림 골드 × 라벤더 미스트 × 웜 화이트 | **Golden Pixie Dust**<br>Soft cream gold × misty purple × warm pearl |
| `dr-green-1` (dreamy) | **精靈森林螢火**<br>夢幻森霧綠 × 星月丁香紫 × 螢火淡金 | **妖精の森ホタル**<br>森ミスト緑 × ライラック紫 × 蛍ゴールド | **요정의 숲 반딧불**<br>포레스트 민트 × 라일락 × 반딧불 골드 | **Forest Fireflies**<br>Misty forest green × starry lilac × firefly gold |
| `dr-green-2` (dreamy) | **翡翠極光夜**<br>極光翡翠綠 × 深靛星空藍 × 銀河銀白 | **エメラルドオーロラ**<br>オーロラエメラルド × 夜空ネイビー × シルバー白 | **에메랄드 오로라 나이트**<br>오로라 에메랄드 × 딥 네이비 × 갤럭시 실버 | **Emerald Aurora**<br>Aurora emerald × deep starry blue × silver white |
| `dr-mint-1` (dreamy) | **人魚姬珍珠貝**<br>湖水粉青藍 × 貝殼粉紫 × 珍珠奶白 | **人魚姫のパールシェル**<br>アクアミント × シェルパープル × パール白 | **인어공주 진주조개**<br>아쿠아 민트 × 쉘 라벤더 × 진주 화이트 | **Mermaid Pearl**<br>Lagoon aqua × seashell lilac × pearl cream |
| `dr-mint-2` (dreamy) | **仙境秘境湖畔**<br>秘境湖藍綠 × 霧靄淺月紫 × 星芒香檳金 | **秘境の幻想湖畔**<br>秘境ブルー緑 × 霧ラベンダー × シャンパンゴールド | **신비한 요정 호수**<br>레이크 틸 × 미스트 퍼플 × 샴페인 골드 | **Enchanted Lagoon**<br>Misty lagoon teal × moon lilac × champagne gold |
| `dr-sky-1` (dreamy) | **極光幻紫霧**<br>冰川淺霧藍 × 幻紫極光 × 靛藍星芒點綴 | **オーロララベンダー**<br>氷河ブルー × オーロラパープル × 星インディゴ | **오로라 라벤더 미스트**<br>글래시어 블루 × 오로라 퍼플 × 스타 인디고 | **Aurora Violet Mist**<br>Glacier mist blue × aurora violet × star indigo |
| `dr-sky-2` (dreamy) | **天空之城雲海**<br>幻夢雲海藍 × 晚霞玫瑰粉 × 星光暖金 | **天空の雲海**<br>雲海ブルー × 夕焼けピンク × 星光ゴールド | **천공의 구름바다**<br>클라우드 블루 × 선셋 핑크 × 스타 골드 | **Sky Castle Clouds**<br>Dreamy cloud blue × sunset rose × star gold |
| `dr-royal-1` (dreamy) | **皇家星空藍**<br>深邃寶石藍 × 星光冷白 × 閃耀香檳金 | **ロイヤル星空青**<br>深い宝石青 × 星光白 × 輝きゴールド | **로열 밤하늘 블루**<br>딥 로열 블루 × 스타 화이트 × 샴페인 골드 | **Royal Starry Sky**<br>Deep sapphire × cool starlight × bright gold |
| `dr-royal-2` (dreamy) | **銀河藍紫幻夜**<br>星際深寶藍 × 霧光薰衣草 × 月亮香檳金 | **ギャラクシーナイト**<br>コズミックブルー × 霧ラベンダー × 月光ゴールド | **은하수 블루 퍼플**<br>딥 갤럭시 블루 × 라벤더 × 문 골드 | **Galaxy Indigo Night**<br>Cosmic navy × misty lavender × moon gold |
| `dr-purple-1` (dreamy) | **薰衣草雲海**<br>粉霧薰衣草紫 × 奶油珍珠白 × 丁香深紫 | **ラベンダー雲海**<br>霧ラベンダー × パール白 × 濃ライラック | **라벤더 구름바다**<br>미스트 라벤더 × 진주 화이트 × 딥 라일락 | **Lavender Cloud Sea**<br>Misty lavender × pearl white × deep lilac |
| `dr-purple-2` (dreamy) | **獨角獸雙色糖**<br>粉紫丁香 × 蜜桃馬卡龍 × 星鑽香檳金 | **ユニコーンキャンディ**<br>ライラック紫 × ピーチマカロン × 星ゴールド | **유니콘 투톤 캔디**<br>라일락 × 피치 마카롱 × 스타 골드 | **Unicorn Pastel Duo**<br>Pastel lilac × peach macaron × star gold |
| `dr-magenta-1` (dreamy) | **魔幻紫紅星雲**<br>夢幻蘭花紫紅 × 柔月星藍 × 星塵亮金 | **幻想オーキッド星雲**<br>オーキッド紫紅 × 星水色 × 星屑金 | **오키드 성운 판타지**<br>오키드 마젠타 × 스타 블루 × 스타 골드 | **Orchid Nebula**<br>Dreamy orchid × moonlight blue × stardust gold |
| `dr-magenta-2` (dreamy) | **暮光紫羅蘭**<br>暮光莓果紫 × 柔霧淡粉 × 奶油月光白 | **黄昏バイオレット**<br>黄昏ベリー紫 × 霧ピンク × 月光クリーム | **트와일라잇 바이올렛**<br>트와일라잇 퍼플 × 미스트 핑크 × 문 크림 | **Twilight Violet**<br>Dusk berry violet × misty pink × moon cream |
| `dr-brown-1` (dreamy) | **星夜可可童話**<br>溫暖胡桃棕 × 霧紫薰衣草 × 星光奶油金 | **星夜ココア童話**<br>胡桃ブラウン × 霧ラベンダー × クリーム金 | **별밤 코코아 동화**<br>월넛 브라운 × 라벤더 × 스타 크림 골드 | **Starry Cocoa Tale**<br>Warm walnut × misty lavender × starry cream |
| `dr-brown-2` (dreamy) | **月光焦糖星沙**<br>柔和星沙駝棕 × 冰霧天藍 × 暖金星鑽 | **月光キャラメル星砂**<br>星砂キャメル × 氷水色 × 星光ゴールド | **달빛 캐러멜 별모래**<br>스타 샌드 브라운 × 아이스 블루 × 스타 골드 | **Moonlit Star Sand**<br>Soft camel sand × icy mist blue × warm gold |
| `dr-mono-1` (dreamy) | **星塵珍珠白**<br>幻彩珍珠白 × 柔霧紫星雲 × 香檳星光金 | **星屑パール白**<br>オーロラ白 × 紫星雲 × シャンパン金 | **스타더스트 진주**<br>오로라 화이트 × 라벤더 미스트 × 샴페인 골드 | **Stardust Pearl**<br>Iridescent white × violet nebula × champagne gold |
| `dr-mono-2` (dreamy) | **月神銀霧灰**<br>月光冷銀灰 × 星空午夜藍 × 冰晶白鑽 | **月の女神シルバー**<br>月光シルバー × 真夜中青 × 氷白ダイヤ | **달의 여신 실버**<br>문라이트 실버 × 미드나잇 블루 × 퓨어 화이트 | **Lunar Silver Mist**<br>Moonlight silver × midnight blue × ice diamond |
| `cl-red-1` (cool) | **暗夜血紅玫瑰**<br>暗黑炭絲絨 × 絲絨正紅玫瑰 × 純白蕾絲 | **真夜中ベルベット薔薇**<br>漆黒ベルベット × 真紅の薔薇 × 純白レース | **다크 벨벳 로즈**<br>차콜 블랙 × 벨벳 레드 × 퓨어 레이스 | **Midnight Blood Rose**<br>Charcoal velvet × crimson rose × pure white lace |
| `cl-red-2` (cool) | **哥德緋紅叛逆**<br>烈焰緋紅 × 曜石暗黑 × 液態銀飾 | **ゴシック真紅**<br>クリムゾンレッド × 漆黒オニキス × メタルシルバー | **고딕 크림슨 펑크**<br>크림슨 레드 × 옵시디언 블랙 × 리퀴드 실버 | **Gothic Crimson**<br>Blazing crimson × obsidian black × liquid silver |
| `cl-pink-1` (cool) | **甜酷黑粉辣妹**<br>暗夜炭黑 × 芭比甜酷粉 × 亮銀金屬鏈 | **甘辛黒ピンク地雷**<br>漆黒ベース × 量産・地雷ピンク × シルバーチェーン | **블랙 핫핑크 펑크**<br>차콜 블랙 × 핫 핑크 × 실버 체인 | **Black & Hot Pink**<br>Charcoal black × hot neon pink × bright silver |
| `cl-pink-2` (cool) | **夜櫻絲絨暗黑**<br>深酒紅夜櫻 × 櫻花淡粉 × 玫瑰金點綴 | **夜桜ベルベット**<br>ダークワイン × 夜桜ピンク × ローズゴールド | **밤벚꽃 다크 벨벳**<br>다크 와인 × 벚꽃 핑크 × 로즈 골드 | **Night Sakura Velvet**<br>Deep burgundy × sakura pink × rose gold |
| `cl-orange-1` (cool) | **萬聖電音焰橘**<br>暗黑曜石底 × 霓虹焰火橘 × 銀白細鑽 | **ハロウィンネオン橙**<br>漆黒ベース × ネオンオレンジ × シルバー白 | **할로윈 네온 오렌지**<br>옵시디언 블랙 × 네온 오렌지 × 실버 화이트 | **Neon Flame Black**<br>Obsidian black × neon flame orange × silver |
| `cl-orange-2` (cool) | **賽博暮橘紫夜**<br>深邃午夜紫 × 霓虹焦糖橘 × 炫光琥珀金 | **サイバー紫橙夜**<br>真夜中パープル × ネオン橙 × アンバー金 | **사이버 퍼플 오렌지**<br>미드나잇 퍼플 × 네온 오렌지 × 앰버 골드 | **Cyber Dusk Violet**<br>Midnight purple × neon orange × amber gold |
| `cl-yellow-1` (cool) | **街頭黑金閃電**<br>極致曜石黑 × 電光檸檬黃 × 純白反光 | **黒金ライトニング**<br>漆黒ベース × エレクトリック黄 × フラッシュ白 | **블랙 골드 라이트닝**<br>옵시디언 블랙 × 일렉트릭 옐로우 × 화이트 | **Black Gold Voltage**<br>Jet obsidian × electric lemon × crisp white |
| `cl-yellow-2` (cool) | **暗金宮廷徽章**<br>絲絨暗夜黑 × 皇家炫金黃 × 象牙白邊 | **ダークゴールド紋章**<br>ベルベット黒 × 王室ゴールド × アイボリー | **다크 골드 엠블럼**<br>벨벳 블랙 × 로열 골드 × 아이보리 | **Dark Royal Crest**<br>Velvet black × royal gold × ivory trim |
| `cl-green-1` (cool) | **賽博酸綠電光**<br>暗夜機甲黑 × 霓虹萊姆綠 × 液態銀框 | **サイバーライム黒**<br>メカブラック × ネオンライム × メタルシルバー | **사이버 네온 라임**<br>메카 블랙 × 네온 라임 × 리퀴드 실버 | **Cyber Acid Lime**<br>Mecha black × neon lime × liquid silver |
| `cl-green-2` (cool) | **史萊哲林暗綠**<br>極深祖母綠黑 × 翡翠寶石綠 × 液態銀飾 | **深緑エメラルド寮**<br>ダークグリーン黒 × エメラルド × メタルシルバー | **다크 에메랄드 고딕**<br>딥 포레스트 블랙 × 에메랄드 × 실버 | **Dark Emerald House**<br>Deep emerald black × jewel green × silver |
| `cl-mint-1` (cool) | **賽博黑綠電光**<br>暗夜機甲黑 × 薄荷電光綠 × 霓虹玫紅點綴 | **サイバー黒ミント**<br>メカブラック × ネオンミント × ネオンピンク | **사이버 블랙 민트**<br>메카 블랙 × 일렉트릭 민트 × 네온 핑크 | **Cyber Mint Pulse**<br>Mecha black × electric mint × neon rose |
| `cl-mint-2` (cool) | **電音冰青極客**<br>深邃暗青黑 × 電音霓虹青 × 純白金屬 | **サイバーアイスシアン**<br>ダークシアン黒 × ネオンシアン × ホワイト銀 | **사이버 네온 시안**<br>딥 다크 틸 × 네온 시안 × 화이트 메탈 | **Cyber Ice Cyan**<br>Dark teal black × neon cyan × crisp white |
| `cl-sky-1` (cool) | **冰藍電競光刃**<br>暗影曜石黑 × 電光冰天藍 × 銀白細鑽 | **アイスブルーブレード**<br>漆黒オニキス × ネオンアイス青 × 銀白 | **아이스 블루 블레이드**<br>옵시디언 블랙 × 일렉트릭 블루 × 실버 | **Ice Blue Blade**<br>Obsidian black × electric ice blue × silver |
| `cl-sky-2` (cool) | **千禧銀藍未來**<br>冷調太空灰藍 × 螢光天藍 × 曜石黑框 | **Y2Kシルバーブルー**<br>スペースブルー × ネオンスカイ × シルバー枠 | **Y2K 실버 블루**<br>스페이스 네이비 × 네온 스카이 × 실버 | **Y2K Cyber Silver**<br>Space slate blue × neon sky × cool silver |
| `cl-royal-1` (cool) | **舞台電光寶藍**<br>深海暗夜藍 × 電光克萊因藍 × 亮銀細鑽 | **エレクトリック・クライン**<br>深海ブラック × クラインブルー × 銀ダイヤ | **일렉트릭 클라인 블루**<br>딥 나이트 블루 × 클라인 블루 × 실버 | **Stage Klein Blue**<br>Deep night blue × electric Klein blue × bright silver |
| `cl-royal-2` (cool) | **午夜爵士靛藍**<br>深墨海軍藍 × 亮電鈷藍 × 復古香檳金 | **真夜中ジャズ紺**<br>濃インク紺 × コバルトブルー × シャンパンゴールド | **미드나잇 재즈 인디고**<br>딥 네이비 × 일렉트릭 코발트 × 빈티지 골드 | **Midnight Jazz Blue**<br>Ink navy × electric cobalt × vintage gold |
| `cl-purple-1` (cool) | **暗夜紫晶魔女**<br>夜幕深紫黑 × 夢幻魔藥紫 × 復古淡金 | **真夜中アメジスト魔女**<br>ナイトパープル黒 × 魔法パープル × アンティーク金 | **다크 아메시스트 위치**<br>나이트 퍼플 블랙 × 매직 퍼플 × 앤틱 골드 | **Amethyst Witch**<br>Midnight plum × potion violet × antique gold |
| `cl-purple-2` (cool) | **暮紫哥德學院**<br>暗石板深紫 × 霧紫梅果 × 象牙古白 | **夕紫ゴシック寮**<br>ダークスレート紫 × くすみプラム × アンティークアイボリー | **고딕 플럼 아카데미아**<br>다크 슬레이트 × 뮤트 플럼 × 앤틱 아이보리 | **Gothic Plum Hall**<br>Dark slate violet × dusty plum × antique ivory |
| `cl-magenta-1` (cool) | **千禧甜酷辣妹**<br>高飽和洋紅 × 電音冰青撞色 × 曜石炭黑 | **Y2K甘辛ネオン**<br>鮮烈マゼンタ × ネオンシアン × 漆黒ベース | **Y2K 하이틴 핫핑크**<br>핫 마젠타 × 네온 시안 × 차콜 블랙 | **Y2K Hyper Pop**<br>Hot magenta × electric cyan × charcoal black |
| `cl-magenta-2` (cool) | **霓虹夜幕洋紅**<br>暗夜霓虹紫黑 × 炫光玫洋紅 × 電光亮金 | **ネオンナイトマゼンタ**<br>ダークパープル × 鮮烈マゼンタ × ネオンゴールド | **네온 나이트 마젠타**<br>다크 네온 퍼플 × 핫 마젠타 × 일렉트릭 골드 | **Neon Night Berry**<br>Dark neon purple × glowing magenta × gold pop |
| `cl-brown-1` (cool) | **黑巧古銅爵士**<br>極深黑巧棕 × 焦糖古銅金 × 奶油米白 | **ビターチョコ＆ブロンズ**<br>極深ビター茶 × キャラメル銅 × クリーム白 | **다크초코 브론즈 재즈**<br>다크 초코 × 캐러멜 브론즈 × 크림 화이트 | **Dark Choco Jazz**<br>Espresso brown × caramel bronze × cream ivory |
| `cl-brown-2` (cool) | **煙燻皮革暗褐**<br>暗夜濃焙褐 × 復古琥珀棕 × 銀灰金屬 | **スモークレザー**<br>濃焙煎ブラウン × 琥珀レザー × 銀灰メタル | **스모크 레더 브라운**<br>다크 로스트 × 빈티지 앰버 × 실버 메탈 | **Smoked Leather**<br>Dark roasted brown × amber leather × silver |
| `cl-mono-1` (cool) | **月光銀黑極簡**<br>曜石暗黑 × 液態冷銀灰 × 星光純白 | **月光モノトーン銀**<br>漆黒オニキス × クール銀灰 × 星純白 | **문라이트 실버 블랙**<br>옵시디언 블랙 × 쿨 실버 × 퓨어 화이트 | **Moonlight Minimal**<br>Obsidian black × liquid silver × crisp white |
| `cl-mono-2` (cool) | **龐克黑白棋盤**<br>極致炭黑底 × 純白蕾絲對比 × 亮銀金屬 | **パンク白黒チェッカー**<br>漆黒ベース × 純白レース × メタル銀 | **펑크 블랙앤화이트**<br>차콜 블랙 × 퓨어 화이트 × 실버 메탈 | **Punk Monochrome**<br>Jet charcoal × pure white lace × steel silver |
| `vt-red-1` (vintage) | **波爾多絲絨紅**<br>復古波爾多紅 × 羊絨暖杏白 × 古董黃銅金 | **ボルドーベルベット**<br>レトロボルドー × ウォームアプリコット × アンティーク真鍮 | **보르도 벨벳 레드**<br>빈티지 보르도 × 웜 아이보리 × 앤틱 브라스 | **Bordeaux Velvet**<br>Vintage bordeaux × warm cashmere × antique brass |
| `vt-red-2` (vintage) | **法式磚紅畫報**<br>復古法式磚紅 × 舊報紙米白 × 深胡桃木 | **フレンチレンガポスター**<br>レトロレンガ × 古紙クリーム × くるみブラウン | **프렌치 브릭 포스터**<br>빈티지 브릭 레드 × 빈티지 페이퍼 × 월넛 | **Vintage Brick Poster**<br>Vintage brick red × aged paper × dark walnut |
| `vt-pink-1` (vintage) | **乾燥煙燻玫瑰**<br>復古乾玫瑰 × 蕾絲米杏 × 暗古銅棕 | **スモークドライローズ**<br>ドライローズ × レース生成り × ブロンズ茶 | **드라이 스모크 로즈**<br>말린 장미 × 레이스 베이지 × 다크 브론즈 | **Smoky Dried Rose**<br>Vintage dried rose × ecru lace × dark bronze |
| `vt-pink-2` (vintage) | **復古薔薇信箋**<br>懷舊粉霧薔薇 × 暖羊皮紙白 × 溫柔胡桃棕 | **レトロ薔薇レター**<br>くすみ薔薇 × 羊皮紙クリーム × 胡桃茶 | **빈티지 로즈 레터**<br>더스티 로즈 × 양피지 크림 × 웜 월넛 | **Vintage Rose Letter**<br>Dusty rose mist × parchment white × warm walnut |
| `vt-orange-1` (vintage) | **暖陽赤陶陶土**<br>地中海赤陶橘 × 復古暖杏白 × 霧藍古瓷 | **テラコッタ陶器**<br>地中海テラコッタ × 暖生成り × 霧青磁 | **테라코타 빈티지**<br>지중해 테라코타 × 웜 크림 × 빈티지 블루 | **Sunlit Terracotta**<br>Warm terracotta × vintage ivory × muted slate |
| `vt-orange-2` (vintage) | **琥珀蜂蜜鬆餅**<br>暖陽琥珀橘 × 奶油米白 × 深焙黑巧 | **琥珀ハニーワッフル**<br>ウォームアンバー × クリーム白 × ビター茶 | **앰버 허니 와플**<br>웜 앰버 × 크림 아이보리 × 다크 초코 | **Amber Honey Waffle**<br>Warm amber × creamy ivory × espresso cocoa |
| `vt-yellow-1` (vintage) | **法式芥末油畫**<br>懷舊芥末黃 × 羊皮紙暖白 × 復古橄欖綠 | **フレンチマスタード**<br>レトロマスタード × 羊皮紙白 × オリーブグリーン | **프렌치 머스터드**<br>빈티지 머스터드 × 양피지 크림 × 올리브 그린 | **Mustard Oil Painting**<br>Vintage mustard × parchment white × olive green |
| `vt-yellow-2` (vintage) | **古董懷錶暖金**<br>陳釀香檳暖金 × 奶油蕾絲杏 × 深焙咖啡棕 | **アンティーク懐中時計**<br>アンティークゴールド × レース生成り × コーヒーブラウン | **앤틱 회중시계 골드**<br>앤틱 샴페인 × 크림 레이스 × 커피 브라운 | **Antique Pocket Watch**<br>Aged champagne gold × ecru lace × roasted coffee |
| `vt-green-1` (vintage) | **宇治抹茶奶綠**<br>溫柔抹茶綠 × 燕麥奶白 × 深焙可可 | **宇治抹茶ミルク**<br>優しい抹茶緑 × オーツ白 × 濃ココア | **말차 오트 라떼**<br>소프트 말차 × 오트 밀크 × 다크 코코아 | **Uji Matcha Latte**<br>Soft matcha × oat milk white × dark cocoa |
| `vt-green-2` (vintage) | **英倫復古森綠**<br>復古墨松綠 × 羊皮紙米白 × 復古黃銅金 | **英国クラシカルグリーン**<br>ディープグリーン × 羊皮紙白 × アンティーク真鍮 | **브리티시 포레스트**<br>빈티지 딥그린 × 양피지 크림 × 앤틱 브라스 | **British Heritage Green**<br>Vintage pine green × parchment × antique brass |
| `vt-mint-1` (vintage) | **古瓷青釉茶席**<br>復古灰青釉 × 米杏宣紙白 × 暖胡桃木棕 | **青磁ティータイム**<br>レトロ青磁灰 × 和紙生成り × 胡桃茶 | **청자 티타임**<br>빈티지 청자 × 한지 아이보리 × 월넛 브라운 | **Celadon Tea Set**<br>Antique celadon × rice-paper ecru × walnut |
| `vt-mint-2` (vintage) | **威尼斯復古綠**<br>煙燻孔雀青 × 奶霜舊米白 × 古銅暖金 | **ヴェネチアングリーン**<br>くすみピーコック × レトロクリーム × アンティーク銅 | **베니스 빈티지 민트**<br>스모키 피콕 × 빈티지 크림 × 앤틱 골드 | **Venetian Vintage Teal**<br>Smoky peacock × aged cream × antique bronze |
| `vt-sky-1` (vintage) | **昭和霧藍畫報**<br>莫蘭迪霧霾藍 × 舊書頁米白 × 暖磚焦糖 | **昭和くすみ青ポスター**<br>くすみスモーク青 × 古書クリーム × レンガ茶 | **레트로 헤이즈 블루**<br>뮤트 헤이즈 블루 × 올드 페이퍼 × 브릭 캐러멜 | **Retro Haze Poster**<br>Dusty slate blue × aged book page × warm brick |
| `vt-sky-2` (vintage) | **古典青花釉藍**<br>溫潤灰藍瓷 × 象牙奶油白 × 復古黃銅金 | **クラシカル染付青**<br>穏やか青磁ブルー × アイボリー × 真鍮ゴールド | **클래식 도자기 블루**<br>차분한 세라믹 블루 × 아이보리 × 브라스 골드 | **Porcelain Glaze Blue**<br>Soft ceramic blue × ivory cream × brass gold |
| `vt-royal-1` (vintage) | **古董海軍書房**<br>復古灰調靛藍 × 舊羊皮暖白 × 古銅金飾 | **アンティークネイビー書斎**<br>くすみインディゴ × 羊皮紙白 × アンティーク銅 | **앤틱 네이비 서재**<br>빈티지 인디고 × 양피지 크림 × 앤틱 골드 | **Antique Navy Study**<br>Muted indigo × parchment white × antique bronze |
| `vt-royal-2` (vintage) | **深藍丹寧咖啡**<br>復古水洗靛藍 × 燕麥烤奶白 × 焦糖皮革棕 | **インディゴデニム＆珈琲**<br>ウォッシュデニム × ローストオーツ × レザーブラウン | **딥 데님 커피**<br>워싱 인디고 × 오트 크림 × 레더 브라운 | **Indigo Denim Roast**<br>Washed indigo × toasted oat × leather brown |
| `vt-purple-1` (vintage) | **煙燻紫丁香茶**<br>復古灰藕紫 × 奶油羊皮白 × 深梅果棕 | **スモークライラックティー**<br>くすみ藤灰 × クリーム白 × プラムブラウン | **스모크 라일락 티**<br>더스티 라일락 × 크림 화이트 × 플럼 브라운 | **Smoky Lilac Tea**<br>Vintage mauve × cream parchment × plum brown |
| `vt-purple-2` (vintage) | **古典鳶尾絲絨**<br>低飽和鳶尾紫 × 暖杏蕾絲白 × 古董香檳金 | **クラシカルアイリス**<br>くすみアイリス × 生成りレース × アンティーク金 | **클래식 아이리스 벨벳**<br>뮤트 아이리스 × 크림 레이스 × 앤틱 골드 | **Classic Iris Velvet**<br>Muted iris purple × ecru lace × antique gold |
| `vt-magenta-1` (vintage) | **無花果紅酒醬**<br>復古梅果紫紅 × 燕麥奶油白 × 焦糖古銅 | **いちじくワインソース**<br>レトロプラム紅 × オーツ白 × キャラメル銅 | **무화과 와인 잼**<br>빈티지 무화과 × 오트 크림 × 캐러멜 브론즈 | **Fig Wine Compote**<br>Vintage fig berry × oat cream × caramel bronze |
| `vt-magenta-2` (vintage) | **藕粉古典油畫**<br>煙燻紫藕粉 × 暖米宣紙白 × 深紅木收邊 | **くすみピンク古典油絵**<br>スモークモーブ × 和紙生成り × マホガニー | **모브 클래식 유화**<br>스모크 모브 × 웜 아이보리 × 마호가니 | **Mauve Oil Painting**<br>Smoky mauve rose × warm ecru × deep mahogany |
| `vt-brown-1` (vintage) | **焦糖伯爵奶茶**<br>溫柔烤奶茶 × 奶泡象牙白 × 濃郁焦糖棕 | **キャラメル紅茶ラテ**<br>ローストミルクティー × フォーム白 × 濃キャラメル | **캐러멜 얼그레이 라떼**<br>밀크티 베이지 × 아이보리 폼 × 딥 캐러멜 | **Caramel Earl Grey**<br>Roasted milk tea × ivory foam × deep caramel |
| `vt-brown-2` (vintage) | **可可生乳捲**<br>濃郁摩卡可可 × 生乳奶油白 × 焦糖香檳金 | **ココア生ロール**<br>濃厚モカココア × 生クリーム白 × シャンパンゴールド | **코코아 생크림 롤**<br>리치 모카 × 생크림 화이트 × 샴페인 골드 | **Cocoa Cream Roll**<br>Rich mocha cocoa × fresh cream × champagne gold |
| `vt-mono-1` (vintage) | **燕麥亞麻蕾絲**<br>復古亞麻暖灰 × 蕾絲奶油白 × 胡桃深棕 | **オーツリネンレース**<br>レトロ麻ベージュ × レース白 × 胡桃濃茶 | **오트 린넨 레이스**<br>빈티지 린넨 × 크림 레이스 × 월넛 브라운 | **Oat Linen Lace**<br>Vintage warm linen × cream lace × walnut brown |
| `vt-mono-2` (vintage) | **舊膠片銀灰褐**<br>懷舊暖銀灰 × 象牙米杏 × 復古古銅金 | **ヴィンテージフィルム**<br>銀グレージュ × アイボリー × アンティーク銅 | **올드 필름 그레이지**<br>빈티지 실버 그레이 × 아이보리 × 앤틱 골드 | **Vintage Film Silver**<br>Warm film greige × ivory ecru × antique bronze |

</details>
