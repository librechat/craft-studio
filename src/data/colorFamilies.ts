import type { MaterialColorFamily } from '@/types/color';

export interface MaterialColorAnchor {
  id: string;
  family: MaterialColorFamily;
  name: string;
  hex: string;
}

/**
 * 台灣推活／手作材料常見販售色系基準點（28 色精選錨點，歸納為 12 大採購色系）
 * 供 `culori` 的 CIEDE2000 感知色差演算法比對最相近之材料建議色名。
 */
export const MATERIAL_COLOR_ANCHORS: MaterialColorAnchor[] = [
  // red
  { id: 'red-idol', family: 'red', name: '應援正紅', hex: '#D62839' },
  { id: 'red-wine', family: 'red', name: '酒紅絲絨', hex: '#7A1F2E' },
  { id: 'red-rose', family: 'red', name: '乾燥玫瑰紅', hex: '#B55365' },

  // pink
  { id: 'pink-sakura', family: 'pink', name: '櫻花粉', hex: '#F4A5BA' },
  { id: 'pink-mist', family: 'pink', name: '霧面粉煙', hex: '#DDB7C2' },
  { id: 'pink-magenta', family: 'pink', name: '甜心桃紅', hex: '#E34B88' },
  { id: 'pink-dusty', family: 'pink', name: '莫蘭迪灰粉', hex: '#B98796' },

  // orange_coral
  { id: 'coral-peach', family: 'orange_coral', name: '蜜桃珊瑚粉', hex: '#F28E76' },
  { id: 'orange-apricot', family: 'orange_coral', name: '杏桃奶橘', hex: '#E6B298' },
  { id: 'orange-vivid', family: 'orange_coral', name: '活力橘', hex: '#E66E2B' },

  // yellow_gold
  { id: 'yellow-butter', family: 'yellow_gold', name: '奶油鵝黃', hex: '#F3DF98' },
  { id: 'gold-champagne', family: 'yellow_gold', name: '香檳金', hex: '#DFBE74' },
  { id: 'yellow-sun', family: 'yellow_gold', name: '應援亮黃', hex: '#EAB308' },

  // green_mint
  { id: 'green-mint', family: 'green_mint', name: '薄荷蘇打綠', hex: '#8AD2B8' },
  { id: 'green-sage', family: 'green_mint', name: '莫蘭迪鼠尾草綠', hex: '#9EB29F' },
  { id: 'green-emerald', family: 'green_mint', name: '翡翠森林綠', hex: '#2F855A' },

  // blue_sky
  { id: 'blue-baby', family: 'blue_sky', name: '寶寶天藍', hex: '#90C4EA' },
  { id: 'blue-haze', family: 'blue_sky', name: '霧霾灰藍', hex: '#96ACC0' },
  { id: 'blue-idol', family: 'blue_sky', name: '晴空應援藍', hex: '#2F88DD' },

  // navy_royal
  { id: 'navy-royal', family: 'navy_royal', name: '寶石皇室藍', hex: '#284EA8' },
  { id: 'navy-deep', family: 'navy_royal', name: '深海軍藍', hex: '#1E2C4D' },

  // purple_lavender
  { id: 'purple-lavender', family: 'purple_lavender', name: '薰衣草粉紫', hex: '#C4AADF' },
  { id: 'purple-taro', family: 'purple_lavender', name: '霧面芋泥紫', hex: '#A08CAE' },
  { id: 'purple-stage', family: 'purple_lavender', name: '星夜亮紫', hex: '#7F4EC2' },

  // brown_milk_tea
  { id: 'brown-oat', family: 'brown_milk_tea', name: '燕麥奶茶', hex: '#CBB8A6' },
  { id: 'brown-cocoa', family: 'brown_milk_tea', name: '深可可摩卡', hex: '#6E4F40' },

  // white_cream
  { id: 'white-pure', family: 'white_cream', name: '純白蕾絲', hex: '#FFFFFF' },
  { id: 'white-cream', family: 'white_cream', name: '奶油米白', hex: '#FAF0E2' },

  // silver_gray
  { id: 'gray-silver', family: 'silver_gray', name: '質感亮銀', hex: '#D0D3DA' },
  { id: 'gray-smoke', family: 'silver_gray', name: '霧面煙灰', hex: '#7C808B' },

  // black_charcoal
  { id: 'black-charcoal', family: 'black_charcoal', name: '暗夜炭黑', hex: '#211F26' },
];
