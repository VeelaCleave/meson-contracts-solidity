/**
 * @file MesonToken
 */

import type { AddressFormat } from '../const'

export type MesonAddressFormat = (typeof AddressFormat)[number];

export interface IMesonTokenData {

  tokenIndex: number

  symbol: string

  name: string

  icon?: string

  addr: string

  decimals: number

  disabled: boolean

  link?: string
}

export interface IMesonToken extends IMesonTokenData {

  readonly type: string
  readonly category: string
  readonly isCoreToken: boolean

  getTokenLink(): string

  getAddressLink(): string
}

export interface IMesonTokenDataWithPartner extends Omit<IMesonTokenData, 'disabled'> {

  disabled?: boolean

  partner?: string
}
