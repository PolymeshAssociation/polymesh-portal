import { BigNumber, Polymesh } from '@polymeshassociation/polymesh-sdk';
import {
  HistoricHolderTransaction,
  HolderTransactionHistoryOptions,
  Identity,
  ResultSet,
} from '@polymeshassociation/polymesh-sdk/types';
import { IPortfolioData } from '~/context/PortfolioContext/constants';

export enum EBalanceHolder {
  ALL = 'all',
  ACCOUNT = 'account',
  PORTFOLIO = 'portfolio',
}

export const getBalanceHolder = (
  holder: string | null,
  portfolioId: string | null,
): EBalanceHolder => {
  if (holder === EBalanceHolder.ACCOUNT) {
    return EBalanceHolder.ACCOUNT;
  }

  if (holder === EBalanceHolder.PORTFOLIO || portfolioId) {
    return EBalanceHolder.PORTFOLIO;
  }

  return EBalanceHolder.ALL;
};

export const buildBalanceSearchParams = ({
  holder,
  portfolioId,
  accountAddress,
  additionalParams,
}: {
  holder: EBalanceHolder;
  portfolioId?: string | null;
  accountAddress?: string | null;
  additionalParams?: Record<string, string | null | undefined>;
}): Record<string, string> => {
  const params: Record<string, string> = {};

  if (holder !== EBalanceHolder.ALL) {
    params.holder = holder;
  }

  if (holder === EBalanceHolder.PORTFOLIO && portfolioId) {
    params.id = portfolioId;
  }

  if (holder === EBalanceHolder.ACCOUNT && accountAddress) {
    params.address = accountAddress;
  }

  if (additionalParams) {
    Object.entries(additionalParams).forEach(([key, value]) => {
      if (value) {
        params[key] = value;
      }
    });
  }

  return params;
};

// Movements are the transfers within an Identity that no instruction made
export const MOVEMENT_FILTERS = {
  isInternalTransfer: true,
  hasInstruction: false,
};

// The transactions of the selected Account or portfolio, or of the whole
// Identity when none is selected
export const getHolderTransactions = async (
  {
    sdk,
    identity,
    allPortfolios,
    accountAddress,
    portfolioId,
  }: {
    sdk: Polymesh;
    identity: Identity;
    allPortfolios: IPortfolioData[];
    accountAddress: string | null;
    portfolioId: string | null;
  },
  options: HolderTransactionHistoryOptions,
): Promise<ResultSet<HistoricHolderTransaction>> => {
  if (accountAddress) {
    const account = await sdk.accountManagement.getAccount({
      address: accountAddress,
    });
    return account.getAssetTransactions(options);
  }

  if (portfolioId) {
    const selected = allPortfolios.find(({ id }) => id === portfolioId);
    return selected
      ? selected.portfolio.getTransactionHistory(options)
      : { data: [], next: null, count: new BigNumber(0) };
  }

  return identity.portfolios.getTransactionHistory(options);
};
