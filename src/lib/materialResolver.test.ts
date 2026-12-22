import { describe, expect, it } from 'vitest';
import { addAccessoryInstance, createTemplateDesign } from '@/data/templates';
import { collectExtraBoardHexes, resolveMaterialSummary } from './materialResolver';

describe('materialResolver', () => {
  it('always includes B8 toploader, border materials, and grouped decor counts', () => {
    const design = createTemplateDesign('ribbon_ita', ['#E87996', '#5B3A82', '#F3C969']);
    const list = resolveMaterialSummary(design);

    expect(list[0].category).toBe('b8_toploader');
    expect(list.some((item) => item.id === 'mat-border-ribbon-outer')).toBe(true);
    expect(list.some((item) => item.id === 'mat-border-ribbon-inner')).toBe(true);

    const bowItem = list.find((item) => item.id === 'mat-decor-bow');
    expect(bowItem?.quantityHint).toBe('共 2 件');

    const pearlItem = list.find((item) => item.id === 'mat-decor-pearl_corner');
    expect(pearlItem?.quantityHint).toBe('共 4 件');
  });

  it('adapts cream glue material entry between single-color and dual-color piping', () => {
    const dual = createTemplateDesign('cream_glue', ['#E87996', '#5B3A82', '#F3C969']);
    const dualList = resolveMaterialSummary(dual);
    expect(dualList.some((i) => i.id === 'mat-border-cream-dual-a')).toBe(true);
    expect(dualList.some((i) => i.id === 'mat-border-cream-dual-b')).toBe(true);

    const single = {
      ...dual,
      borderSegments: dual.borderSegments.map((s) => ({ ...s, color: '#E87996' })),
    };
    const singleList = resolveMaterialSummary(single);
    expect(singleList.some((i) => i.id === 'mat-border-cream-single')).toBe(true);
    expect(singleList.some((i) => i.id === 'mat-border-cream-dual-a')).toBe(false);
  });

  it('includes cross-style mixed accessories and detects extra custom board hexes', () => {
    const base = createTemplateDesign('korean_guka', ['#2D8CE0', '#FAF0E2', '#DFBE74']);
    const { design } = addAccessoryInstance(base, 'cream_heart', '#12AB34');
    const list = resolveMaterialSummary(design);

    expect(list.some((i) => i.id === 'mat-decor-cream_heart')).toBe(true);

    const extras = collectExtraBoardHexes(design, ['#2D8CE0', '#FAF0E2', '#DFBE74']);
    expect(extras).toContain('#12AB34');
  });
});
