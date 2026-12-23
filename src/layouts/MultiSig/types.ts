import {
  MultiSigProposalFailureReason,
  MultiSigProposalVoteActionEnum,
  ProposalStatus,
} from '@polymeshassociation/polymesh-sdk/types';

export enum EMultiSigTypes {
  PENDING = 'pending',
  HISTORICAL = 'historical',
  NOT_MULTISIG = 'not-multisig',
}

export enum ESortOptions {
  NEWEST = 'Newest',
  OLDEST = 'Oldest',
}

export enum EProposalAction {
  APPROVE = 'approve',
  REJECT = 'reject',
}

export type TMultiSigCall = Record<string, string | number | null>;
export type TMultiSigCalls = Record<string, TMultiSigCall>;

export type TMultiSigCallArgs = {
  args: TMultiSigCall;
};

export type TMultiSigArgs = Record<string, TMultiSigCall | TMultiSigCallArgs[]>;

export type TMultiSigArgsFormatted = {
  index: string;
  module: string;
  call: string;
  args: TMultiSigCalls;
};

export interface IMultiSigVote {
  address: string;
  // null when a signer is known to have voted, but not which way
  action: MultiSigProposalVoteActionEnum | null;
}

export interface IMultiSigListItem {
  proposalId: number;
  module: string;
  call: string;
  // null when the middleware could not read them
  args: TMultiSigArgs | null;
  approvalCount: number;
  rejectionCount: number;
  expiry: Date | null;
  status: ProposalStatus;
  votes: IMultiSigVote[];
  failureReason: MultiSigProposalFailureReason | null;
  // null until the middleware has processed the proposal
  createdBlockId: string | null;
  updatedBlockId: string | null;
  createdAt: Date | null;
  // also null for a proposal the middleware did not see being created
  creatorAccount: string | null;
  extrinsicIdx: number | null;
}
