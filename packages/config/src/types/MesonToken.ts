/**
 * @file MesonToken
 */

import type {AddressFormat} from '../const';
import {IMesonNetwork} from './MesonNetwork';

export type MesonAddressFormat = (typeof AddressFormat)[number];

export interface IMesonTokenData {

  tokenIndex: number;

  symbol: string;

  name: string;

  icon?: string;

  addr: string;

  decimals: number;

  link?: string;
}

export interface IMesonToken extends IMesonTokenData {

  readonly tokenType: string;
  readonly tokenCategory: string;
  readonly isCoreToken: boolean;

  getNetwork(): IMesonNetwork;

  getTokenLink(): string;

  getAddressLink(): string;
}

export interface IMesonTokenDataWithPartner extends IMesonTokenData {

  disabled?: boolean;

  partner?: string;
}

