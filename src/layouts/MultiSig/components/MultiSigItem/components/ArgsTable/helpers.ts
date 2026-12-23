import { hexToString, isAscii, isHex } from '@polkadot/util';
import { BigNumber, Polymesh } from '@polymeshassociation/polymesh-sdk';
import { toParsedDateTime } from '~/helpers/dateTime';
import {
  capitalizeFirstLetter,
  formatBalance,
  removeHexPrefix,
  splitCamelCase,
} from '~/helpers/formatters';

export const isPrimitive = (
  value: string | number | boolean | null | undefined,
) =>
  typeof value === 'string' ||
  typeof value === 'number' ||
  typeof value === 'boolean' ||
  typeof value === 'undefined' ||
  value === null;

export const toAscii = (value: string) => {
  return value.replace(/(00)+$/, '');
};

export const parseValue = (
  value: string | number | boolean | null | undefined,
) => {
  if (isHex(value)) {
    const hexString = toAscii(value);
    if (isAscii(hexString)) {
      return hexToString(hexString);
    }
  }
  if (value === null || value === undefined) {
    return '';
  }
  return value;
};

export function convertIfNameValue(obj: object): object {
  if (
    typeof obj === 'object' &&
    obj !== null &&
    Object.keys(obj).length === 2 &&
    'name' in obj &&
    'value' in obj &&
    typeof obj.name === 'string'
  ) {
    const { name, value } = obj;
    return { [name]: value };
  }
  return obj;
}

export function convertNameValueObjectsArray(args: object[]): object {
  // args should always be an object so if it is an array we process as an
  // array of name value pairs
  if (Array.isArray(args)) {
    const processedArgs = args.reduce(
      (acc: object, entry: object) => ({
        ...acc,
        ...convertIfNameValue(entry),
      }),
      {},
    );
    return processedArgs;
  }
  return args;
}

// Argument names are snake_case when read from the chain (`new_free`) and
// camelCase when read from the middleware (`newFree`)
const normalizeName = (name: string) =>
  name.replace(/[\s_]/g, '').toLowerCase();

// Call arguments that are an amount of POLYX, by pallet
const POLYX_ARGS: Record<string, string[]> = {
  balances: ['value', 'amount', 'newFree', 'newReserved', 'delta'],
  pips: ['deposit'],
  protocolfee: ['baseFee'],
  relayer: ['amount', 'polyxLimit'],
  revive: ['value', 'storageDepositLimit'],
  staking: [
    'value',
    'maxAdditional',
    'newValue',
    'maybeTotal',
    'minNominatorBond',
    'minValidatorBond',
  ],
  treasury: ['amount'],
};

// Arguments holding POLYX amounts one level down, in an object or a list of them
const NESTED_POLYX_ARGS: Record<string, string[]> = {
  bridge: ['bridgeTx', 'bridgeTxs'],
  treasury: ['beneficiaries'],
};

const toPolyx = (value: unknown) => {
  if (typeof value !== 'string' && typeof value !== 'number') return null;

  const amount = new BigNumber(
    typeof value === 'string' ? value.replaceAll(',', '') : value,
  );
  return amount.isNaN()
    ? null
    : `${formatBalance(amount.dividedBy(1000000).toString())} POLYX`;
};

const formatPolyxArgs = (args: unknown, polyxArgs: string[]): unknown => {
  if (Array.isArray(args)) {
    return args.map((entry) => formatPolyxArgs(entry, polyxArgs));
  }
  if (!args || typeof args !== 'object') return args;

  const names = polyxArgs.map(normalizeName);

  return Object.fromEntries(
    Object.entries(args).map(([key, arg]) => {
      if (!names.includes(normalizeName(key))) return [key, arg];
      // A staking `ConfigOp` carries its value under `Set`, or `set` on chain
      const value = arg && typeof arg === 'object' ? (arg.Set ?? arg.set) : arg;
      return [key, toPolyx(value) ?? arg];
    }),
  );
};

const formatCallPolyxArgs = (module: string, args: unknown): unknown => {
  if (!args || typeof args !== 'object') return args;

  const pallet = normalizeName(module);
  const nestedNames = (NESTED_POLYX_ARGS[pallet] ?? []).map(normalizeName);
  const withNested = Object.fromEntries(
    Object.entries(args).map(([key, arg]) => [
      key,
      nestedNames.includes(normalizeName(key))
        ? formatPolyxArgs(arg, ['amount'])
        : arg,
    ]),
  );

  return formatPolyxArgs(withNested, POLYX_ARGS[pallet] ?? []);
};

export function precessCallIndex(
  obj: Record<string, string>,
  polkadotApi: Polymesh['_polkadotApi'],
): object {
  if (obj.callIndex) {
    const detail = polkadotApi?.findCall(obj.callIndex);
    const { callIndex, args, ...rest } = obj;
    return {
      callndex: removeHexPrefix(obj.callIndex),
      callModule: capitalizeFirstLetter(detail?.section),
      callFunction: capitalizeFirstLetter(detail?.method),
      callArgs: args,
      ...rest,
    };
  }
  return obj;
}

function parseExpiry(obj: Record<string, string | number>) {
  const objCopy: Record<string, string | number> = { ...obj };

  if (objCopy.expiry !== undefined) {
    if (objCopy.expiry === null) {
      objCopy.expiry = 'Never';
    }

    const expiry = new Date(new BigNumber(objCopy.expiry).toNumber());
    if (!Number.isNaN(expiry.getTime())) {
      objCopy.expiry = toParsedDateTime(expiry);
    }
  }

  return objCopy;
}

export function processCallParameters(
  obj: object,
  polkadotApi: Polymesh['_polkadotApi'],
): object {
  // create deep copy
  let objCopy = JSON.parse(JSON.stringify(obj));
  objCopy = precessCallIndex(objCopy, polkadotApi);

  objCopy = parseExpiry(objCopy);

  const callKeys = [
    { module: 'section', call: 'method', args: 'args' },
    { module: 'module', call: 'call', args: 'args' },
    { module: 'callModule', call: 'callFunction', args: 'callArgs' },
  ];

  const indexOfKeys = callKeys.findIndex((entry) => {
    return objCopy[entry.module];
  });

  // The following formatting actions only run on the top level of a call
  if (indexOfKeys !== -1) {
    const moduleKey = callKeys[indexOfKeys].module;
    const callKey = callKeys[indexOfKeys].call;
    const argKey = callKeys[indexOfKeys].args;
    objCopy[moduleKey] = capitalizeFirstLetter(
      splitCamelCase(objCopy[moduleKey]),
    );
    objCopy[callKey] = capitalizeFirstLetter(splitCamelCase(objCopy[callKey]));

    // Parse arrays containing name + value pairs to objects. Subquery returns historical
    // args or historical transaction as a name value pair.
    objCopy[argKey] = convertNameValueObjectsArray(objCopy[argKey]);

    objCopy[argKey] = formatCallPolyxArgs(objCopy[moduleKey], objCopy[argKey]);
    return objCopy;
  }

  return objCopy;
}
