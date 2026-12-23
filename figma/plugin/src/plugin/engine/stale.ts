/** Thrown when applying finds the file changed since its plan was made. Nothing has been changed then. */
export class StaleError extends Error {
  constructor() {
    super('The file has changed since the preview.');
    this.name = 'StaleError';
  }
}
