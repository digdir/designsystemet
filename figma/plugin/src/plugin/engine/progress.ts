// Progress shown in the UI while the plugin plans or applies.

/** Called before each step. Resolves once the UI has had time to show the step. */
export type OnStep = (label: string, note?: string) => Promise<void>;
