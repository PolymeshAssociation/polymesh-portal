import { ProposalStatus } from '@polymeshassociation/polymesh-sdk/types';

export interface IIdData {
  extrinsicIdx: number | null;
  createdBlockId: string | null;
  proposalId: number;
}

export interface IVotes {
  approvalCount: number;
  rejectionCount: number;
}

export interface IHistoricalMultiSigProposals {
  id: IIdData;
  creatorAccount: string | null;
  module: string;
  call: string;
  votes: IVotes;
  createdAt: Date | null;
  status: ProposalStatus;
}
