/**
 * Common async state shape used by every store.
 * A request is always in exactly one of three states,
 * so a template can never show a spinner and an error at the same time.
 */
export type AsyncState<T> =
  { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; error: string };

export const loading = <T>(): AsyncState<T> => ({ status: 'loading' });
export const success = <T>(data: T): AsyncState<T> => ({ status: 'success', data });
export const failure = <T>(error: string): AsyncState<T> => ({ status: 'error', error });
