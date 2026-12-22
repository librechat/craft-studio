import type { MaterialCategory, SocialPlatform } from './affiliate';
import type { TemplateStyleId } from './canvas';
import type { PaletteStyleId } from './color';

export type AnalyticsEvent =
  | {
      name: 'upload_image';
      params: { source: 'file' | 'demo'; extractedCount: number };
    }
  | {
      name: 'select_style';
      params: {
        paletteStyle?: PaletteStyleId;
        templateStyle: TemplateStyleId;
        primaryHex: string;
      };
    }
  | {
      name: 'export_png';
      params: {
        paletteStyle?: PaletteStyleId;
        templateStyle: TemplateStyleId;
        method: 'download' | 'web_share' | 'modal_preview';
      };
    }
  | {
      name: 'share_social';
      params: {
        platform: SocialPlatform;
        templateStyle: TemplateStyleId;
      };
    }
  | {
      name: 'click_affiliate_link';
      params: {
        shopId: string;
        category: MaterialCategory;
        templateStyle: TemplateStyleId;
      };
    };
