import { BigNumber } from '@polymeshassociation/polymesh-sdk';
import {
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

// A failed read is tried again after a growing pause, so that a rate limit
// the middleware applies to a burst of reads delays a long read rather than
// failing it
const withRetry = async <T>(read: () => Promise<T>): Promise<T> => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      // eslint-disable-next-line no-await-in-loop
      return await read();
    } catch (error) {
      if (attempt >= RETRY_DELAYS_MS.length) throw error;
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
