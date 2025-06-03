/**
 * @file MesonPresetsManager
 */
import ERC20Abi from '../../abis/ERC20Abi.json';
import MesonAbi from '../../abis/MesonAbi.json';
import Mainnets from '../../networks/mainnets.json';

import Testnets from '../../networks/testnets.json';
import V0Mainnets from '../../networks/v0/mainnets.json';
import V0Testnets from '../../networks/v0/mainnets.json';
import * as CONSTANTS from '../const';

import {
  ContractInterface,
  IMesonNetworkData,
  IMesonNetworkDataWithPartner,
  IMesonPresets,
  IMesonTokenData
} from '../types';

import {
  formatBalance,
  formatSaltHeader,
  fromSwapValue,
  getIconFromToken,
  getSwapId,
  getTokenCategory,
  getTokenType,
  getTokenTypeFromCategory,
  initiatorFromAddress,
  isAddressFormat,
  isCoreTokenIndex,
  parseSaltHeader,
  timeout,
  timer,
  toSwapValue
} from '../utils';
import {MesonPresets} from './MesonPresets';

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


export class MesonBaseManager {

  // region Public Properties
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

  public readonly formatSaltHeader = formatSaltHeader;

  public readonly parseSaltHeader = parseSaltHeader;

  public readonly isCoreTokenIndex = isCoreTokenIndex;

  public readonly timer = timer;

  public readonly timeout = timeout;

  // endregion Public Properties

  public useNetworks(config: IMesonBaseOptions): IMesonPresets;
  public useNetworks(networks?: IMesonNetworkData[], useTestnet?: boolean): IMesonPresets;
  public useNetworks(config: IMesonBaseOptions | IMesonNetworkData[] = [], useTestnet?: boolean): IMesonPresets {

    if (Array.isArray(config)) {
      return MesonPresets.create(config, useTestnet);
    }

    return MesonPresets.create(matchNetworks(config), config.useTestnet);
  }
}

export const meson = new MesonBaseManager();
