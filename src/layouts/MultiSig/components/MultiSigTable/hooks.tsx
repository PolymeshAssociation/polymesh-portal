import { useState, useEffect, useContext, useMemo, useRef } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  ColumnDef,
  PaginationState,
} from '@tanstack/react-table';
import { ProposalStatus } from '@polymeshassociation/polymesh-sdk/types';
import { PolymeshContext } from '~/context/PolymeshContext';
import { useMultiSigContext } from '~/context/MultiSigContext';
import { notifyError } from '~/helpers/notifications';
import { getPageOptions } from '~/helpers/pagination';
import { IMultiSigListItem } from '../../types';
import { IHistoricalMultiSigProposals } from './constants';
import { columns } from './config';
import { parseHistoricalProposal } from '../../helpers';
import { AccountContext } from '~/context/AccountContext';

// Every proposal that can no longer be voted on
const HISTORICAL_STATUSES = [
  ProposalStatus.Successful,
  ProposalStatus.Failed,
  ProposalStatus.Rejected,
  ProposalStatus.Expired,
  ProposalStatus.Invalid,
];

export const useMultiSigTable = () => {
  const [proposalsList, setProposalsList] = useState<IMultiSigListItem[]>([]);
  const [tableData, setTableData] = useState<
    IHistoricalMultiSigProposals[] | []
  >([]);
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(-1);
  const [tableLoading, setTableLoading] = useState(false);

  const {
    state: { middlewareMetadata },
  } = useContext(PolymeshContext);
  const { multiSigAccount } = useContext(AccountContext);

  const { requiredSignatures, multiSigLoading } = useMultiSigContext();
  const multiSigAccountRef = useRef<string | undefined>('');

  const getProposalById = (proposalId: number) => {
    const currentProposal = proposalsList.find(
      (item) => item.proposalId === proposalId,
    );
    return currentProposal as IMultiSigListItem;
  };

  useEffect(() => {
    if (multiSigAccount?.address !== multiSigAccountRef.current) {
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }
  }, [multiSigAccount]);

  useEffect(() => {
    setTableLoading(true);
    if (multiSigLoading) {
      return;
    }
    if (!multiSigAccount || !middlewareMetadata) {
      setTotalItems(0);
      setTotalPages(0);
      setTableData([]);
      setProposalsList([]);
      multiSigAccountRef.current = undefined;
      setTableLoading(false);
      return;
    }

    (async () => {
      try {
        const { data, count } = await multiSigAccount.getHistoricalProposals({
          ...getPageOptions(pageIndex, pageSize),
          status: HISTORICAL_STATUSES,
        });
        const total = count?.toNumber() ?? 0;

        const list = data.map(parseHistoricalProposal);
        const table = list.map(
          ({
            proposalId,
            extrinsicIdx,
            createdBlockId,
            creatorAccount,
            module,
            call,
            approvalCount,
            rejectionCount,
            createdAt,
            status,
          }) => ({
            id: {
              extrinsicIdx,
              createdBlockId,
              proposalId,
            },
            creatorAccount,
            module,
            call,
            votes: { approvalCount, rejectionCount },
            createdAt,
            status,
          }),
        );

        setTotalItems(total);
        setTotalPages(Math.ceil(total / pageSize));
        setTableData(table);
        setProposalsList(list);
      } catch (error) {
        notifyError((error as Error).message);
        setTotalItems(0);
        setTotalPages(0);
        setTableData([]);
        setProposalsList([]);
      } finally {
        setTableLoading(false);
        multiSigAccountRef.current = multiSigAccount.address;
      }
    })();
  }, [
    requiredSignatures,
    pageSize,
    pageIndex,
    multiSigAccount,
    multiSigLoading,
    middlewareMetadata,
  ]);

  const pagination = useMemo(
    () => ({
      pageIndex,
      pageSize,
    }),
    [pageIndex, pageSize],
  );

  return {
    table: useReactTable<IHistoricalMultiSigProposals>({
      data: tableData,
      columns: columns as ColumnDef<IHistoricalMultiSigProposals>[],
      state: { pagination },
      manualPagination: true,
      pageCount: totalPages,
      onPaginationChange: setPagination,
      getCoreRowModel: getCoreRowModel(),
      getPaginationRowModel: getPaginationRowModel(),
      getSortedRowModel: getSortedRowModel(),
    }),
    proposalsList,
    tableLoading:
      tableLoading ||
      multiSigLoading ||
      multiSigAccount?.address !== multiSigAccountRef.current,
    totalItems,
    getProposalById,
  };
};
