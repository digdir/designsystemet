import { describe, expect, it } from 'vitest';
import { describeValue } from './describe-value';

describe('describeValue', () => {
  it('writes a color as hex, with opacity when it has some, and a CSS color for a swatch', () => {
    expect(describeValue({ r: 0, g: 98 / 255, b: 186 / 255, a: 1 })).toEqual({
      text: '#0062BA',
      color: 'rgb(0 98 186 / 1)',
    });
    expect(describeValue({ r: 0, g: 0, b: 0, a: 0.16 })).toEqual({
      text: '#000000 16%',
      color: 'rgb(0 0 0 / 0.16)',
    });
  });

  it('names the variable an alias points to', () => {
    const names = new Map([['VariableID:1', 'color/accent/base-default']]);
    expect(
      describeValue({ type: 'VARIABLE_ALIAS', id: 'VariableID:1' }, (id) =>
        names.get(id),
      ),
    ).toEqual({ text: 'color/accent/base-default', alias: true });
    expect(
      describeValue({ type: 'VARIABLE_ALIAS', id: 'VariableID:2' }),
    ).toEqual({ text: 'unknown variable', alias: true });
  });

  it('hides the noise of 32-bit floats', () => {
    expect(describeValue(0.10000000149011612)).toEqual({ text: '0.1' });
  });

  it('writes fonts, line heights and lists as short text', () => {
    expect(describeValue({ family: 'Inter', style: 'Medium' })).toEqual({
      text: 'Inter Medium',
    });
    expect(describeValue({ unit: 'PERCENT', value: 150 })).toEqual({
      text: '150%',
    });
    expect(describeValue({ unit: 'AUTO' })).toEqual({ text: 'auto' });
    expect(describeValue(['ALL_FILLS', 'STROKE_COLOR'])).toEqual({
      text: 'ALL_FILLS, STROKE_COLOR',
    });
    expect(describeValue([])).toEqual({ text: 'none' });
    expect(describeValue(null)).toBeUndefined();
  });

  it('writes a shadow as x, y, blur and spread, then its color', () => {
    expect(
      describeValue([
        {
          type: 'DROP_SHADOW',
          offset: { x: 0, y: 1 },
          radius: 2,
          spread: 0,
          color: { r: 0, g: 0, b: 0, a: 0.16 },
        },
      ]),
    ).toEqual({ text: '0 1 2 0 #000000 16%', color: 'rgb(0 0 0 / 0.16)' });
  });
});
