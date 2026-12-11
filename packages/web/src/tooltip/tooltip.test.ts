/// <reference types="@testing-library/jest-dom" />

import { afterEach, describe, expect, it, vi } from 'vitest';
import { setTooltipElement } from './tooltip';

const DELAY_HOVER = 300;
const tick = async (_?: unknown) =>
  await new Promise((resolve) => setTimeout(resolve)); // Let MutationObserver run Loop

afterEach(() => {
  setTooltipElement(null); // Reset tooltip between tests
  document.querySelector('ds-tooltip')?.remove(); // Remove tooltip element between tests
});

describe('tooltip behavior', () => {
  it('sets aria-label when element has no text', async () => {
    document.body.innerHTML = `<button data-tooltip="Help"></button>`;

    const el = document.querySelector('button') as HTMLElement;
    await tick(); // Let MutationObserver run

    expect(el).toHaveAttribute('aria-label', 'Help');
    expect(el).not.toHaveAttribute('aria-description');
  });

  it('sets aria-description when element has text', async () => {
    document.body.innerHTML = `<button data-tooltip="Help">Label</button>`;

    const el = document.querySelector('button') as HTMLElement;
    await tick(); // Let MutationObserver run

    expect(el).toHaveAttribute('aria-description', 'Help');
    expect(el).not.toHaveAttribute('aria-label');
  });

  it('shows tooltip on focus and syncs text', async () => {
    const tip = document.createElement('div');
    tip.showPopover = vi.fn();
    tip.hidePopover = vi.fn();
    setTooltipElement(tip);

    document.body.innerHTML = `<button data-tooltip="More info">Button</button>`;

    const button = document.querySelector('button') as HTMLButtonElement;
    await tick(); // Let mutation observer run

    let eventSource: Element | undefined;
    tip.addEventListener('ds-toggle-source', (event) => {
      eventSource = (event as CustomEvent<Element>).detail;
    });

    button.dispatchEvent(new FocusEvent('focus'));

    expect(tip.showPopover).toHaveBeenCalledTimes(1);
    expect(tip.textContent).toBe('More info');
    expect(tip.getAttribute('popover')).toBe('manual');
    expect(button).toHaveAttribute('aria-description', 'More info');
    expect(eventSource).toBe(button);
    setTooltipElement(null); // Reset
    tip.remove(); // Remove element
  });

  it('delays tooltip on first mousemove', async () => {
    vi.useFakeTimers();
    const tip = document.createElement('div');
    tip.showPopover = vi.fn();
    tip.hidePopover = vi.fn();
    setTooltipElement(tip);

    document.body.innerHTML = `<button data-tooltip="Hover">Hover</button>`;

    const button = document.querySelector('button') as HTMLButtonElement;
    button.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    expect(tip.showPopover).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(DELAY_HOVER - 100);
    expect(tip.showPopover).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(100);
    expect(tip.showPopover).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('hides tooltip on Escape', async () => {
    const tip = document.createElement('div');
    tip.showPopover = vi.fn();
    tip.hidePopover = vi.fn();
    setTooltipElement(tip);

    document.body.innerHTML = `<button data-tooltip="Close">Close</button>`;

    const button = document.querySelector('button') as HTMLButtonElement;
    button.focus();
    expect(tip.showPopover).toHaveBeenCalledTimes(1);

    const esc = { key: 'Escape', bubbles: true };
    document.dispatchEvent(new KeyboardEvent('keydown', esc));
    expect(tip.hidePopover).toHaveBeenCalledTimes(1);
  });

  it('hides tooltip on blur when focus leaves to a non-tooltip element', async () => {
    const tip = document.createElement('div');
    tip.showPopover = vi.fn();
    tip.hidePopover = vi.fn();
    setTooltipElement(tip);

    document.body.innerHTML = `<button data-tooltip="Info">Info</button>`;

    const button = document.querySelector('button') as HTMLButtonElement;
    button.dispatchEvent(new FocusEvent('focus'));
    expect(tip.showPopover).toHaveBeenCalledTimes(1);

    document.body.dispatchEvent(new FocusEvent('focus'));
    expect(tip.hidePopover).toHaveBeenCalledTimes(1);
    expect(tip.showPopover).toHaveBeenCalledTimes(1); // Must not reshow on blur
  });

  it('does not reshow tooltip on blur (regression #4801)', async () => {
    const tip = document.createElement('div');
    tip.showPopover = vi.fn();
    tip.hidePopover = vi.fn();
    setTooltipElement(tip);

    document.body.innerHTML = `<button data-tooltip="Info">Info</button>`;

    const button = document.querySelector('button') as HTMLButtonElement;
    button.dispatchEvent(new FocusEvent('focus'));
    expect(tip.showPopover).toHaveBeenCalledTimes(1);

    // Reset internal source by hiding (mimics moving mouse away/closing)
    setTooltipElement(tip);

    // Blurring the still-focused button (e.g. clicking elsewhere) must not reshow
    button.dispatchEvent(new FocusEvent('blur'));
    expect(tip.showPopover).toHaveBeenCalledTimes(1);
  });

  it('does not reshow the previous tooltip when blurring to another tooltip trigger', async () => {
    const tip = document.createElement('div');
    tip.showPopover = vi.fn();
    tip.hidePopover = vi.fn();
    setTooltipElement(tip);

    document.body.innerHTML = `<button id="a" data-tooltip="A">A</button><button id="b" data-tooltip="B">B</button>`;

    const a = document.querySelector('#a') as HTMLButtonElement;
    const b = document.querySelector('#b') as HTMLButtonElement;
    a.dispatchEvent(new FocusEvent('focus'));
    expect(tip.showPopover).toHaveBeenCalledTimes(1);

    // Focus moves to another tooltip trigger: blur must not hide nor reshow
    a.dispatchEvent(new FocusEvent('blur', { relatedTarget: b }));
    expect(tip.hidePopover).not.toHaveBeenCalled();
    expect(tip.showPopover).toHaveBeenCalledTimes(1);
  });

  it('reads tooltip text from another element when data-tooltip starts with #', async () => {
    document.body.innerHTML = `<button data-tooltip="#tip-source"></button><span id="tip-source">Text from element</span>`;

    const el = document.querySelector('button') as HTMLElement;
    await tick(); // Let MutationObserver run

    expect(el).toHaveAttribute('aria-label', 'Text from element');
    expect(el).not.toHaveAttribute('aria-description');
  });

  it('updates tooltip text and announces when data-tooltip changes programmatically', async () => {
    const tip = document.createElement('div');
    setTooltipElement(tip);

    document.body.innerHTML = `<button data-tooltip="Original">Label</button>`;

    const button = document.querySelector<HTMLButtonElement>('button');
    await tick(); // Let MutationObserver run
    expect(button).toHaveAttribute('aria-description', 'Original');
    expect(tip.textContent).not.toBe('Original');

    button?.focus();
    try {
      expect(tip).toBeVisible();
    } catch {
      expect(tip).toHaveClass(':popover-open'); // JSDOM does not correctly parse popover-polyfill CSS
      // TODO: Should we document this for users who use JSDOM for testing?
    }
    expect(tip.textContent).toBe('Original');

    // Change tooltip text programmatically
    expect(button).toHaveFocus();
    button?.setAttribute('data-tooltip', 'Updated');
    await tick(); // Let MutationObserver run
    expect(tip.textContent).toBe('Updated');
    expect(button).toHaveAttribute('aria-description', 'Updated');

    // Should exist a live region with the updated text to announce the change
    const liveRegion = document.querySelector('[aria-live="assertive"]');
    expect(liveRegion).toBeInTheDocument();
    expect(liveRegion?.textContent).toContain('Updated');
  });

  it('repositions tooltip when text changes while open', {
    tags: ['browser'], // Only run in browsers as this relies on layout and ResizeObserver
  }, async () => {
    const tip = document.createElement('div');
    tip.style.cssText =
      '--_ds-floating: top; position: absolute; inset: 0 auto auto 0; margin: 0; white-space: nowrap'; // Mimic .ds-tooltip, as CSS is not loaded in tests
    setTooltipElement(tip);

    document.body.innerHTML = `<button data-tooltip="Copy" style="position: fixed; top: 200px; left: 150px">Button</button>`;

    const button = document.querySelector('button') as HTMLButtonElement;
    const offCenter = () => {
      const tipRect = tip.getBoundingClientRect();
      const buttonRect = button.getBoundingClientRect();
      return Math.abs(
        tipRect.x + tipRect.width / 2 - (buttonRect.x + buttonRect.width / 2),
      );
    };
    await tick(); // Let MutationObserver run

    button.dispatchEvent(new FocusEvent('focus'));
    await vi.waitFor(() => expect(tip).toHaveAttribute('data-floating'));
    await tick(); // Let native "toggle" event run, as it is queued after "ds-toggle-source"
    await tick();
    expect(offCenter()).toBeLessThan(1);

    const translate = tip.style.translate;
    button.setAttribute('data-tooltip', 'Copied, with a much longer text');
    await vi.waitFor(() => expect(tip.style.translate).not.toBe(translate));
    expect(tip.textContent).toBe('Copied, with a much longer text');
    expect(offCenter()).toBeLessThan(1);
    tip.remove(); // Remove element
  });

  it.each([
    ['color only', '<div data-color="brand1">#</div>', 'brand1'],
    [
      'color and scheme on same element',
      '<div data-color="brand1" data-color-scheme="dark">#</div>',
      'brand1',
    ],
    [
      'color closer than scheme',
      '<div data-color-scheme="dark"><div data-color="brand1">#</div></div>',
      'brand1',
    ],
    [
      'scheme closer than color',
      '<div data-color="brand1"><div data-color-scheme="dark">#</div></div>',
      null,
    ],
    ['neither', '#', null],
  ])('forwards data-color to tooltip: %s', async (_, html, expected) => {
    const tip = document.createElement('div');
    tip.showPopover = vi.fn();
    tip.hidePopover = vi.fn();
    setTooltipElement(tip);

    document.body.innerHTML = html.replace(
      '#',
      '<button data-tooltip="Tip">Button</button>',
    );
    await tick(); // Let MutationObserver run

    document.querySelector('button')?.dispatchEvent(new FocusEvent('focus'));
    expect(tip.getAttribute('data-color')).toBe(expected);
    tip.remove(); // Remove element
  });
});
