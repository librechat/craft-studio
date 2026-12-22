export type MaterialCategory =
  | 'b8_toploader'
  | 'ribbon_lace'
  | 'pearl_chain'
  | 'cream_glue'
  | 'resin_charms'
  | 'rhinestone_strip'
  | 'deco_stickers';

export interface AffiliateShop {
  id: string;
  shopName: string;
  platform: 'shopee';
  category: MaterialCategory;
  affiliateUrl: string;
  commissionTier: 'high' | 'standard';
  badge?: string;
  fallbackKeywords: string;
}

export interface AffiliateCatalog {
  version: string;
  updatedAt: string;
  disclaimer: string;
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

export type SocialPlatform = 'x' | 'threads' | 'instagram' | 'line';
