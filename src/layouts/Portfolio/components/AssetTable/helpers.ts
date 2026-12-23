import {
  AssetDetails,
  FungibleAsset,
  HistoricHolderTransaction,
  PortfolioBalance,
} from '@polymeshassociation/polymesh-sdk/types';
import { IPortfolioData } from '~/context/PortfolioContext/constants';
import { toParsedDateTime } from '~/helpers/dateTime';
import {
  IIdData,
  IMovementItem,
  ITokenItem,
  ITransactionItem,
} from './constants';

const assetDetailsCache = new Map<string, AssetDetails>();

const mergeTokenItems = (assetsArray: ITokenItem[]): ITokenItem[] =>
  assetsArray.reduce((acc, asset) => {
    if (acc.find(({ assetId }) => assetId === asset.assetId)) {
      return acc.map((accAsset) => {
        if (accAsset.assetId === asset.assetId) {
          return {
            ...accAsset,
            percentage: accAsset.percentage + asset.percentage,
            balance: accAsset.balance + asset.balance,
            locked: accAsset.locked + asset.locked,
          };
        }
        return accAsset;
      });
    }
    return [...acc, asset];
  }, [] as ITokenItem[]);

// Helper function to fetch asset details with caching
const getAssetDetails = async (asset: FungibleAsset) => {
  if (assetDetailsCache.has(asset.id)) {
    const details = assetDetailsCache.get(asset.id);
    return { assetId: asset.id, name: details!.name, ticker: details!.ticker };
  }

  const details = await asset.details();
  assetDetailsCache.set(asset.id, details);
  return { assetId: asset.id, name: details.name, ticker: details.ticker };
};

export const parseAssetsFromPortfolios = async (
  portfolioData: IPortfolioData[],
  totalAssetsAmount: number,
): Promise<ITokenItem[]> => {
  const assetPromises = portfolioData.flatMap(({ assets }) =>
    assets.map(async ({ asset, total, locked }) => {
      const tokenDetails = await getAssetDetails(asset);
      return {
        assetId: asset.id,
        tokenDetails,
        percentage:
          total.toNumber() > 0 && totalAssetsAmount > 0
            ? (total.toNumber() / totalAssetsAmount) * 100
            : 0,
        balance: total.toNumber(),
        locked: locked.toNumber(),
      } as ITokenItem;
    }),
  );

  const assetsArray = await Promise.all(assetPromises);

  return mergeTokenItems(assetsArray);
};

export const parseAssetsFromBalances = async (
  balances: PortfolioBalance[],
  totalAssetsAmount: number,
): Promise<ITokenItem[]> => {
  const assetPromises = balances.map(async ({ asset, total, locked }) => {
    const tokenDetails = await getAssetDetails(asset);
    return {
      assetId: asset.id,
      tokenDetails,
      percentage:
        total.toNumber() > 0 && totalAssetsAmount > 0
          ? (total.toNumber() / totalAssetsAmount) * 100
          : 0,
      balance: total.toNumber(),
      locked: locked.toNumber(),
    } as ITokenItem;
  });

  const assetsArray = await Promise.all(assetPromises);

  return mergeTokenItems(assetsArray);
};

export const parseAssetsFromSelectedPortfolio = async (
  portfolioData: IPortfolioData,
): Promise<ITokenItem[]> => {
  const totalAmount = portfolioData.assets.reduce(
    (acc, { total }) => acc + total.toNumber(),
    0,
  );

  const assetPromises = portfolioData.assets.map(
    async ({ asset, total, locked }) => {
      const tokenDetails = await getAssetDetails(asset);
      return {
        assetId: asset.id,
        tokenDetails,
        percentage:
          total.toNumber() > 0 ? (total.toNumber() / totalAmount) * 100 : 0,
        balance: total.toNumber(),
        locked: locked.toNumber(),
      };
    },
  );

  return Promise.all(assetPromises) as Promise<ITokenItem[]>;
};

// What a fungible Asset's transaction and an NFT collection's have in common
export const parseHolderTransaction = ({
  asset,
  assetName,
  assetTicker,
  blockDate,
  blockNumber,
  eventIndex,
  extrinsicIndex,
  instructionId,
  instructionMemo,
  memo,
}: HistoricHolderTransaction) => ({
  id: {
    eventId: `${blockNumber}-${eventIndex}`,
    blockId: blockNumber.toString(),
    extrinsicIdx: extrinsicIndex?.toNumber() ?? null,
    instructionId: instructionId?.toString() ?? null,
  },
  dateTime: toParsedDateTime(blockDate),
  assetId: asset.id,
  nameAndTicker: { name: assetName ?? '', ticker: assetTicker ?? '' },
  memo: instructionMemo || memo || null,
});

export const parseTransactionParties = ({
  fromIdentity,
  toIdentity,
}: HistoricHolderTransaction) => ({
  from: fromIdentity?.did ?? '',
  to: toIdentity?.did ?? '',
});

export const parseMovementParties = ({
  fromAccount,
  fromPortfolioName,
  toAccount,
  toPortfolioName,
}: HistoricHolderTransaction) => ({
  from: {
    name: fromPortfolioName,
    accountAddress: fromAccount?.address ?? null,
  },
  to: { name: toPortfolioName, accountAddress: toAccount?.address ?? null },
});

const getAmount = (transaction: HistoricHolderTransaction) =>
  'amount' in transaction ? transaction.amount.toString() : '0';

export const parseMovements = (
  transactions: HistoricHolderTransaction[],
): IMovementItem[] =>
  transactions.map((transaction) => {
    const { id, assetId, nameAndTicker, dateTime, memo } =
      parseHolderTransaction(transaction);

    return {
      id,
      dateTime,
      ...parseMovementParties(transaction),
      amount: getAmount(transaction),
      assetId,
      tokenDetails: nameAndTicker,
      memo,
    };
  });

export const parseTransfers = (
  transactions: HistoricHolderTransaction[],
): ITransactionItem[] =>
  transactions.map((transaction) => {
    const { id, assetId, nameAndTicker, dateTime, memo } =
      parseHolderTransaction(transaction);

    return {
      id,
      dateTime,
      ...parseTransactionParties(transaction),
      amount: getAmount(transaction),
      asset: assetId,
      tokenDetails: nameAndTicker,
      memo,
    };
  });

export const createTokenActivityLink = (data: IIdData | undefined) => {
  if (!data) return '';

  if (data.extrinsicIdx === null) {
    return `${import.meta.env.VITE_SUBSCAN_URL}block/${
      data.blockId
    }?tab=event&&event=${data.eventId}`;
  }

  return `${import.meta.env.VITE_SUBSCAN_URL}extrinsic/${data.blockId}-${
    data.extrinsicIdx
  }?event=${data.eventId}`;
};
