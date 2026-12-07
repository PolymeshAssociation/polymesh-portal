import {
  GenericPolymeshTransaction,
  Instruction,
  MiddlewarePaginationOptions,
  PaginationOptions,
  ResultSet,
} from '@polymeshassociation/polymesh-sdk/types';
import { EActionTypes } from '../../types';

// A page holds at most 100 rows when read from the middleware
export const getAllPages = async <T>(
  getPage: (
    page?: PaginationOptions | MiddlewarePaginationOptions,
  ) => Promise<ResultSet<T>>,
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

export const createTransactions = (
  action: `${EActionTypes}`,
  selectedItems: Instruction[],
): Promise<GenericPolymeshTransaction<Instruction, Instruction>>[] | null => {
  switch (action) {
    case EActionTypes.AFFIRM:
      return selectedItems.map((instruction) => instruction.affirm());

    case EActionTypes.REJECT:
      return selectedItems.map((instruction) => instruction.reject());

    case EActionTypes.EXECUTE:
      return selectedItems.map((instruction) => instruction.executeManually());

    default:
      return null;
  }
};

export const createTransactionChunks = (
  transactions: Promise<GenericPolymeshTransaction<Instruction, Instruction>>[],
  perChunk: number,
) => {
  const result = transactions.reduce(
    (acc, item, index) => {
      const chunkIndex = Math.floor(index / perChunk);

      if (!acc[chunkIndex]) {
        acc[chunkIndex] = [];
      }

      acc[chunkIndex].push(item);

      return acc;
    },
    [] as Promise<GenericPolymeshTransaction<Instruction, Instruction>>[][],
  );

  return result;
};
