/**
 * @file index
 */

import {AddressFormat, CategoryTokenMap} from '../const';
import {MesonAddressFormat} from '../types';

function getTokenCategory(i: number) {

  if (CategoryTokenMap[i]) {
    return CategoryTokenMap[i];
  }
  return 'unsupported';
}

function getTokenType(tokenIndex: number, pod = false) {

  if (tokenIndex >= 252) {
    return 'eth';
  }

  if (tokenIndex >= 248) {
    return 'bnb';
  }

  if (tokenIndex >= 244) {
    return 'sol';
  }

  if (tokenIndex >= 240) {
    return 'btc';
  }

  if (tokenIndex >= 236) {
    return 'matic';
  }

  if (tokenIndex === 191) {
    return 'gas-token';
  }

  if (tokenIndex <= 64) {
    if (pod && tokenIndex <= 32 && tokenIndex > 16) {
      return 'pod';
    }
    return 'stablecoins';
  }

  if (tokenIndex <= 112) {
    // [65, 112] -> [1, 24]
    return (Math.floor((tokenIndex + 1) / 2) - 32).toString();
  }

  if (tokenIndex <= 128) {
    // [113, 128] -> [33, 48]
    return (tokenIndex - 80).toString();
  }

  return 'unknown';
}

function getIconFromToken(token: {icon?: string; tokenIndex: number}) {

  if (token.icon) {
    return token.icon;
  }

  return getTokenCategory(token.tokenIndex);
}

const TOKEN_CATEGORY_TYPE_MAP = Object.entries(CategoryTokenMap).reduce<Record<string, string>>((acc, [key, value]) => {
  acc[value] = acc[value] || getTokenType(+key);
  return acc;
}, {});

function getTokenTypeFromCategory(tokenCategory: string) {
  return TOKEN_CATEGORY_TYPE_MAP[tokenCategory] || 'unknown';
}

function isAddressFormat(str: string): str is MesonAddressFormat {
  return AddressFormat.includes(str as MesonAddressFormat);
}

export {
  getTokenCategory,
  getTokenType,
  getIconFromToken,
  getTokenTypeFromCategory,
  isAddressFormat
};
