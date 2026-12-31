export class TimeoutError extends Error {
  override name = "TimeoutError";

  constructor(message = "Operation timed out") {
    super(message);
  }
}

/**
 * Race a promise against a timeout.
 * Note: does not cancel the underlying promise, but prevents UI from hanging indefinitely.
 */
export function withTimeout<T>(promiseLike: PromiseLike<T>, ms: number, message?: string): Promise<T> {
  let timer: number | undefined;

  const promise = Promise.resolve(promiseLike);

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new TimeoutError(message)), ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer !== undefined) window.clearTimeout(timer);
  }) as Promise<T>;
}

