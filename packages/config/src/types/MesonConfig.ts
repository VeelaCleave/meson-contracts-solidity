/**
 * @file MesonConfig
 */

import { IMesonNetwork } from './MesonNetwork';

export interface IMesonConfig {

    readonly useTestNet: boolean;

    getNetworks(): IMesonNetwork[];

    hasNetwork(networkId: string): boolean;

    hasNetworkByChain(chainId: string): boolean;

    hasNetworkByShortCoinType(shortSlip44: string): boolean;

    getNetworkByNetworkId(networkId: string): IMesonNetwork;

    getNetworkFromShortCoinType(shortCoinType: string): IMesonNetwork;

    getNetworkFromChainId(chainId: string): IMesonNetwork;
}
