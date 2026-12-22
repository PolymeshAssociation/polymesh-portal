import { BigNumber } from '@polymeshassociation/polymesh-sdk';
import {
  ErrorCode,
  MiddlewarePaginationOptions,
  ResultSet,
} from '@polymeshassociation/polymesh-sdk/types';

export const getPageOptions = (pageIndex: number, pageSize: number) => ({
  size: new BigNumber(pageSize),
  start: new BigNumber(pageIndex * pageSize),
});

// The middleware returns at most 100 rows in a page
export const MAX_PAGE_SIZE = 100;

const RETRY_DELAYS_MS = [1000, 2000, 4000];

const wait = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

// The SDK reports every failed middleware read as a MiddlewareError and keeps
// only its message: Apollo's "Received status code 429", or the message in
// the response body when it has one. A network failure is the browser's
// "Failed to fetch" (Chrome), "NetworkError ..." (Firefox) or "Load failed"
// (Safari)
const TRANSIENT_ERROR =
  /status code (429|502|503|504)\b|too many requests|rate limit|failed to fetch|networkerror|load failed/i;

// The SDK doesn't export PolymeshError, so its code is read off the error
const isTransient = (error: unknown) =>
  error instanceof Error &&
  (error as Error & { code?: unknown }).code === ErrorCode.MiddlewareError &&
  TRANSIENT_ERROR.test(error.message);

// A read refused by a rate limit, or lost to the network, is tried again
// after a growing pause, so that a long read is delayed rather than failed.
// Any other error, such as a row the SDK can't read, fails at once
const withRetry = async <T>(read: () => Promise<T>): Promise<T> => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      // eslint-disable-next-line no-await-in-loop
      return await read();
    } catch (error) {
      if (attempt >= RETRY_DELAYS_MS.length || !isTransient(error)) {
        throw error;
      }
      // eslint-disable-next-line no-await-in-loop
      await wait(RETRY_DELAYS_MS[attempt]);
    }
  }
};

interface IGetAllPagesOptions {
  // Rows per page. Leave it out for a read that may come from the chain,
  // which then returns every row at once
  size?: number;
  // Called after each page with the rows read so far and the total, where
  // the middleware gives one
  onProgress?: (read: number, total: number | undefined) => void;
}

// Pages are read one after another, never at once, so that a long read stays
// within the middleware's rate limit
export const getAllPages = async <T>(
  getPage: (page?: MiddlewarePaginationOptions) => Promise<ResultSet<T>>,
  { size, onProgress }: IGetAllPagesOptions = {},
): Promise<T[]> => {
  const sizeOption = size ? { size: new BigNumber(size) } : undefined;
  const { data, next, count } = await withRetry(() => getPage(sizeOption));
  const total = count?.toNumber();
  const rows = [...data];
  onProgress?.(rows.length, total);
  let start = next;

  // The chain returns every row at once, so only the middleware's numeric
  // offset is ever followed
  while (start && typeof start !== 'string') {
    const pageStart = start;
    // eslint-disable-next-line no-await-in-loop
    const page = await withRetry(() =>
      getPage({ ...sizeOption, start: pageStart }),
    );
    if (!page.data.length) break;
    rows.push(...page.data);
    onProgress?.(rows.length, total);
    start = page.next;
  }

  return rows;
};
