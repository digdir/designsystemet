// A plan refers to things it will create (collections, modes, variables) by made-up IDs, `new:N`, as Figma only gives
// them real IDs once they're created. Applying the plan maps each one to its real ID. Figma's own IDs never start with
// `new:`.

const PREFIX = 'new:';

/** Gives out `new:0`, `new:1`, … */
export function createRefs(): () => string {
  let next = 0;
  return () => `${PREFIX}${next++}`;
}

/** Whether an ID is one a plan made up, for something that doesn't exist yet. */
export const isPlanned = (id: string): boolean => id.startsWith(PREFIX);
