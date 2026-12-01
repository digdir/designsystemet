import { Dialog as DialogParent } from './dialog';
import { DialogBlock } from './dialog-block';

type Dialog = typeof DialogParent & {
  /**
   * DialogBlock component, used to separate content in a Dialog.
   *
   * @example
   * <Dialog>
   *   <Dialog.Block>
   *     Header
   *   </Dialog.Block>
   *   <Dialog.Block>
   *     Content
   *   </Dialog.Block>
   *   <Dialog.Block>
   *     Footer
   *   </Dialog.Block>
   * </Dialog>
   */
  Block: typeof DialogBlock;
};

/**
 * Dialog component, used to display a dialog.
 *
 * @example
 * <Button command="show-modal" commandfor="my-dialog">Open Dialog</Button>
 * <Dialog id="my-dialog">
 *   <Dialog.Block>
 *     Content
 *   </Dialog.Block>
 * </Dialog>
 */
const DialogComponent: Dialog = Object.assign(DialogParent, {
  Block: DialogBlock,
});

DialogComponent.Block.displayName = 'Dialog.Block';

export type { DialogProps } from './dialog';
export type { DialogBlockProps } from './dialog-block';
export { DialogBlock, DialogComponent as Dialog };
