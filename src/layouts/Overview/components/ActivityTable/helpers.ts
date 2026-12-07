import { ExtrinsicData } from '@polymeshassociation/polymesh-sdk/types';
import { toParsedDateTime } from '~/helpers/dateTime';
import { splitCamelCase } from '~/helpers/formatters';
import { IHistoricalItem } from './constants';

export const parseExtrinsicHistory = async (
  extrinsicHistory: ExtrinsicData[],
) => {
  const parsedData = await Promise.all(
    extrinsicHistory.map(
      async ({ blockNumber, extrinsicIdx, success, txTag, blockDate }) => ({
        extrinsicId: `${blockNumber.toString()}-${extrinsicIdx.toString()}`,
        dateTime: toParsedDateTime(blockDate),
        module: txTag.split('.')[0],
        call: splitCamelCase(txTag.split('.')[1]),
        success,
      }),
    ),
  );
  return parsedData as IHistoricalItem[];
};
