import {
  useState,
  useMemo,
  useContext,
  useEffect,
  useRef,
  useCallback,
} from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  ColumnDef,
  PaginationState,
} from '@tanstack/react-table';
import { Account, MultiSig } from '@polymeshassociation/polymesh-sdk/internal';
import { AccountContext } from '~/context/AccountContext';

import {
  ERewardTableTabs,
  IAccountRewardItem,
  IIdentityRewardItem,
} from './constants';
import { columns } from './config';
import { parseRewards } from './helpers';
import { notifyError } from '~/helpers/notifications';
import { getPageOptions } from '~/helpers/pagination';
import { PolymeshContext } from '~/context/PolymeshContext';
import { downloadCSV } from '~/helpers/utils';

export const useRewardTable = (
  currentTab: ERewardTableTabs,
  index = 0,
  size = 10,
) => {
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({
    pageIndex: index,
    pageSize: size,
  });
  const [totalPages, setTotalPages] = useState(-1);
  const [totalItems, setTotalItems] = useState(0);
  const [tableData, setTableData] = useState<
    (IAccountRewardItem | IIdentityRewardItem)[]
  >([]);
  const {
    state: { middlewareMetadata },
  } = useContext(PolymeshContext);
  const { account, accountLoading, identity, identityLoading } =
    useContext(AccountContext);

  const [tableLoading, setTableLoading] = useState(true);
  const [downloadDisabled, setDownloadDisabled] = useState(false);
  const tabRef = useRef<ERewardTableTabs | ''>('');
  const identityRef = useRef<string | undefined>(undefined);
  const accountRef = useRef<Account | MultiSig | null>(null);

  // Reset page index when tabs are switched
  useEffect(() => {
    if (tabRef.current && currentTab !== tabRef.current) {
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }
  }, [currentTab]);

  // Reset page index when identity changes
  useEffect(() => {
    if (
      identity &&
      identityRef.current &&
      identity.did !== identityRef.current
    ) {
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }
  }, [identity]);

  // Reset page index when account changes
  useEffect(() => {
    if (accountRef.current && account !== accountRef.current) {
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }
  }, [account]);

  // Update table data for Identity Rewards tab
  useEffect(() => {
    if (
      currentTab !== ERewardTableTabs.IDENTITY_REWARDS ||
      (tabRef.current && currentTab !== tabRef.current && pageIndex !== 0) ||
      !middlewareMetadata
    ) {
      return undefined;
    }
    setTableLoading(true);

    if (identityLoading) {
      return undefined;
    }

    if (!identity) {
      setTableData([]);
      tabRef.current = currentTab;
      identityRef.current = undefined;
      setTableLoading(false);
      return undefined;
    }

    let isStale = false;

    (async () => {
      try {
        const { data, count } = await identity.getStakingRewards(
          getPageOptions(pageIndex, pageSize),
        );
        if (isStale) return;
        const total = count?.toNumber() ?? 0;

        setTableData(parseRewards(data));
        setTotalItems(total);
        setTotalPages(Math.ceil(total / pageSize));
      } catch (error) {
        if (!isStale) notifyError((error as Error).message);
      } finally {
        if (!isStale) {
          tabRef.current = currentTab;
          identityRef.current = identity.did;
          setTableLoading(false);
        }
      }
    })();
    return () => {
      isStale = true;
    };
  }, [
    currentTab,
    identity,
    identityLoading,
    middlewareMetadata,
    pageIndex,
    pageSize,
  ]);

  // Update table data for Account Rewards tab
  useEffect(() => {
    if (
      currentTab !== ERewardTableTabs.ACCOUNT_REWARDS ||
      (tabRef.current && currentTab !== tabRef.current && pageIndex !== 0) ||
      !middlewareMetadata
    ) {
      return undefined;
    }

    setTableLoading(true);
    if (accountLoading) {
      return undefined;
    }

    if (!account) {
      setTableData([]);
      tabRef.current = currentTab;
      accountRef.current = null;
      setTableLoading(false);

      return undefined;
    }

    let isStale = false;

    (async () => {
      try {
        const { data, count } = await account.staking.getRewards(
          getPageOptions(pageIndex, pageSize),
        );
        if (isStale) return;
        const total = count?.toNumber() ?? 0;

        setTableData(parseRewards(data));
        setTotalItems(total);
        setTotalPages(Math.ceil(total / pageSize));
      } catch (error) {
        if (!isStale) notifyError((error as Error).message);
      } finally {
        if (!isStale) {
          tabRef.current = currentTab;
          accountRef.current = account;
          setTableLoading(false);
        }
      }
    })();
    return () => {
      isStale = true;
    };
  }, [
    account,
    accountLoading,
    currentTab,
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

  const downloadAllPages = useCallback(async () => {
    if (!middlewareMetadata) {
      throw new Error('middlewareMetadata is not provided');
    }

    setDownloadDisabled(true);
    try {
      const batchSize = 100;
      const pageCount = Math.ceil(totalItems / batchSize);
      const promises: Promise<(IAccountRewardItem | IIdentityRewardItem)[]>[] =
        [];
      const headings = ['Event ID', 'Block ID', 'Date Time', 'Stash', 'amount'];
      const getRewards = (page: number) => {
        const options = getPageOptions(page, batchSize);
        if (currentTab === ERewardTableTabs.IDENTITY_REWARDS && identity) {
          return identity.getStakingRewards(options);
        }
        if (currentTab === ERewardTableTabs.ACCOUNT_REWARDS && account) {
          return account.staking.getRewards(options);
        }
        throw new Error('No account or identity to download rewards for');
      };

      const maxPagesPerSecond = 6;
      const delay = 1000 / maxPagesPerSecond; // Delay in milliseconds between queries

      for (let page = 0; page < pageCount; page += 1) {
        promises.push(
          (async () => {
            await new Promise((resolve) => {
              setTimeout(resolve, page < maxPagesPerSecond ? 0 : page * delay);
            });

            const { data } = await getRewards(page);
            return parseRewards(data);
          })(),
        );
      }

      const allData = await Promise.all(promises);
      const parsedData = allData.flat();
      const extractedData = parsedData.map((item) => {
        const { id, ...rest } = item;
        return {
          eventId: id.eventId,
          blockId: id.blockId,
          ...rest,
        };
      });
      downloadCSV(extractedData, headings, 'rewardTableData.csv');
    } catch (error) {
      notifyError((error as Error).message);
    } finally {
      setDownloadDisabled(false);
    }
  }, [account, currentTab, identity, middlewareMetadata, totalItems]);

  return {
    table: useReactTable<IAccountRewardItem | IIdentityRewardItem>({
      data: tableData,
      columns: columns[currentTab] as ColumnDef<
        IAccountRewardItem | IIdentityRewardItem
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
    tableLoading:
      tableLoading ||
      currentTab !== tabRef.current ||
      (currentTab === 'identity' && identity?.did !== identityRef.current) ||
      (currentTab === 'account' && account !== accountRef.current),
    totalItems,
    downloadAllPages,
    downloadDisabled,
  };
};
