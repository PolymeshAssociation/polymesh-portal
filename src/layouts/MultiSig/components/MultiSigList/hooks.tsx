import { useState, useContext, useEffect } from 'react';
import { ProposalStatus } from '@polymeshassociation/polymesh-sdk/types';
import { useMultiSigContext } from '~/context/MultiSigContext';
import { notifyError } from '~/helpers/notifications';
import { getAllPages } from '~/helpers/pagination';
import { IMultiSigListItem } from '../../types';
import { AccountContext } from '~/context/AccountContext';
import { PolymeshContext } from '~/context/PolymeshContext';
import { parsePendingProposal } from '../../helpers';

export const useMultiSigList = () => {
  const [proposalsList, setProposalsList] = useState<IMultiSigListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { multiSigAccount } = useContext(AccountContext);
  const {
    state: { middlewareMetadata },
  } = useContext(PolymeshContext);
  const { pendingProposals, pendingProposalsLoading } = useMultiSigContext();

  useEffect(() => {
    if (pendingProposalsLoading) {
      setIsLoading(true);
    }
  }, [pendingProposalsLoading]);

  useEffect(() => {
    if (pendingProposalsLoading || !middlewareMetadata) {
      return;
    }
    if (!multiSigAccount || !pendingProposals.length) {
      setProposalsList([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    (async () => {
      try {
        const indexedProposals = await getAllPages((page) =>
          multiSigAccount.getHistoricalProposals({
            ...page,
            status: ProposalStatus.Active,
          }),
        );

        setProposalsList(
          pendingProposals.map((pending) =>
            parsePendingProposal(
              pending,
              indexedProposals.find(({ proposal }) =>
                proposal.id.eq(pending.id),
              ),
            ),
          ),
        );
      } catch (error) {
        notifyError((error as Error).message);
      } finally {
        setIsLoading(false);
      }
    })();
  }, [
    middlewareMetadata,
    multiSigAccount,
    pendingProposals,
    pendingProposalsLoading,
  ]);

  return {
    isLoading,
    proposalsList,
  };
};
