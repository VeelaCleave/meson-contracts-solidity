/**
 * @file MesonPresetsManager
 * @author Zong Yu<liuxuanzy@vip.qq.com>
 */
import MesonAbi from '../../abis/MesonAbi.json';
import ERC20Abi from '../../abis/ERC20Abi.json';

import Testnets from '../../networks/testnets.json';
import Mainnets from '../../networks/mainnets.json';
import V0Mainnets from '../../networks/v0/mainnets.json';
import V0Testnets from '../../networks/v0/mainnets.json';

import {
  IMesonNetworkData,
  IMesonConfig,
  IMesonNetworkDataWithPartner,
  IMesonTokenData,
  ContractInterface
} from '../types';
import * as CONSTANTS from '../const';

import {
  getTokenType,
  getTokenTypeFromCategory,
  getIconFromToken,
  isAddressFormat,
  getTokenCategory,
  fromSwapValue,
  formatBalance,
  initiatorFromAddress,
  getSwapId,
  toSwapValue,
  timeout,
  timer
} from '../utils';

import {MesonNetwork} from './MesonNetwork';
import {MesonRpcs} from './MesonRpcs';

export type MesonPartnerMatcher = (partner?: string) => boolean;

export interface IMesonBaseOptions {
  useTestnet?: boolean;
  v0?: boolean;
  withDisabled?: boolean;
  disabledChains?: string[];
  allowEmptyTokens?: boolean;
  networkMatcher?: MesonPartnerMatcher;
}

function matchNetworks(options: IMesonBaseOptions): IMesonNetworkData[] {
  const {
    useTestnet = false,
    disabledChains = [],
    networkMatcher = () => true,
    allowEmptyTokens = false,
    withDisabled = false,
    v0
  } = options;

  const v1Data: IMesonNetworkDataWithPartner[] = useTestnet ? Testnets : Mainnets;
  const v0Data: IMesonNetworkDataWithPartner[] = useTestnet ? V0Testnets : V0Mainnets;
  const data = v0 ? v0Data : v1Data;

  const networks: IMesonNetworkData[] = [];

  data.forEach(network => {

    const {
      id,
      disabled,
      addressFormat,
      tokens: list,
      metadata,
      nativeCurrency,
      ...extra
    } = network;

    if ((disabled && !withDisabled) || !isAddressFormat(addressFormat) || disabledChains.includes(id)) {
      return;
    }

    const tokens: IMesonTokenData[] = [];

    list.forEach(token => {

      const {
        disabled: tokenDisabled,
        partner,
        ...tokenData
      } = token;

      if ((tokenDisabled && !withDisabled) || !networkMatcher(partner)) {
        return;
      }

      tokens.push(tokenData);
    });


    if (!tokens.length && !allowEmptyTokens) {
      return;
    }

    networks.push({
      ...extra,
      id,
      addressFormat,
      tokens
    });
  });

  return networks;
}

export class MesonBaseManager implements IMesonConfig {

  public readonly Networks: Record<'Mainnets' | 'Testnets' | 'V0Mainnets' | 'V0Testnets', IMesonNetworkDataWithPartner[]> = {
    Mainnets,
    Testnets,
    V0Mainnets,
    V0Testnets
  };

  public readonly ABI: Record<'Meson' | 'ERC20', ContractInterface> = {
    Meson: MesonAbi.abi,
    ERC20: ERC20Abi.abi
  };

  public readonly Rpcs = MesonRpcs;

  public readonly CONSTANTS = CONSTANTS;

  public readonly getTokenType = getTokenType;

  public readonly getTokenCategory = getTokenCategory;

  public readonly getIconFromToken = getIconFromToken;

  public readonly getTokenTypeFromCategory = getTokenTypeFromCategory;

  public readonly isAddressFormat = isAddressFormat;

  public readonly fromSwapValue = fromSwapValue;

  public readonly toSwapValue = toSwapValue;

  public readonly formatBalance = formatBalance;

  public readonly initiatorFromAddress = initiatorFromAddress;

  public readonly getSwapId = getSwapId;

  public readonly timer = timer;

  public readonly timeout = timeout;

  private isTestnet = false;

  private networks: MesonNetwork[] = [];

  private networkIdMap: Record<string, MesonNetwork> = {};

  private networkShortCoinTypeMap: Record<string, MesonNetwork> = {};

  private networkChainIdMap: Record<string, MesonNetwork> = {};

  constructor(networks: IMesonNetworkData[] = [], useTestnet = false) {
    this.isTestnet = useTestnet;
    this.initNetworks(networks);
  }

  public use(config: IMesonBaseOptions): void;
  public use(networks?: IMesonNetworkData[], useTestnet?: boolean): void;
  public use(config: IMesonBaseOptions | IMesonNetworkData[] = [], useTestnet?: boolean): void {

    if (Array.isArray(config)) {
      this.initNetworks(config);
      this.isTestnet = useTestnet || false;
      return;
    }

    const networks = matchNetworks(config);

    this.initNetworks(networks);
    this.isTestnet = config.useTestnet || false;
  }

  public useNetworks(config: IMesonBaseOptions): IMesonConfig;
  public useNetworks(networks?: IMesonNetworkData[], useTestnet?: boolean): IMesonConfig;
  public useNetworks(config: IMesonBaseOptions | IMesonNetworkData[] = [], useTestnet?: boolean): IMesonConfig {

    if (Array.isArray(config)) {
      return new MesonBaseManager(config, useTestnet);
    }

    return new MesonBaseManager(matchNetworks(config), config.useTestnet);
  }

  // region Public Methods

  public get useTestnet(): boolean {
    return this.isTestnet;
  }

  public getNetworks(): MesonNetwork[] {
    return this.networks;
  }

  public hasNetwork(networkId: string): boolean {
    return Boolean(this.networkIdMap[networkId]);
  }

  public hasNetworkByChain(chainId: string): boolean {
    return Boolean(this.networkChainIdMap[chainId]);
  }

  public hasNetworkByShortCoinType(shortSlip44: string): boolean {
    return Boolean(this.networkShortCoinTypeMap[shortSlip44]);
  }

  public getNetworkByNetworkId(networkId: string): MesonNetwork {

    if (!this.networkIdMap[networkId]) {
      throw new Error(`Network id = '${networkId}' not found`);
    }

    return this.networkIdMap[networkId];
  }

  public getNetworkFromShortCoinType(shortCoinType: string): MesonNetwork {

    if (!this.networkShortCoinTypeMap[shortCoinType]) {
      throw new Error(`Network shortCoinType = '${shortCoinType}' not found`);
    }

    return this.networkShortCoinTypeMap[shortCoinType];
  }

  public getNetworkFromChainId(chainId: string): MesonNetwork {

    if (!this.networkChainIdMap[chainId]) {
      throw new Error(`Network chainId = '${chainId}' not found`);
    }

    return this.networkChainIdMap[chainId];
  }

  // endregion

  private initNetworks(data: IMesonNetworkData[]) {

    this.networks = [];
    this.networkIdMap = {};
    this.networkShortCoinTypeMap = {};
    this.networkChainIdMap = {};

    data.forEach(config => {

      const network = MesonNetwork.create(config);

      this.networkIdMap[network.networkId] = network;
      this.networkShortCoinTypeMap[network.shortSlip44] = network;
      this.networkChainIdMap[network.chainId] = network;
      this.networks.push(network);
    });
  }
}

export const mesonBase = new MesonBaseManager([]);
