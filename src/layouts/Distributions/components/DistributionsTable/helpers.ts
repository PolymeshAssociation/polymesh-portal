import { ReceivedDistributionPayment } from '@polymeshassociation/polymesh-sdk/types';
import { toParsedDate } from '~/helpers/dateTime';
import { IHistoricalDistribution } from './constants';

export const parseHistoricalDistributions = (
  payments: ReceivedDistributionPayment[],
): IHistoricalDistribution[] =>
  payments.map(
    ({
      blockNumber,
      eventIndex,
      date,
      asset,
      currency,
      amount,
      amountAfterTax,
      perShare,
      withheldTax,
      distributionId,
      origin,
      originName,
    }) => ({
      id: {
        eventId: `${blockNumber}-${eventIndex}`,
        blockId: blockNumber.toString(),
      },
      dateTime: toParsedDate(date.getTime()),
      asset: asset.id,
      currency,
      amountAfterTax: amountAfterTax.toString(),
      details: {
        amount: amount.toString(),
        perShare: perShare.toString(),
        taxPercentage: withheldTax.toString(),
        distributionId: `${asset.id}/${distributionId}`,
        portfolio: {
          did: origin.owner.did,
          id: 'id' in origin ? origin.id.toNumber() : 0,
          name: originName,
        },
      },
    }),
  );
