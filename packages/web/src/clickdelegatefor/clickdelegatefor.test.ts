/// <reference types="@testing-library/jest-dom" />

import { describe, expect, it, vi } from 'vitest';

describe('data-clickdelegatefor', () => {
  it('should delegate click to target element', () => {
    document.body.innerHTML = `
      <div data-clickdelegatefor="target">
        <input id="target" type="checkbox" >Link</input>
        <span>Click area</span>
      </div>
    `;

    const target = document.querySelector('input') as HTMLInputElement;
    const area = document.querySelector('span') as HTMLElement;
    const targetSpy = vi.spyOn(target, 'click');

    expect(target.checked).toBe(false);

    area.click();

    expect(targetSpy).toHaveBeenCalledTimes(1);
    expect(target.checked).toBe(true);

    targetSpy.mockRestore();
  });

  it('should only activate an input once when clicking its label - for', () => {
    document.body.innerHTML = `
      <ds-field data-clickdelegatefor="target">
        <input id="target" type="checkbox">
        <label for="target">Label text</label>
      </ds-field>
    `;

    const target = document.getElementById('target');
    const label = document.querySelector('label');
    const targetSpy = vi.fn();
    target?.addEventListener('click', targetSpy);
    label?.click();

    expect(targetSpy).toHaveBeenCalledTimes(1);
    expect((target as HTMLInputElement).checked).toBe(true);
    target?.removeEventListener('click', targetSpy);
  });

  it('should only activate an input once when clicking its label - wrapped', () => {
    document.body.innerHTML = `
      <ds-field data-clickdelegatefor="target">
        <label>
          <input id="target" type="checkbox">
          Label text
        </label>
      </ds-field>
    `;

    const target = document.getElementById('target');
    const label = document.querySelector('label');
    const targetSpy = vi.fn();
    target?.addEventListener('click', targetSpy);
    label?.click();

    expect(targetSpy).toHaveBeenCalledTimes(1);
    expect((target as HTMLInputElement).checked).toBe(true);
    target?.removeEventListener('click', targetSpy);
  });

  // Requires native browser <label> click handling to correctly dispatch click events
  it('should not activate an input when clicking a button inside its label', {
    tags: ['browser'],
  }, () => {
    document.body.innerHTML = `
      <ds-field data-clickdelegatefor="target">
        <label>
          <input id="target" type="checkbox">
          Label text
          <button type="button">Help text</button>
        </label>
      </ds-field>
    `;

    const target = document.getElementById('target');
    const button = document.querySelector('button');
    const targetSpy = vi.fn();
    const buttonSpy = vi.fn();
    target?.addEventListener('click', targetSpy);
    button?.addEventListener('click', buttonSpy);
    button?.click();

    expect(targetSpy).not.toHaveBeenCalled();
    expect(buttonSpy).toHaveBeenCalled();
    expect((target as HTMLInputElement).checked).toBe(false);

    target?.removeEventListener('click', targetSpy);
    button?.removeEventListener('click', buttonSpy);
  });

  it('should ignore interactive elements inside the delegate', () => {
    document.body.innerHTML = `
        <div data-clickdelegatefor="target">
          <input id="target" type="checkbox" >Link</input>
          <button>Should not delegate</button>
        </div>
      `;

    const target = document.getElementById('target') as HTMLInputElement;
    const skip = document.querySelector('button') as HTMLButtonElement;

    const targetSpy = vi.spyOn(target, 'click');

    skip.click();

    expect(targetSpy).not.toHaveBeenCalled();
    expect(target.checked).toBe(false);

    targetSpy.mockRestore();
  });

  it('should delegate click when interactive ancestor (skipped elements) is outside the scope', () => {
    document.body.innerHTML = `
      <button>
        <div data-clickdelegatefor="target">
          <input id="target" type="checkbox">
          <span>Click area</span>
        </div>
      </button>
    `;

    const target = document.getElementById('target') as HTMLInputElement;
    const area = document.querySelector('span') as HTMLElement;
    const targetSpy = vi.spyOn(target, 'click');

    area.click();

    expect(targetSpy).toHaveBeenCalledTimes(1);

    targetSpy.mockRestore();
  });

  it('should not delegate click to a disabled target', () => {
    document.body.innerHTML = `
      <div data-clickdelegatefor="target">
        <input id="target" type="checkbox" disabled>
        <span>Click area</span>
      </div>
    `;

    const target = document.getElementById('target') as HTMLInputElement;
    const area = document.querySelector('span') as HTMLElement;
    const targetSpy = vi.spyOn(target, 'click');

    area.click();

    expect(targetSpy).not.toHaveBeenCalled();

    targetSpy.mockRestore();
  });

  describe('hover', () => {
    const ATTR = 'data-clickdelegatehover';
    const hover = (el: Element) =>
      el.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));

    it('should set data-clickdelegatehover on target when hovering the delegate area, and remove it when leaving', () => {
      document.body.innerHTML = `
        <div data-clickdelegatefor="target">
          <input id="target" type="checkbox">
          <span>Click area</span>
        </div>
        <p>Outside</p>
      `;

      const target = document.getElementById('target') as HTMLInputElement;
      const area = document.querySelector('span') as HTMLElement;
      const outside = document.querySelector('p') as HTMLElement;

      hover(area);
      expect(target).toHaveAttribute(ATTR, '');
      expect(target).toHaveClass(':click-delegate-hover'); // Deprecated, kept for backwards compatibility

      hover(outside);
      expect(target).not.toHaveAttribute(ATTR);
      expect(target).not.toHaveClass(':click-delegate-hover');
    });

    it('should move data-clickdelegatehover between targets', () => {
      document.body.innerHTML = `
        <div data-clickdelegatefor="a"><input id="a" type="checkbox"><span>A</span></div>
        <div data-clickdelegatefor="b"><input id="b" type="checkbox"><span>B</span></div>
      `;

      const [a, b] = document.querySelectorAll('input');
      const [areaA, areaB] = document.querySelectorAll('span');

      hover(areaA);
      expect(a).toHaveAttribute(ATTR);
      expect(b).not.toHaveAttribute(ATTR);

      hover(areaB);
      expect(a).not.toHaveAttribute(ATTR);
      expect(b).toHaveAttribute(ATTR);
    });

    it('should set data-clickdelegatehover on target when hovering its label', () => {
      document.body.innerHTML = `
        <ds-field data-clickdelegatefor="target">
          <input id="target" type="checkbox">
          <label for="target">Label text</label>
        </ds-field>
      `;

      const target = document.getElementById('target') as HTMLInputElement;
      hover(document.querySelector('label') as HTMLLabelElement);
      expect(target).toHaveAttribute(ATTR);
    });

    it('should not set data-clickdelegatehover when hovering interactive elements inside the delegate', () => {
      document.body.innerHTML = `
        <div data-clickdelegatefor="target">
          <input id="target" type="checkbox">
          <button>Should not delegate</button>
        </div>
      `;

      const target = document.getElementById('target') as HTMLInputElement;
      hover(document.querySelector('button') as HTMLButtonElement);
      expect(target).not.toHaveAttribute(ATTR);
    });

    it('should not set data-clickdelegatehover on a disabled target', () => {
      document.body.innerHTML = `
        <div data-clickdelegatefor="target">
          <input id="target" type="checkbox" disabled>
          <span>Click area</span>
        </div>
      `;

      const target = document.getElementById('target') as HTMLInputElement;
      hover(document.querySelector('span') as HTMLElement);
      expect(target).not.toHaveAttribute(ATTR);
    });
  });

  it.each([
    ['ctrl+click', 'click', { button: 0, ctrlKey: true }],
    ['meta+click', 'click', { button: 0, metaKey: true }],
    ['middle click', 'auxclick', { button: 1 }],
  ] as const)(
    'should open delegated anchors in new tab on %s',
    (_, type, init) => {
      document.body.innerHTML = `
      <div data-clickdelegatefor="target">
        <a id="target" href="https://example.com/" rel="noopener">Target</a>
        <span>Click area</span>
      </div>
    `;

      const target = document.getElementById('target') as HTMLAnchorElement;
      const area = document.querySelector('span') as HTMLElement;
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
      const targetSpy = vi.spyOn(target, 'click');

      area.dispatchEvent(new MouseEvent(type, { bubbles: true, ...init }));

      expect(openSpy).toHaveBeenCalledExactlyOnceWith(
        target.href,
        undefined,
        target.rel,
      );
      expect(targetSpy).not.toHaveBeenCalled();

      openSpy.mockRestore();
      targetSpy.mockRestore();
    },
  );
});
