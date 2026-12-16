import type { FigmaMessages } from '../types';

type FigmaMessagePayloads = {
  [Message in FigmaMessages as Message['type']]: Omit<Message, 'type'>;
};

// The payload is optional for message types without payload fields.
export function postMessage<Type extends FigmaMessages['type']>(
  type: Type,
  ...[payload]: keyof FigmaMessagePayloads[Type] extends never
    ? [payload?: FigmaMessagePayloads[Type]]
    : [payload: FigmaMessagePayloads[Type]]
): void {
  figma.ui.postMessage({ type, ...payload });
}
