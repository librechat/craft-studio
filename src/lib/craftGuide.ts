import affiliateShopsRaw from '@/data/affiliateShops.json';
import { DEFAULT_LOCALE, type Locale } from '@/i18n';
import { resolveCarrierGeometry } from '@/lib/carrierGeometry';
import { resolveMaterialSummary } from '@/lib/materialResolver';
import { normalizeRibbonBorderConfig } from '@/lib/ribbonPatterns';
import type {
  AffiliateCatalog,
  AffiliateShop,
  EssentialCraftTool,
  MaterialCategory,
  ResolvedMaterialItem,
} from '@/types/affiliate';
import type { CardDesignState, CustomOverlayState } from '@/types/canvas';

const AFFILIATE_CATALOG = affiliateShopsRaw as AffiliateCatalog;

/** 依語系與材料分類解析抗死鏈合作賣場設定 */
export function findAffiliateShop(
  locale: Locale,
  category: MaterialCategory,
  itemKey?: string
): AffiliateShop | undefined {
  const byLocale = AFFILIATE_CATALOG.shops.filter((s) => s.locale === locale);
  if (itemKey) {
    const exact = byLocale.find((s) => s.category === category && s.itemKey === itemKey);
    if (exact) return exact;
  }
  const matched = byLocale.find((s) => s.category === category && !s.itemKey);
  if (matched) return matched;
  return AFFILIATE_CATALOG.shops.find(
    (s) => s.locale === DEFAULT_LOCALE && s.category === category
  );
}

/** 依目前設計與語系解析「這張草稿的精準材料清單」，自動附掛對應區域之合作賣場網址 */
export function resolveCraftShoppingList(
  design: CardDesignState,
  customOverlay?: CustomOverlayState | null,
  locale: Locale = DEFAULT_LOCALE
): ResolvedMaterialItem[] {
  const items = resolveMaterialSummary(design, customOverlay, locale);
  return items.map((item) => ({
    ...item,
    shop: findAffiliateShop(locale, item.category),
  }));
}

interface EssentialToolCopy {
  itemKey: EssentialCraftTool['itemKey'];
  name: string;
  hint: string;
}

const ESSENTIAL_TOOLS_BY_LOCALE: Record<Locale, EssentialToolCopy[]> = {
  'zh-TW': [
    {
      itemKey: 'tool_glue',
      name: 'B7000 透明膠水／熱熔膠槍',
      hint: '黏貼蝴蝶結、寶石扣與水鑽不泛白',
    },
    {
      itemKey: 'tool_tweezers',
      name: '細尖彎頭鑷子',
      hint: '精準夾取珍珠、小水鑽與鍊條對位',
    },
    {
      itemKey: 'tool_tape',
      name: '透明強黏雙面膠（5～8mm）',
      hint: '固定打褶緞帶與蕾絲裙邊最服貼',
    },
    {
      itemKey: 'tool_scissors',
      name: '手作紗剪／小布剪刀',
      hint: '修剪緞帶尾端斜角與底紙輪廓',
    },
  ],
  ja: [
    {
      itemKey: 'tool_glue',
      name: 'B7000 透明ボンド／グルーガン',
      hint: 'リボンやビジューが白化せずしっかり接着',
    },
    {
      itemKey: 'tool_tweezers',
      name: '精密先曲がりピンセット',
      hint: 'パール・ストーン・細かいパーツの位置合わせに',
    },
    {
      itemKey: 'tool_tape',
      name: '手芸用クリア両面テープ（5〜8mm）',
      hint: 'フリルリボンやレースの仮止め・固定に便利',
    },
    {
      itemKey: 'tool_scissors',
      name: 'クラフト用カットはさみ',
      hint: 'リボンの端処理や配置台紙のカットに',
    },
  ],
  ko: [
    {
      itemKey: 'tool_glue',
      name: 'B7000 투명 공예 접착제 / 글루건',
      hint: '리본·보석 파츠를 백화 현상 없이 단단히 고정',
    },
    {
      itemKey: 'tool_tweezers',
      name: '세밀 곡선 핀셋',
      hint: '진주·큐빅·작은 파츠 정밀 배치용',
    },
    {
      itemKey: 'tool_tape',
      name: '투명 강력 양면테이프 (5~8mm)',
      hint: '프릴 리본과 레이스 테두리 고정에 필수',
    },
    {
      itemKey: 'tool_scissors',
      name: '리본 공예 가위',
      hint: '리본 끝 정리 및 실물 가이드 오리기용',
    },
  ],
  en: [
    {
      itemKey: 'tool_glue',
      name: 'B7000 Clear Glue / Hot Glue Gun',
      hint: 'Bonds bows, cabochons & gems without fogging',
    },
    {
      itemKey: 'tool_tweezers',
      name: 'Fine Curved Craft Tweezers',
      hint: 'For placing pearls, chains & tiny rhinestones',
    },
    {
      itemKey: 'tool_tape',
      name: 'Clear Double-Sided Tape (5–8 mm)',
      hint: 'Secures pleated ribbons & lace edges cleanly',
    },
    {
      itemKey: 'tool_scissors',
      name: 'Detail Ribbon & Craft Scissors',
      hint: 'Crisp ribbon tail cuts & stencil trimming',
    },
  ],
};

/** 取得該語系之 4 項新手必備手作道具與對應賣場連結 */
export function getEssentialCraftTools(
  locale: Locale = DEFAULT_LOCALE
): EssentialCraftTool[] {
  const list = ESSENTIAL_TOOLS_BY_LOCALE[locale] ?? ESSENTIAL_TOOLS_BY_LOCALE[DEFAULT_LOCALE];
  return list.map((tool) => {
    const shop = findAffiliateShop(locale, 'craft_tools', tool.itemKey)!;
    return {
      id: `essential-${tool.itemKey}`,
      itemKey: tool.itemKey,
      name: tool.name,
      hint: tool.hint,
      category: 'craft_tools',
      shop,
    };
  });
}

/** 供 A4 列印底紙底部精簡呈現之單行「必備道具」清單 */
export function getEssentialToolsPrintLine(locale: Locale = DEFAULT_LOCALE): string {
  switch (locale) {
    case 'ja':
      return 'B7000ボンド／グルーガン・先曲がりピンセット・透明両面テープ・はさみ';
    case 'ko':
      return 'B7000 접착제/글루건 · 곡선 핀셋 · 투명 양면테이프 · 공예 가위';
    case 'en':
      return 'B7000 or hot glue, curved tweezers, clear double-sided tape, craft scissors';
    default:
      return 'B7000 膠水／熱熔膠、彎頭鑷子、透明雙面膠、手作剪刀';
  }
}

/**
 * 依目前卡套邊框結構、配件數量與透明片動態產出 4 步驟精簡「動手做開工步驟」，
 * 供 A4 1:1 描圖底紙列印攜帶與製作參考。
 */
export function buildCraftActionSteps(
  design: CardDesignState,
  customOverlay?: CustomOverlayState | null,
  locale: Locale = DEFAULT_LOCALE
): string[] {
  const carrier = resolveCarrierGeometry(design.carrierId);
  const innerMm = `${carrier.physicalInnerMm.width}×${carrier.physicalInnerMm.height}mm`;
  const count = design.decorItems.length;
  const hasOverlay = Boolean(customOverlay);

  if (locale === 'ja') {
    const step1 = `空の${carrier.code}硬質ケースの保護フィルムを剥がし、右の${innerMm}台紙を切って中に入れます。`;
    let step2: string;
    if (design.templateId === 'ribbon_ita') {
      const cfg = normalizeRibbonBorderConfig(design.ribbonBorderConfig);
      const innerName = cfg.innerTrim === 'lace' ? '細レース' : '細サテンリボン';
      if (cfg.ribbonLayers === 'fabric') {
        if (cfg.outerLace) {
          step2 =
            cfg.innerTrim !== 'none'
              ? `土台ワイドレースを貼り、窓を切り抜いた布カバーで枠を包んで内枠を${innerName}で仕上げます。`
              : '外周に土台ワイドレースを貼り、窓を切り抜いた布カバーを四隅にシワなく貼ります。';
        } else {
          step2 =
            cfg.innerTrim !== 'none'
              ? `中央を切り抜いた布カバーで${carrier.code}枠を包み、内枠を${innerName}で整えます。`
              : `中央を切り抜いた布カバーを${carrier.code}枠に両面テープでシワなく貼り付けます。`;
        }
      } else if (cfg.outerLace && cfg.ribbonLayers === 2) {
        step2 =
          cfg.innerTrim !== 'none'
            ? `土台ワイドレース→2重フリルリボンを順に貼り、内枠を${innerName}で仕上げます。`
            : '外周に土台ワイドレースを貼り、その上に2重フリルリボンを角を整えながら重ねます。';
      } else if (cfg.outerLace) {
        step2 =
          cfg.innerTrim !== 'none'
            ? `土台レースを貼った上にフリルリボンを重ね、内枠を${innerName}で整えます。`
            : '外周に土台レースを貼り、幅広フリルリボンを四隅を整えながら重ね貼りします。';
      } else if (cfg.ribbonLayers === 2) {
        step2 =
          cfg.innerTrim !== 'none'
            ? `${carrier.code}枠に2重フリルリボンを重ね貼りし、内枠を${innerName}で縁取りします。`
            : `${carrier.code}枠の外側から2重フリルリボンを重ね貼りし、四隅を固定します。`;
      } else {
        step2 =
          cfg.innerTrim !== 'none'
            ? `${carrier.code}外周にフリルリボンを貼り、内枠の縫い目を${innerName}で整えます。`
            : `${carrier.code}外周にフリルリボンを両面テープで仮止めしてからしっかり固定します。`;
      }
    } else if (design.templateId === 'korean_guka') {
      step2 = 'ケースの4辺に沿ってラインストーンチェーンを貼り、上部の差し込み口を避けて整えます。';
    } else {
      step2 = 'フリル口金で枠に沿ってデコホイップを均一に絞り、上部挿入口と中央を空けます。';
    }

    const step3 =
      count > 0
        ? `台紙の番号 ①〜${count} に合わせ、リボンなど大きめパーツから仮置き確認して接着します。`
        : '枠の浮きがないか確認し、お好みで四隅にストーンやシールを足してバランスを整えます。';
    const step4 = hasOverlay
      ? '接着剤が完全に乾いたら台紙を抜き、クリアシートと推しトレカを差し込んで完成！'
      : '接着剤がしっかり乾いてから台紙を抜き、推しのトレカを差し込んで完成です！';

    return [step1, step2, step3, step4];
  }

  if (locale === 'ko') {
    const step1 = `빈 ${carrier.code} 탑로더 보호필름을 떼고 오른쪽 ${innerMm} 가이드를 오려 안에 끼워 주세요.`;
    let step2: string;
    if (design.templateId === 'ribbon_ita') {
      const cfg = normalizeRibbonBorderConfig(design.ribbonBorderConfig);
      const innerName = cfg.innerTrim === 'lace' ? '얇은 레이스' : '얇은 새틴 리본';
      if (cfg.ribbonLayers === 'fabric') {
        if (cfg.outerLace) {
          step2 =
            cfg.innerTrim !== 'none'
              ? `바깥 와이드 레이스를 붙인 뒤 중앙을 오린 패브릭 원단으로 감싸고 안쪽을 ${innerName}로 마감해요.`
              : '외곽에 와이드 레이스를 붙이고 중앙 창을 오린 패브릭 원단을 모서리 주름 없이 붙여요.';
        } else {
          step2 =
            cfg.innerTrim !== 'none'
              ? `중앙을 오린 패브릭 원단으로 ${carrier.code} 테두리를 감싸고 안쪽을 ${innerName}로 정리해요.`
              : `중앙을 오린 패브릭 원단을 ${carrier.code} 테두리에 양면테이프로 매끈하게 감싸 붙여요.`;
        }
      } else if (cfg.outerLace && cfg.ribbonLayers === 2) {
        step2 =
          cfg.innerTrim !== 'none'
            ? `바깥 와이드 레이스 → 2단 프릴 리본 순으로 붙이고 안쪽을 ${innerName}로 마감해요.`
            : '외곽에 와이드 레이스를 먼저 붙인 뒤 2단 프릴 리본을 모서리에 맞춰 겹쳐 붙여요.';
      } else if (cfg.outerLace) {
        step2 =
          cfg.innerTrim !== 'none'
            ? `바깥 레이스 위에 프릴 리본을 붙이고 안쪽 이음새를 ${innerName}로 정리해요.`
            : '외곽에 와이드 레이스를 붙이고 그 위에 프릴 리본을 주름 잡아 붙여요.';
      } else if (cfg.ribbonLayers === 2) {
        step2 =
          cfg.innerTrim !== 'none'
            ? `${carrier.code} 테두리에 2단 프릴 리본을 겹쳐 붙이고 안쪽을 ${innerName}로 마감해요.`
            : `${carrier.code} 테두리에 바깥쪽부터 2단 프릴 리본을 겹쳐 붙이고 모서리를 고정해요.`;
      } else {
        step2 =
          cfg.innerTrim !== 'none'
            ? `${carrier.code} 외곽에 프릴 리본을 붙이고 안쪽 마감선을 ${innerName}로 정리해요.`
            : `${carrier.code} 외곽에 프릴 리본을 양면테이프로 가고정한 뒤 단단히 붙여 주세요.`;
      }
    } else if (design.templateId === 'korean_guka') {
      step2 = '탑로더 네 변을 따라 큐빅 체인 테두리를 붙이고 위쪽 투입구가 막히지 않게 마감해요.';
    } else {
      step2 = '프릴 깍지로 테두리를 따라 데코덴 크림을 고르게 짜고 위쪽 투입구와 중앙은 비워 둬요.';
    }

    const step3 =
      count > 0
        ? `도안 번호 ①~${count}에 맞춰 리본 등 큰 파츠부터 가배치해 얼굴 가림을 확인한 뒤 붙여요.`
        : '테두리가 들뜨지 않았는지 확인한 뒤 취향에 맞게 모서리에 큐빅이나 스티커를 더해 주세요.';
    const step4 = hasOverlay
      ? '접착제가 완전히 마르면 가이드를 빼고 투명 필름과 최애 포카를 함께 넣어 완성하세요!'
      : '접착제가 충분히 마른 뒤 가이드를 빼고 최애 포토카드를 넣으면 완성!';

    return [step1, step2, step3, step4];
  }

  if (locale === 'en') {
    const step1 = `Peel film off an empty ${carrier.code} toploader, cut out the ${innerMm} guide, and slip it inside.`;
    let step2: string;
    if (design.templateId === 'ribbon_ita') {
      const cfg = normalizeRibbonBorderConfig(design.ribbonBorderConfig);
      const innerName = cfg.innerTrim === 'lace' ? 'slim lace' : 'narrow satin trim';
      if (cfg.ribbonLayers === 'fabric') {
        if (cfg.outerLace) {
          step2 =
            cfg.innerTrim !== 'none'
              ? `Glue outer wide lace, wrap the cut-window fabric cover cleanly around the frame, and finish inside with ${innerName}.`
              : 'Glue outer wide lace first, then adhere the cut-window flat fabric cover smoothly around all edges.';
        } else {
          step2 =
            cfg.innerTrim !== 'none'
              ? `Wrap the cut-window flat fabric cover smoothly over the ${carrier.code} border, then seal the inner seam with ${innerName}.`
              : `Adhere the cut-window flat fabric cover cleanly around the ${carrier.code} frame with clear tape & glue.`;
        }
      } else if (cfg.outerLace && cfg.ribbonLayers === 2) {
        step2 =
          cfg.innerTrim !== 'none'
            ? `Glue outer wide lace, layer both pleated ribbons, then seal the inner seam with ${innerName}.`
            : 'Glue outer wide lace around the edge, then stack both pleated ribbons smoothly at corners.';
      } else if (cfg.outerLace) {
        step2 =
          cfg.innerTrim !== 'none'
            ? `Attach outer lace and pleated ribbon, then finish the inner edge with ${innerName}.`
            : 'Glue the outer lace ruffle first, then layer the pleated ribbon neatly around all corners.';
      } else if (cfg.ribbonLayers === 2) {
        step2 =
          cfg.innerTrim !== 'none'
            ? `Layer both pleated ribbons along the ${carrier.code} border, then add ${innerName} inside.`
            : `Layer both pleated ribbons from outer to inner edge, securing all four corners flat.`;
      } else {
        step2 =
          cfg.innerTrim !== 'none'
            ? `Attach the pleated ribbon around the ${carrier.code} frame, then cover the inner seam with ${innerName}.`
            : `Tack the pleated ribbon around the ${carrier.code} edge with clear tape, then secure firmly.`;
      }
    } else if (design.templateId === 'korean_guka') {
      step2 = 'Line all four edges with rhinestone chain trim, keeping the top card opening clear.';
    } else {
      step2 = 'Pipe even ruffled decoden cream along the border, leaving the top slot and face area clear.';
    }

    const step3 =
      count > 0
        ? `Match markers ①–${count}: dry-fit bows & larger charms first, then glue pearls, chains & gems.`
        : 'Confirm frame edges lie flat, then add optional accent gems or stickers at the corners.';
    const step4 = hasOverlay
      ? 'Let adhesive cure fully, remove the paper guide, and insert your clear overlay & photocard!'
      : 'Let adhesive cure completely, pull out the paper guide, and slide in your photocard!';

    return [step1, step2, step3, step4];
  }

  // zh-TW (default)
  const step1 = `撕除空白 ${carrier.code} 硬卡套雙面保護膜，剪下右側 ${innerMm} 底紙塞進卡套內當對位板。`;
  let step2: string;
  if (design.templateId === 'ribbon_ita') {
    const cfg = normalizeRibbonBorderConfig(design.ribbonBorderConfig);
    const innerName = cfg.innerTrim === 'lace' ? '細蕾絲' : '細緞帶';
    if (cfg.ribbonLayers === 'fabric') {
      if (cfg.outerLace) {
        step2 =
          cfg.innerTrim !== 'none'
            ? `先沿外緣貼上底層大蕾絲裙邊，再包覆挖空中央窗格的平布套邊框，最後用${innerName}收齊內圈。`
            : '先沿外緣貼上底層大蕾絲裙邊，再將挖空中央窗格的平布套平整黏貼於卡套外框。';
      } else {
        step2 =
          cfg.innerTrim !== 'none'
            ? `將挖空中央窗格的平布套平整包覆 ${carrier.code} 邊框，再以${innerName}滾邊修飾內圈收口。`
            : `將挖空中央窗格的平布套沿 ${carrier.code} 邊緣以雙面膠平整貼合，四角修剪服貼不翹邊。`;
      }
    } else if (cfg.outerLace && cfg.ribbonLayers === 2) {
      step2 =
        cfg.innerTrim !== 'none'
          ? `依序貼上底層大蕾絲 → 疊貼雙層打褶緞帶裙 → 內圈以${innerName}滾邊遮蓋接縫。`
          : '先沿外緣貼上底層大蕾絲裙邊，再由外而內疊貼雙層打褶緞帶，轉角摺平收口。';
    } else if (cfg.outerLace) {
      step2 =
        cfg.innerTrim !== 'none'
          ? `先貼底層大蕾絲裙邊，壓上中層打褶緞帶，最後用${innerName}壓平內圈接縫。`
          : '沿外緣貼好底層大蕾絲裙邊，再疊貼寬版打褶緞帶，四角微壓摺痕收齊邊緣。';
    } else if (cfg.ribbonLayers === 2) {
      step2 =
        cfg.innerTrim !== 'none'
          ? `沿 ${carrier.code} 邊緣由外向內疊貼雙層打褶緞帶裙，內圈再以${innerName}滾邊修飾收口。`
          : `沿 ${carrier.code} 邊緣由外向內疊貼雙層打褶緞帶裙，轉角確實對齊並用雙面膠固定。`;
    } else {
      step2 =
        cfg.innerTrim !== 'none'
          ? `沿 ${carrier.code} 外緣貼上打褶緞帶裙邊（可用雙面膠預固定），再貼${innerName}修飾內圈接縫。`
          : `沿 ${carrier.code} 邊緣貼上打褶緞帶裙邊（先用雙面膠定型再補強黏牢），保持內側褶邊平順。`;
    }
  } else if (design.templateId === 'korean_guka') {
    step2 = '沿卡套四邊貼上細鑽飾條與亮片邊框，轉角剪齊對接並避開上方卡片插口。';
  } else {
    step2 = '用荷葉花嘴沿邊框均勻擠上奶油膠波浪邊，避開上方開口與中央臉部安全區。';
  }

  const step3 =
    count > 0
      ? `對照底紙編號 ①～${count}，先假擺蝴蝶結等大件確認不遮臉，再依序黏貼珍珠、水鑽與鍊條。`
      : '確認邊框服貼無翹起後，可依個人喜好補貼少量水鑽或貼紙點綴四角。';
  const step4 = hasOverlay
    ? '靜置等待膠水完全乾透，抽出描圖底紙，疊入透明片與偶像小卡就完成了！'
    : '靜置等待膠水完全乾透（B7000 約 2～4 小時），抽出描圖底紙換上偶像小卡就完成了！';

  return [step1, step2, step3, step4];
}

/**
 * 依目前設計風格與緞帶層數，動態產生抗死鏈之在地化 YouTube 免費教學影片搜尋連結。
 */
export function buildTutorialSearchUrl(
  design: CardDesignState,
  locale: Locale = DEFAULT_LOCALE
): { url: string; query: string } {
  const cfg = normalizeRibbonBorderConfig(design.ribbonBorderConfig);
  const isFabric = cfg.ribbonLayers === 'fabric';
  const hasRichRibbon = cfg.outerLace || cfg.ribbonLayers === 2;

  let query: string;
  if (design.templateId === 'ribbon_ita') {
    switch (locale) {
      case 'ja':
        query = isFabric
          ? '硬質ケースデコ ツイード 布 カバー 作り方'
          : hasRichRibbon
            ? '硬質ケースデコ リボン レース フリル 作り方'
            : '硬質ケースデコ リボン フリル 作り方';
        break;
      case 'ko':
        query = isFabric
          ? 'B8 패브릭 트위드 탑꾸 만들기'
          : hasRichRibbon
            ? 'B8 리본 레이스 탑꾸 만들기 주름'
            : 'B8 리본 탑꾸 만들기 주름';
        break;
      case 'en':
        query = isFabric
          ? 'B8 fabric tweed toploader deco diy tutorial'
          : hasRichRibbon
            ? 'B8 ribbon lace toploader deco tutorial'
            : 'B8 ribbon toploader deco tutorial';
        break;
      default:
        query = isFabric
          ? 'B8 布套 硬卡套 手作 教學'
          : hasRichRibbon
            ? 'B8 緞帶 蕾絲 硬卡套 教學 折褶'
            : 'B8 緞帶 硬卡套 教學 折褶';
        break;
    }
  } else if (design.templateId === 'korean_guka') {
    switch (locale) {
      case 'ja':
        query = '韓国風 硬質ケースデコ シール ラインストーン 作り方';
        break;
      case 'ko':
        query = '키치 스티커 큐빅 탑꾸 만들기';
        break;
      case 'en':
        query = 'kpop sticker rhinestone toploader deco tutorial';
        break;
      default:
        query = '韓系 咕卡 硬卡套 貼紙 水鑽 教學';
        break;
    }
  } else {
    switch (locale) {
      case 'ja':
        query = 'B8 ホイップデコ 硬質ケース 作り方';
        break;
      case 'ko':
        query = '데코덴 크림 탑꾸 만들기';
        break;
      case 'en':
        query = 'B8 decoden cream toploader deco tutorial';
        break;
      default:
        query = 'B8 奶油膠 硬卡套 擠花 教學';
        break;
    }
  }

  return {
    query,
    url: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
  };
}
