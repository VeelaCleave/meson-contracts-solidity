/**
 * @file MesonToken
 * @author Zong Yu<liuxuanzy@vip.qq.com>
 */


import {IMesonToken, IMesonTokenData} from '../types';
import {tokenCategory, tokenType} from '../utils';

import type {MesonNetwork} from './MesonNetwork';

export const ADDRESS_ONE = '0x0000000000000000000000000000000000000001';

export class MesonToken implements IMesonToken {

  public static create(network: MesonNetwork, data: IMesonTokenData): MesonToken {
    return new MesonToken(network, data);
  }

  private readonly network: MesonNetwork;

  private readonly data: IMesonTokenData;

  private constructor(network: MesonNetwork, data: IMesonTokenData) {
    this.data = data;
    this.network = network;
  }

  public get tokenIndex() {
    return this.data.tokenIndex;
  }

  public get symbol() {
    return this.data.symbol;
  }

  public get name() {
    return this.data.name;
  }

  public get icon() {

    if (this.data.icon) {
      return this.data.icon;
    }

    if (this.tokenIndex === 191) {
      return this.network.networkId;
    }

    return this.tokenCategory;
  }

  public get addr() {
    return this.data.addr;
  }

  public get decimals() {
    return this.data.decimals;
  }

  public get link() {
    return this.data.link;
  }

  public get tokenType() {
    return tokenType(this.tokenIndex);
  }

  public get tokenCategory() {

    if (this.tokenIndex === 191) {
      return `core-token-${this.network.networkId}`;
    }

    return tokenCategory(this.tokenIndex);
  }

  public get isCoreToken() {
    return this.addr === ADDRESS_ONE;
  }

  public getNetwork() {
    return this.network;
  }

  public getTokenLink() {

    if (this.isCoreToken) {
      return `${this.network.explorer}`;
    }

    if (this.link) {
      return `${this.network.explorer}/${this.link}`;
    }

    return `${this.network.explorer}/token/${this.addr}`;
  }

  public getAddressLink() {
    return `${this.network.explorer}/address/${this.addr}`;
  }
}

