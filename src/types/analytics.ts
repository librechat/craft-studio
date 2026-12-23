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
      name: 'export_stencil';
      params: {
        templateStyle: TemplateStyleId;
        colorMode: 'grayscale' | 'color_faint';
        method: 'modal_preview' | 'pdf' | 'png' | 'ibon_pdf' | 'print';
      };
    }
  | {
      name: 'share_social';
      params: {
        platform: SocialPlatform;
        templateStyle: TemplateStyleId;
        includeRecipeUrl?: boolean;
      };
    }
  | {
      name: 'share_recipe_link';
      params: {
        templateStyle: TemplateStyleId;
        decorCount: number;
        source: 'footer' | 'share_modal';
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
