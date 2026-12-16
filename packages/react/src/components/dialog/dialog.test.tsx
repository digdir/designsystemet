import { act, render, screen } from '@testing-library/react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../button/button';
import type { DialogProps } from './';
import { Dialog } from './';

const CLOSE_LABEL = 'Lukk dialogvindu';
const HEADER_TITLE = 'Dialog header title';
const OPEN_Dialog = 'Open Dialog';

const Comp = (args: Partial<DialogProps>) => (
  <>
    <Button command='show-modal' commandfor='test-dialog'>
      {OPEN_Dialog}
    </Button>
    <Dialog id='test-dialog' {...args} />
  </>
);

describe('Dialog', () => {
  it('should open the Dialog', async () => {
    render(
      <Comp>
        <Dialog.Block>{HEADER_TITLE}</Dialog.Block>
      </Comp>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const button = screen.getByRole('button', { name: OPEN_Dialog });
    await act(async () => button.click());

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('should open and close the Dialog', async () => {
    render(<Comp />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const button = screen.getByRole('button', { name: OPEN_Dialog });
    await act(async () => button.click());
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const closeButton = screen.getByRole('button', { name: CLOSE_LABEL });
    await act(async () => closeButton.click());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('should render the Dialog', () => {
    render(<Comp open />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('should render the close button', () => {
    render(<Comp open />);
    expect(
      screen.getByRole('button', { name: CLOSE_LABEL }),
    ).toBeInTheDocument();
  });

  it('should not render the close button when closeButton is false', () => {
    render(<Comp open closeButton={false} />);
    expect(
      screen.queryByRole('button', { name: CLOSE_LABEL }),
    ).not.toBeInTheDocument();
  });

  it('should render the header title', () => {
    render(
      <Comp open>
        <Dialog.Block>{HEADER_TITLE}</Dialog.Block>
      </Comp>,
    );
    expect(screen.getByText(HEADER_TITLE)).toBeInTheDocument();
  });

  it('should render the children', () => {
    const children = 'Dialog children';
    render(<Comp open>{children}</Comp>);
    expect(screen.getByText(children)).toBeInTheDocument();
  });

  it('should focus the autofocus element each time the Dialog opens', async () => {
    render(
      <Comp>
        {/* @ts-expect-error Lowercase to get the native attribute, as documented */}
        <input aria-label='Name' autofocus='true' />
      </Comp>,
    );
    const button = screen.getByRole('button', { name: OPEN_Dialog });

    for (let i = 0; i < 2; i++) {
      await act(async () => button.click());
      await vi.waitFor(() =>
        expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus(),
      );
      await act(async () =>
        screen.getByRole('button', { name: CLOSE_LABEL }).click(),
      );
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    }
  });

  it('should focus the autofocus element when opened with the open prop', async () => {
    const { rerender } = render(
      <Dialog>
        {/* @ts-expect-error Lowercase to get the native attribute, as documented */}
        <input aria-label='Name' autofocus='true' />
      </Dialog>,
    );

    rerender(
      <Dialog open>
        {/* @ts-expect-error Lowercase to get the native attribute, as documented */}
        <input aria-label='Name' autofocus='true' />
      </Dialog>,
    );

    await vi.waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus(),
    );
  });

  it('should move focus to the autofocus element if focus leaves the Dialog before it has opened', async () => {
    const { rerender } = render(
      <Dialog>
        {/* @ts-expect-error Lowercase to get the native attribute, as documented */}
        <input aria-label='Name' autofocus='true' />
      </Dialog>,
    );
    const toggled = new Promise((resolve) =>
      screen
        .getByRole('dialog', { hidden: true })
        .addEventListener('toggle', resolve, { once: true }),
    );

    rerender(
      <Dialog open>
        {/* @ts-expect-error Lowercase to get the native attribute, as documented */}
        <input aria-label='Name' autofocus='true' />
      </Dialog>,
    );
    // The browser has autofocused natively, and the async toggle event has not fired yet.
    // Moving focus out means only @digdir/designsystemet-web can move it back.
    const input = screen.getByRole('textbox', { name: 'Name' });
    input.blur();
    expect(input).not.toHaveFocus();

    await toggled;
    expect(input).toHaveFocus();
  });

  it('should call onClose when the Dialog is closed with ESC', async () => {
    const onClose = vi.fn();
    render(<Comp open onClose={onClose} />);
    const dialog = screen.getByRole('dialog');
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
    await act(async () => dialog.dispatchEvent(esc));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should call onClose when the Dialog is closed with the close button', async () => {
    const onClose = vi.fn();
    render(<Comp onClose={onClose} />);

    await act(async () =>
      screen.getByRole('button', { name: OPEN_Dialog }).click(),
    );
    await act(async () =>
      screen.getByRole('button', { name: CLOSE_LABEL }).click(),
    );
    await vi.waitFor(
      () => expect(onClose).toHaveBeenCalledTimes(1), // Let native <dialog> close trigger
    );
  });

  it('should not call onClose when controlled open prop changes to false', () => {
    const onClose = vi.fn();
    const { rerender } = render(<Dialog open onClose={onClose} />);

    rerender(<Dialog open={false} onClose={onClose} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('should always programmatically close using .close() to keep the page interactive', async () => {
    const onClose = vi.fn();
    const handleClose = vi.fn();
    const ControlledDialog = () => {
      const [open, setOpen] = useState(false);
      const dialogRef = useRef<HTMLDialogElement>(null);

      useEffect(() => {
        const dialog = dialogRef.current;
        dialog?.addEventListener('close', handleClose);
        return () => dialog?.removeEventListener('close', handleClose);
      }, []);

      return (
        <>
          <button onClick={() => setOpen(true)}>Open Dialog</button>
          <Dialog
            open={open}
            closeButton={false}
            onClose={onClose}
            ref={dialogRef}
          >
            <button onClick={() => setOpen(false)}>Close Dialog</button>
          </Dialog>
        </>
      );
    };

    render(<ControlledDialog />);

    await act(async () =>
      screen.getByRole('button', { name: 'Open Dialog' }).click(),
    );
    await act(async () =>
      screen.getByRole('button', { name: 'Close Dialog' }).click(),
    );

    expect(onClose).toHaveBeenCalledTimes(0);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('should not call onClose on parent when nested dialog closes', async () => {
    const outerOnClose = vi.fn();
    const innerOnClose = vi.fn();

    render(
      <Dialog open onClose={outerOnClose} aria-label='outer'>
        <Dialog open onClose={innerOnClose} aria-label='inner' />
      </Dialog>,
    );

    const innerDialog = screen.getByRole('dialog', { name: 'inner' });
    await act(async () => {
      innerDialog.dispatchEvent(new Event('close', { bubbles: false }));
    });

    expect(innerOnClose).toHaveBeenCalledTimes(1);
    expect(outerOnClose).not.toHaveBeenCalled();
  });

  it('a custom data-command=close button should close the dialog', async () => {
    const onClose = vi.fn();
    window.dsWarnings = false; // Suppress warnings about data-command being deprecated

    render(
      <Comp onClose={onClose} closeButton={false}>
        <Dialog.Block>
          <button data-command='close' data-testid='closebutton'>
            Close
          </button>
        </Dialog.Block>
      </Comp>,
    );

    screen.getByRole('button', { name: OPEN_Dialog }).click();
    await act(async () => screen.getByTestId('closebutton').click());
    expect(onClose).toHaveBeenCalledTimes(1);
    window.dsWarnings = true; // Re-enable warnings after test
  });

  /* Deprecated, remove with TriggerContext in the next major version */
  it('should open the Dialog with TriggerContext', async () => {
    render(
      <Dialog.TriggerContext>
        <Dialog.Trigger>{OPEN_Dialog}</Dialog.Trigger>
        <Dialog>{HEADER_TITLE}</Dialog>
      </Dialog.TriggerContext>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await act(async () =>
      screen.getByRole('button', { name: OPEN_Dialog }).click(),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
