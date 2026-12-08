/// <reference types="@testing-library/jest-dom" />

import { afterEach, describe, expect, it, vi } from 'vitest';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

// Mocks the dialog's box so pointer coordinates can be reliably placed inside/outside it
const setRect = (dialog: HTMLDialogElement, x: number, y: number) =>
  vi
    .spyOn(dialog, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(x, y, 100, 100));

// Simulates a click that, in a real modal, would target the <dialog> element
// itself (top-layer element captures pointer events), with clientX/Y determining
// whether the click landed on the visible content box or the surrounding backdrop.
const pointer = (type: string, el: Element, x: number, y: number) =>
  el.dispatchEvent(
    new PointerEvent(type, { bubbles: true, clientX: x, clientY: y }),
  );

const render = () => {
  document.body.innerHTML = `
<button command="show-modal" commandfor="my-dialog">
    Open dialog
</button>
<dialog id="my-dialog" class="ds-dialog">
    <h2 class="ds-heading">Dialog title</h2>
    <p>Dialog content</p>
    <button command="close" commandfor="my-dialog">Close</button>
</dialog>`;
};

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('Dialog behavior', () => {
  it('should set aria-haspopup on focused show-modal buttons', async () => {
    render();

    const button = document.querySelector('button') as HTMLButtonElement;
    button.focus();
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('should call show for --show-non-modal command', async () => {
    render();

    const dialog = document.querySelector('dialog');

    const showSpy = vi.fn();
    // jsdom does not implement <dialog>.show, so define it for the test
    Object.defineProperty(dialog, 'show', {
      value: showSpy,
      configurable: true,
    });

    const event = new Event('command', { bubbles: true });
    (event as Event & { command?: string }).command = '--show-non-modal';

    dialog?.dispatchEvent(event);

    expect(showSpy).toHaveBeenCalledTimes(1);
  });
});

describe('Dialog closedby="any" Safari polyfill', () => {
  const renderClosedby = (closedby = 'any') => {
    document.body.innerHTML = `
<dialog id="my-dialog" class="ds-dialog" open closedby="${closedby}" aria-label="name">
    <p>Dialog content</p>
</dialog>`;
    return document.getElementById('my-dialog') as HTMLDialogElement;
  };

  it('closes the dialog when pointerdown and pointerup both land outside its bounding rect', async () => {
    const dialog = renderClosedby();
    setRect(dialog, 100, 100); // Rect: 100-200 x 100-200
    const closeSpy = vi.spyOn(dialog, 'close');

    pointer('pointerdown', dialog, 500, 500); // Outside
    pointer('pointerup', dialog, 500, 500); // Outside
    await tick();

    expect(closeSpy).toHaveBeenCalledTimes(1);
  });

  it('does not close the dialog when pointerdown and pointerup both land inside its bounding rect', async () => {
    const dialog = renderClosedby();
    setRect(dialog, 100, 100);
    const closeSpy = vi.spyOn(dialog, 'close');

    pointer('pointerdown', dialog, 150, 150); // Inside
    pointer('pointerup', dialog, 150, 150); // Inside
    await tick();

    expect(closeSpy).not.toHaveBeenCalled();
  });

  it('does not close when pointerdown starts inside but pointerup ends outside (text selection)', async () => {
    const dialog = renderClosedby();
    setRect(dialog, 100, 100);
    const closeSpy = vi.spyOn(dialog, 'close');

    pointer('pointerdown', dialog, 150, 150); // Inside - starts a selection
    pointer('pointerup', dialog, 500, 500); // Outside - drag ends on backdrop
    await tick();

    expect(closeSpy).not.toHaveBeenCalled();
  });

  it('does not close when closedby is not "any"', async () => {
    const dialog = renderClosedby('closerequest');
    setRect(dialog, 100, 100);
    const closeSpy = vi.spyOn(dialog, 'close');

    pointer('pointerdown', dialog, 500, 500); // Outside
    pointer('pointerup', dialog, 500, 500); // Outside
    await tick();

    expect(closeSpy).not.toHaveBeenCalled();
  });

  it('does not close a dialog that is already closed', async () => {
    const dialog = renderClosedby();
    dialog.removeAttribute('open');
    setRect(dialog, 100, 100);
    const closeSpy = vi.spyOn(dialog, 'close');

    pointer('pointerdown', dialog, 500, 500); // Outside
    pointer('pointerup', dialog, 500, 500); // Outside
    await tick();

    expect(closeSpy).not.toHaveBeenCalled();
  });

  it('resets DOWN_INSIDE after pointerup, so a later outside click can still close', async () => {
    const dialog = renderClosedby();
    setRect(dialog, 100, 100);
    const closeSpy = vi.spyOn(dialog, 'close');

    // First: an inside click sequence, which should not close
    pointer('pointerdown', dialog, 150, 150);
    pointer('pointerup', dialog, 150, 150);
    await tick();
    expect(closeSpy).not.toHaveBeenCalled();

    // Then: an outside click sequence, which should close
    pointer('pointerdown', dialog, 500, 500);
    pointer('pointerup', dialog, 500, 500);
    await tick();
    expect(closeSpy).toHaveBeenCalledTimes(1);
  });
});

describe('Dialog accessible name on toggle', () => {
  const toggle = (el: Element, newState = 'open') => {
    // Dispatch a plain Event since jsdom/happy-dom do not implement ToggleEvent
    const event = new Event('toggle') as Event & { newState?: string };
    event.newState = newState;
    el.dispatchEvent(event);
  };

  const renderDialog = (html: string) => {
    document.body.innerHTML = html;
    return document.querySelector('dialog') as HTMLDialogElement;
  };

  const spyWarn = () =>
    vi.spyOn(console, 'log').mockImplementation(() => undefined);

  it('sets aria-label from the first heading when opened', () => {
    const dialog = renderDialog(`
<dialog class="ds-dialog">
  <h2 class="ds-heading">  Dialog title  </h2>
  <p>Dialog content</p>
</dialog>`);

    toggle(dialog);

    expect(dialog).toHaveAttribute('aria-label', 'Dialog title');
  });

  it('uses the first heading in document order regardless of level', () => {
    const dialog = renderDialog(`
<dialog class="ds-dialog">
  <h3>First heading</h3>
  <h2>Second heading</h2>
</dialog>`);

    toggle(dialog);

    expect(dialog).toHaveAttribute('aria-label', 'First heading');
  });

  it('does not override an existing aria-label', () => {
    const warnSpy = spyWarn();
    const dialog = renderDialog(`
<dialog class="ds-dialog" aria-label="Custom label">
  <h2>Dialog title</h2>
</dialog>`);

    toggle(dialog);

    expect(dialog).toHaveAttribute('aria-label', 'Custom label');
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('does not add aria-label when aria-labelledby is present', () => {
    const warnSpy = spyWarn();
    const dialog = renderDialog(`
<dialog class="ds-dialog" aria-labelledby="title">
  <p id="title">Dialog title</p>
</dialog>`);

    toggle(dialog);

    expect(dialog).not.toHaveAttribute('aria-label');
    expect(dialog).toHaveAttribute('aria-labelledby', 'title');
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('warns when no heading, aria-label or aria-labelledby is present', () => {
    const warnSpy = spyWarn();
    const dialog = renderDialog(`
<dialog class="ds-dialog">
  <p>Dialog content</p>
</dialog>`);

    toggle(dialog);

    expect(dialog).not.toHaveAttribute('aria-label');
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Missing accessible name on:'),
      dialog,
      expect.stringContaining('aria-label'),
    );
  });

  it('warns when the heading is empty', () => {
    const warnSpy = spyWarn();
    const dialog = renderDialog(`
<dialog class="ds-dialog">
  <h2>   </h2>
</dialog>`);

    toggle(dialog);

    expect(dialog).not.toHaveAttribute('aria-label');
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('ignores toggle events from non-dialog elements', () => {
    const warnSpy = spyWarn();
    document.body.innerHTML = `<div popover id="my-popover">Popover content</div>`;
    const popover = document.getElementById('my-popover') as HTMLElement;

    toggle(popover);

    expect(popover).not.toHaveAttribute('aria-label');
    expect(warnSpy).not.toHaveBeenCalled();
  });
});

describe('Dialog autofocus on toggle', () => {
  const toggle = (el: Element, newState = 'open') => {
    const event = new Event('toggle') as Event & { newState?: string };
    event.newState = newState;
    el.dispatchEvent(event);
  };

  const shadow = (host: Element, html: string) => {
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = html;
    return root;
  };

  it('focuses [autofocus] when focus is outside the dialog', () => {
    document.body.innerHTML = `
<button id="outside">Outside</button>
<dialog open aria-label="name">
  <button>First</button>
  <input id="autofocus" autofocus />
</dialog>`;
    (document.getElementById('outside') as HTMLButtonElement).focus();
    toggle(document.querySelector('dialog') as HTMLDialogElement);

    expect(document.activeElement).toBe(document.getElementById('autofocus'));
  });

  it('focuses [autofocus] when focus is on the dialog itself', () => {
    document.body.innerHTML = `
<dialog open aria-label="name" tabindex="-1">
  <button>First</button>
  <input id="autofocus" autofocus />
</dialog>`;
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    dialog.focus();
    toggle(dialog);

    expect(document.activeElement).toBe(document.getElementById('autofocus'));
  });

  it('keeps focus on an element inside the dialog', () => {
    document.body.innerHTML = `
<dialog open aria-label="name">
  <button>First</button>
  <input autofocus />
</dialog>`;
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    const button = dialog.querySelector('button') as HTMLButtonElement;
    button.focus(); // As if the user or the app moved focus before toggle fired
    toggle(dialog);

    expect(document.activeElement).toBe(button);
  });

  it('skips [autofocus] in nested dialogs and popovers', () => {
    document.body.innerHTML = `
<dialog open aria-label="outer">
  <dialog aria-label="inner"><input autofocus /></dialog>
  <div popover><input autofocus /></div>
  <input id="autofocus" autofocus />
</dialog>`;
    toggle(document.querySelector('dialog') as HTMLDialogElement);

    expect(document.activeElement).toBe(document.getElementById('autofocus'));
  });

  it('does not move focus without [autofocus], when closing or when closed', () => {
    document.body.innerHTML = `
<button id="outside">Outside</button>
<dialog open aria-label="name">
  <button>First</button>
</dialog>
<dialog aria-label="name">
  <button>First</button>
  <input autofocus />
</dialog>`;
    const [open, closed] = document.querySelectorAll('dialog');
    const outside = document.getElementById('outside') as HTMLButtonElement;
    outside.focus();

    toggle(open);
    toggle(open, 'closed');
    toggle(closed);

    expect(document.activeElement).toBe(outside);
  });

  it('focuses [autofocus] in a dialog inside a shadow root', () => {
    document.body.innerHTML = `<div id="host"></div>`;
    const root = shadow(
      document.getElementById('host') as Element,
      `<dialog open aria-label="name"><button>First</button><input autofocus /></dialog>`,
    );
    const dialog = root.querySelector('dialog') as HTMLDialogElement;
    const button = root.querySelector('button') as HTMLButtonElement;
    button.focus(); // Binds toggle listener to the shadow root
    button.blur(); // Move focus out, so [autofocus] is not skipped
    toggle(dialog); // Not composed, so only reaches the shadow root

    expect(root.activeElement).toBe(root.querySelector('input'));
  });

  it('sets aria-label on a dialog in a shadow root and keeps focus on [autofocus] when opened with showModal()', {
    tags: ['browser'],
  }, async () => {
    document.body.innerHTML = `<div id="host"></div>`;
    const root = shadow(
      document.getElementById('host') as Element,
      `
<dialog>
  <h2>Shadow title</h2>
  <button>First</button>
  <input autofocus />
</dialog>`,
    );
    const dialog = root.querySelector('dialog') as HTMLDialogElement;
    const input = root.querySelector('input');

    for (let i = 0; i < 2; i++) {
      dialog.showModal();
      await expect.poll(() => root.activeElement).toBe(input);
      await expect
        .poll(() => dialog.getAttribute('aria-label'))
        .toBe('Shadow title'); // Set on toggle, which fires after the dialog has opened
      dialog.close();
      await expect.poll(() => root.activeElement).not.toBe(input);
    }
  });

  it('skips [autofocus] in a closed nested dialog', {
    tags: ['browser'],
  }, async () => {
    document.body.innerHTML = `
<dialog aria-label="outer">
  <button>First</button>
  <dialog aria-label="inner"><input autofocus /></dialog>
  <input id="autofocus" autofocus />
</dialog>`;
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    const toggled = new Promise((resolve) =>
      dialog.addEventListener('toggle', resolve, { once: true }),
    );

    dialog.showModal();
    await toggled; // Focus must stay on the visible [autofocus] after toggle has been handled

    expect(document.activeElement).toBe(document.getElementById('autofocus'));
  });
});

describe('Dialog inside a shadow root', () => {
  const toggle = (el: Element) => {
    const event = new Event('toggle') as Event & { newState?: string };
    event.newState = 'open';
    el.dispatchEvent(event); // Not composed, so only reaches the shadow root
  };

  // An opener and a dialog sharing a shadow root, so focus moving between them does not reach document
  const render = (host?: Element) => {
    if (!host) document.body.innerHTML = `<div id="host"></div>`;
    const root = (
      host || (document.getElementById('host') as Element)
    ).attachShadow({ mode: 'open' });
    root.innerHTML = `
<button id="opener" command="show-modal" commandfor="dialog">Open</button>
<dialog id="dialog">
  <h2>Shadow title</h2>
  <button>First</button>
  <input autofocus />
</dialog>
<div id="nested"></div>`;
    return {
      root,
      opener: root.getElementById('opener') as HTMLButtonElement,
      dialog: root.querySelector('dialog') as HTMLDialogElement,
      input: root.querySelector('input') as HTMLInputElement,
    };
  };

  // A button without command, so browsers do not open the dialog from the click
  const click = (el: Element) =>
    el.dispatchEvent(
      new MouseEvent('click', { bubbles: true, composed: true }),
    );

  const toggled = (dialog: HTMLDialogElement) =>
    new Promise((resolve) =>
      dialog.addEventListener('toggle', resolve, { once: true }),
    );

  it('handles toggle after a click inside the shadow root', () => {
    const { dialog } = render();
    dialog.setAttribute('open', '');

    click(dialog.querySelector('button') as Element);
    toggle(dialog);

    expect(dialog).toHaveAttribute('aria-label', 'Shadow title');
  });

  it('sets aria-label and recovers autofocus when showModal() moves focus from an opener in the same shadow root', {
    tags: ['browser'],
  }, async () => {
    const { root, opener, dialog, input } = render();

    opener.focus(); // Focus now moves inside the shadow root, so the focus event does not reach document
    const done = toggled(dialog);
    dialog.showModal();
    input.blur(); // Browser has autofocused, and the async toggle event has not fired yet
    await done;

    expect(dialog).toHaveAttribute('aria-label', 'Shadow title');
    expect(root.activeElement).toBe(input);
  });

  it('sets aria-label when opened with command="show-modal" from a focused opener in the same shadow root', {
    tags: ['browser'],
  }, async () => {
    const { root, opener, dialog, input } = render();

    opener.focus();
    opener.click();
    await expect
      .poll(() => dialog.getAttribute('aria-label'))
      .toBe('Shadow title');
    expect(root.activeElement).toBe(input);
  });

  it('sets aria-label when opened with showModal() while no focus events reach document', {
    tags: ['browser'],
  }, async () => {
    const { dialog } = render();
    const stop = (event: Event) => event.stopImmediatePropagation(); // As when the document is not focused
    window.addEventListener('focus', stop, true);

    try {
      const done = toggled(dialog);
      dialog.showModal();
      await done;
    } finally {
      window.removeEventListener('focus', stop, true);
    }

    expect(dialog).toHaveAttribute('aria-label', 'Shadow title');
  });

  it('sets aria-label when opened with showModal() in a nested shadow root, while focus is in the parent shadow root', {
    tags: ['browser'],
  }, async () => {
    const parent = render();
    const { dialog } = render(parent.root.getElementById('nested') as Element);

    parent.opener.focus(); // Focus moving into the nested shadow root stops at the parent shadow root
    const done = toggled(dialog);
    dialog.showModal();
    await done;

    expect(dialog).toHaveAttribute('aria-label', 'Shadow title');
  });
});
