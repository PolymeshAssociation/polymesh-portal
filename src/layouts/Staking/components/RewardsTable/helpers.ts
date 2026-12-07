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
