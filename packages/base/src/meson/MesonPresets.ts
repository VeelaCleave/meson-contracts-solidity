/**
 * @file MesonPresets
 */

import {
  IMesonNetworkData,
  IMesonPresets,
} from '../types'

import { MesonNetwork } from './MesonNetwork'

export class MesonPresets implements IMesonPresets {

  public static create (networks: IMesonNetworkData[], useTestnet = false): MesonPresets {
    return new MesonPresets(networks, useTestnet)
  }

  protected isTestnet = false

  protected networks: MesonNetwork[] = []

  protected networkIdMap: Record<string, MesonNetwork> = {}

  protected networkShortCoinTypeMap: Record<string, MesonNetwork> = {}

  protected networkChainIdMap: Record<string, MesonNetwork> = {}

  protected constructor (networks: IMesonNetworkData[], useTestnet = false) {
    this.initNetworks(networks, useTestnet)
  }

  public initNetworks (data: IMesonNetworkData[], useTestnet = false) {

    this.isTestnet = useTestnet
    this.networks = []
    this.networkIdMap = {}
    this.networkShortCoinTypeMap = {}
    this.networkChainIdMap = {}

    data.forEach(config => {
      const network = MesonNetwork.create(config)

      this.networkIdMap[network.networkId] = network
      this.networkShortCoinTypeMap[network.shortSlip44] = network
      this.networkChainIdMap[network.chainId] = network
      this.networks.push(network)
    })
  }

  // region Public Methods

  public get useTestnet (): boolean {
    return this.isTestnet
  }

  public getNetworks (): MesonNetwork[] {
    return this.networks
  }

  public hasNetwork (networkId: string): boolean {
    return Boolean(this.networkIdMap[networkId])
  }

  public hasNetworkByChain (chainId: string): boolean {
    return Boolean(this.networkChainIdMap[chainId])
  }

  public hasNetworkByShortCoinType (shortSlip44: string): boolean {
    return Boolean(this.networkShortCoinTypeMap[shortSlip44])
  }

  public getNetworkByNetworkId (networkId: string): MesonNetwork {
    if (!this.networkIdMap[networkId]) {
      throw new Error(`Network id = '${networkId}' not found`)
    }

    return this.networkIdMap[networkId]
  }

  public getNetworkFromShortCoinType (shortCoinType: string): MesonNetwork {
    if (!this.networkShortCoinTypeMap[shortCoinType]) {
      throw new Error(`Network shortCoinType = '${shortCoinType}' not found`)
    }

    return this.networkShortCoinTypeMap[shortCoinType]
  }

  public getNetworkFromChainId (chainId: string): MesonNetwork {
    if (!this.networkChainIdMap[chainId]) {
      throw new Error(`Network chainId = '${chainId}' not found`)
    }

    return this.networkChainIdMap[chainId]
  }

  // endregion
}
