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
export const getAllPages = async <T>(
  getPage: (page?: MiddlewarePaginationOptions) => Promise<ResultSet<T>>,
): Promise<T[]> => {
  const { data, next } = await getPage();
  const rows = [...data];
  let start = next;

  // The chain returns every row at once, so only the middleware's numeric
  // offset is ever followed
  while (start && typeof start !== 'string') {
    // eslint-disable-next-line no-await-in-loop
    const page = await getPage({ start });
    if (!page.data.length) break;
    rows.push(...page.data);
    start = page.next;
  }

  return rows;
};
