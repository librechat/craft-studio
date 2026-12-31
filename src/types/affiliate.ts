import type { Locale } from '@/i18n/types';

export type MaterialCategory =
  | 'b8_toploader'
  | 'ribbon_lace'
  | 'pearl_chain'
  | 'cream_glue'
  | 'resin_charms'
  | 'rhinestone_strip'
  | 'deco_stickers'
  | 'craft_tools';

export type AffiliatePlatform =
  | 'shopee'
  | 'amazon_jp'
  | 'rakuten'
  | 'coupang'
  | 'amazon';

export interface AffiliateShop {
  id: string;
  locale: Locale;
  shopName: string;
  platform: AffiliatePlatform;
  category: MaterialCategory;
  /** 選用子分類鍵，用於區分 4 種必備工具或細分材料 */
  itemKey?: string;
  /** 抗死鏈分潤／合作搜尋網址，日後取得正式分潤短網址時直接於 JSON 替換即可 */
  affiliateUrl: string;
  commissionTier: 'high' | 'standard';
  badge?: string;
  fallbackKeywords: string;
}

export interface AffiliateCatalog {
  version: string;
  updatedAt: string;
  shops: AffiliateShop[];
}

export interface ResolvedMaterialItem {
  id: string;
  category: MaterialCategory;
  itemName: string;
  quantityHint: string;
  suggestedHex?: string;
  suggestedColorName?: string;
  shop?: AffiliateShop;
}

export interface EssentialCraftTool {
  id: string;
  itemKey: 'tool_glue' | 'tool_tweezers' | 'tool_tape' | 'tool_scissors';
  name: string;
  hint: string;
  category: 'craft_tools';
  shop: AffiliateShop;
}

export type SocialPlatform = 'x' | 'threads' | 'instagram' | 'line';
