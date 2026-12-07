import { useState, useMemo, useContext, useEffect, useRef } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  ColumnDef,
  PaginationState,
} from '@tanstack/react-table';
import { AccountContext } from '~/context/AccountContext';
import { IHistoricalDistribution } from './constants';
import { columns } from './config';
import { parseHistoricalDistributions } from './helpers';
import { notifyError } from '~/helpers/notifications';
import { getPageOptions } from '~/helpers/pagination';
import { PolymeshContext } from '~/context/PolymeshContext';

export const useDistributionsTable = () => {
  const {
    state: { middlewareMetadata },
  } = useContext(PolymeshContext);
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [totalPages, setTotalPages] = useState(-1);
  const [totalItems, setTotalItems] = useState(0);
  const [tableData, setTableData] = useState<IHistoricalDistribution[]>([]);
  const { identity, identityLoading } = useContext(AccountContext);

  const [tableLoading, setTableLoading] = useState(false);
  const identityRef = useRef<string | undefined>('');

  // Reset page index when identity changes
  useEffect(() => {
    if (identity?.did !== identityRef.current) {
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }
  }, [identity]);

  useEffect(() => {
    if (!identity || !middlewareMetadata) {
      setTableData([]);
      identityRef.current = undefined;
      return;
    }

    setTableLoading(true);

    (async () => {
      try {
        const { data, count } = await identity.getDistributionPayments(
          getPageOptions(pageIndex, pageSize),
        );
        const total = count?.toNumber() ?? 0;

        setTableData(parseHistoricalDistributions(data));
        setTotalItems(total);
        setTotalPages(Math.ceil(total / pageSize));
      } catch (error) {
        notifyError((error as Error).message);
      } finally {
        identityRef.current = identity.did;
        setTableLoading(false);
      }
    })();
  }, [identity, pageIndex, pageSize, middlewareMetadata]);

  const pagination = useMemo(
    () => ({
      pageIndex,
      pageSize,
    }),
    [pageIndex, pageSize],
  );

  return {
    table: useReactTable<IHistoricalDistribution>({
      data: tableData,
      columns: columns as ColumnDef<IHistoricalDistribution>[],
      state: { pagination },
      manualPagination: true,
      pageCount: totalPages,
      onPaginationChange: setPagination,
      getCoreRowModel: getCoreRowModel(),
      getPaginationRowModel: getPaginationRowModel(),
      enableSorting: false,
    }),
    paginationState: pagination,
    tableLoading:
      identityLoading || tableLoading || identity?.did !== identityRef.current,
    totalItems,
  };
};
