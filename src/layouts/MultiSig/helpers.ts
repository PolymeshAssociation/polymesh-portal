import {
  HistoricalMultiSigProposal,
  TxTag,
} from '@polymeshassociation/polymesh-sdk/types';
import { ProposalWithDetails } from '~/context/MultiSigContext/constants';
import { splitCamelCase } from '~/helpers/formatters';
import { IMultiSigListItem, TMultiSigArgs } from './types';

const parseTxTag = (txTag: TxTag | null) => {
  // null when the middleware can't tell which call the proposal makes
  const [module, call] = txTag?.split('.') ?? ['unknown', 'unknown'];
  return { module: splitCamelCase(module), call: splitCamelCase(call) };
};

// A batch lists its calls by tag. `ArgsTable` reads a call as a section and a
// method, as the middleware gives those nested any deeper
const parseHistoricalArgs = (args: HistoricalMultiSigProposal['args']) => {
  if (!Array.isArray(args)) return args as TMultiSigArgs | null;

  const calls = (args as { txTag: TxTag; args: unknown }[]).map(
    ({ txTag, args: callArgs }) => {
      const [section, method] = txTag.split('.');
      return { section, method, args: callArgs };
    },
  );
  return { calls } as unknown as TMultiSigArgs;
};

// What only the middleware knows of a proposal
const parseIndexedData = ({
  creator,
  createdAt,
  updatedAt,
  extrinsicIndex,
  failureReason,
  votes,
}: HistoricalMultiSigProposal) => ({
  creatorAccount: creator?.address ?? null,
  createdBlockId: createdAt.blockNumber.toString(),
  updatedBlockId: updatedAt.blockNumber.toString(),
  createdAt: createdAt.blockDate,
  extrinsicIdx: extrinsicIndex?.toNumber() ?? null,
  failureReason,
  votes: votes.map(({ signer, action }) => ({
    address: 'address' in signer ? signer.address : signer.did,
    action,
  })),
});

export const parseHistoricalProposal = (
  historicalProposal: HistoricalMultiSigProposal,
): IMultiSigListItem => {
  const {
    proposal,
    txTag,
    args,
    status,
    approvalAmount,
    rejectionAmount,
    expiry,
  } = historicalProposal;

  return {
    ...parseTxTag(txTag),
    ...parseIndexedData(historicalProposal),
    proposalId: proposal.id.toNumber(),
    args: parseHistoricalArgs(args),
    approvalCount: approvalAmount.toNumber(),
    rejectionCount: rejectionAmount.toNumber(),
    expiry,
    status,
  };
};

// `indexed` is undefined until the middleware has processed the proposal
export const parsePendingProposal = (
  proposal: ProposalWithDetails,
  indexed: HistoricalMultiSigProposal | undefined,
): IMultiSigListItem => ({
  ...parseTxTag(proposal.txTag),
  ...(indexed
    ? parseIndexedData(indexed)
    : {
        creatorAccount: null,
        createdBlockId: null,
        updatedBlockId: null,
        createdAt: null,
        extrinsicIdx: null,
        failureReason: null,
        // the chain knows who voted, but not which way
        votes: proposal.voted.map(({ address }) => ({ address, action: null })),
      }),
  proposalId: proposal.id.toNumber(),
  args: proposal.args as TMultiSigArgs,
  approvalCount: proposal.approvalAmount.toNumber(),
  rejectionCount: proposal.rejectionAmount.toNumber(),
  expiry: proposal.expiry,
  status: proposal.status,
});
