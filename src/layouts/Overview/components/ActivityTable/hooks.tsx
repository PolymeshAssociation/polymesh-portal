import { useState, useMemo, useContext, useEffect, useRef } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  ColumnDef,
  PaginationState,
} from '@tanstack/react-table';
import { ExtrinsicsOrderBy } from '@polymeshassociation/polymesh-sdk/types';
import { AccountContext } from '~/context/AccountContext';
import {
  EActivityTableTabs,
  IHistoricalItem,
  INftTransactionItem,
} from './constants';
import { columns } from './config';
import { parseExtrinsicHistory } from './helpers';
import { notifyError } from '~/helpers/notifications';
import { getPageOptions } from '~/helpers/pagination';
import { PolymeshContext } from '~/context/PolymeshContext';
import { ITransactionItem } from '~/layouts/Portfolio/components/AssetTable/constants';
import { parseTransfers } from '~/layouts/Portfolio/components/AssetTable/helpers';
import { parseNftTransactions } from '~/layouts/Portfolio/components/NftAssetTable/helpers';

export const useActivityTable = (currentTab: EActivityTableTabs) => {
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [totalPages, setTotalPages] = useState(-1);
  const [totalItems, setTotalItems] = useState(0);
  const [tableData, setTableData] = useState<
    (IHistoricalItem | ITransactionItem | INftTransactionItem)[]
  >([]);
  const {
    state: { middlewareMetadata },
  } = useContext(PolymeshContext);
  const { account, accountLoading, identity, identityLoading } =
    useContext(AccountContext);

  const [tableLoading, setTableLoading] = useState(false);
  const tabRef = useRef<EActivityTableTabs>(
    EActivityTableTabs.HISTORICAL_ACTIVITY,
  );
  const identityRef = useRef<string | undefined>('');
  const accountRef = useRef<string | undefined>('');

  // Reset page index when tabs are switched
  useEffect(() => {
    if (currentTab !== tabRef.current) {
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }
  }, [currentTab]);

  // Reset page index when account changes
  useEffect(() => {
    if (
      account?.address !== accountRef.current &&
      currentTab === EActivityTableTabs.HISTORICAL_ACTIVITY
    ) {
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }
  }, [account, currentTab]);

  // Reset page index when identity changes
  useEffect(() => {
    if (
      identity?.did !== identityRef.current &&
      currentTab === EActivityTableTabs.TOKEN_ACTIVITY
    ) {
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }
  }, [currentTab, identity]);

  // Update table data for Historical Activity tab
  useEffect(() => {
    if (
      currentTab !== EActivityTableTabs.HISTORICAL_ACTIVITY ||
      (currentTab !== tabRef.current && pageIndex !== 0) ||
      (account?.address !== accountRef.current && pageIndex !== 0) ||
      accountLoading ||
      !account ||
      !middlewareMetadata
    ) {
      return;
    }
    setTableLoading(true);

    (async () => {
      try {
        const { data, count } = await account.getTransactionHistory({
          orderBy: ExtrinsicsOrderBy.BlockIdDesc,
          ...getPageOptions(pageIndex, pageSize),
        });
        const parsedData = await parseExtrinsicHistory(data);
        setTableData(parsedData);
        if (count) {
          const extrinsicCount = count.toNumber();
          setTotalItems(extrinsicCount);
          setTotalPages(Math.ceil(extrinsicCount / pageSize));
        } else {
          setTotalItems(0);
          setTotalPages(0);
        }
      } catch (error) {
        notifyError((error as Error).message);
      } finally {
        setTableLoading(false);
        tabRef.current = currentTab;
        accountRef.current = account.address;
      }
    })();
  }, [
    account,
    accountLoading,
    currentTab,
    middlewareMetadata,
    pageIndex,
    pageSize,
  ]);

  // Update table data for Token Activity tab
  useEffect(() => {
    if (
      currentTab === EActivityTableTabs.HISTORICAL_ACTIVITY ||
      (currentTab !== tabRef.current && pageIndex !== 0) ||
      (identity?.did !== identityRef.current && pageIndex !== 0) ||
      !middlewareMetadata
    ) {
      return;
    }
    setTableLoading(true);

    if (identityLoading) {
      return;
    }
    if (!identity) {
      setTableData([]);
      tabRef.current = currentTab;
      identityRef.current = undefined;
      setTableLoading(false);
      return;
    }

    (async () => {
      try {
        const isNftActivity = currentTab === EActivityTableTabs.NFT_ACTIVITY;
        const { data, count } = await identity.portfolios.getTransactionHistory(
          {
            ...getPageOptions(pageIndex, pageSize),
            nonFungible: isNftActivity,
            isInternalTransfer: false,
          },
        );
        const total = count?.toNumber() ?? 0;

        setTableData(
          isNftActivity ? parseNftTransactions(data) : parseTransfers(data),
        );
        setTotalItems(total);
        setTotalPages(Math.ceil(total / pageSize));
      } catch (error) {
        notifyError((error as Error).message);
      } finally {
        tabRef.current = currentTab;
        identityRef.current = identity.did;
        setTableLoading(false);
      }
    })();
  }, [
    currentTab,
    identity,
    identityLoading,
    middlewareMetadata,
    pageIndex,
    pageSize,
  ]);

  const pagination = useMemo(
    () => ({
      pageIndex,
      pageSize,
    }),
    [pageIndex, pageSize],
  );

  return {
    table: useReactTable<
      IHistoricalItem | ITransactionItem | INftTransactionItem
    >({
      data: tableData,
      columns: columns[currentTab] as ColumnDef<
        IHistoricalItem | ITransactionItem | INftTransactionItem
      >[],
      state: { pagination },
      manualPagination: true,
      pageCount: totalPages,
      onPaginationChange: setPagination,
      getCoreRowModel: getCoreRowModel(),
      getPaginationRowModel: getPaginationRowModel(),
      enableSorting: false,
    }),
    paginationState: pagination,
    tableLoading: tableLoading || currentTab !== tabRef.current,
    totalItems,
  };
};
