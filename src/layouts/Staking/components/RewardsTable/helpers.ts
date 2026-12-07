import { StakingReward } from '@polymeshassociation/polymesh-sdk/types';
import { toParsedDateTime } from '~/helpers/dateTime';
import { IIdentityRewardItem } from './constants';

export const parseRewards = (rewards: StakingReward[]): IIdentityRewardItem[] =>
  rewards.map(({ blockNumber, eventIndex, blockDate, stash, amount }) => ({
    id: {
      eventId: `${blockNumber}-${eventIndex}`,
      blockId: blockNumber.toString(),
    },
    dateTime: toParsedDateTime(blockDate),
    stash: stash.address,
    amount: amount.toString(),
  }));

export const REWARD_CSV_HEADINGS = [
  'Event ID',
  'Block Number',
  'Block Hash',
  'Date Time (UTC)',
  'Era',
  'Amount (POLYX)',
  'Stash',
  'Stash Identity',
  'Validator',
  'Payee',
];

// One row per reward, in the order of `REWARD_CSV_HEADINGS`. The time is UTC
// in ISO 8601, so that a file reads the same wherever it is opened, and the
// amount is in full, never in exponent notation. A value the middleware did
// not record is left empty
export const toRewardCsvRows = (rewards: StakingReward[]): string[][] =>
  rewards.map(
    ({
      blockNumber,
      blockHash,
      blockDate,
      eventIndex,
      era,
      amount,
      stash,
      identity,
      validator,
      payee,
    }) => [
      `${blockNumber}-${eventIndex}`,
      blockNumber.toString(),
      blockHash,
      blockDate.toISOString(),
      era?.toString() ?? '',
      amount.toFixed(),
      stash.address,
      identity?.did ?? '',
      validator?.address ?? '',
      payee?.address ?? '',
    ],
  );
