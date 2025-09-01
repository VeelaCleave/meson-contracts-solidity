/**
 * @file node
 */

import { IMesonPresets, IMesonRpcs, IMesonBaseOptions, meson } from '@mesonfi/base'
import { MesonAdaptorManager } from './MesonAdaptorManager'
import { MesonRpcMonitor } from './MesonRpcMonitor'
import { IMesonAdaptors } from './types'
import { adaptorConfigs } from './MesonAdaptorConfigManager'
import { MesonSigner } from './MesonSigner'

import * as aptos from './aptos'
import * as bitcoin from './bitcoin'
import * as ckb from './ckb'
import * as ethers from './ethers'
import * as solana from './solana'
import * as starknet from './starknet'
import * as sui from './sui'
import * as tron from './tron'
import * as ton from './ton'

adaptorConfigs.registerAdaptorConfig('aptos', aptos)
adaptorConfigs.registerAdaptorConfig('bitcoin', bitcoin)
adaptorConfigs.registerAdaptorConfig('ckb', ckb)
adaptorConfigs.registerAdaptorConfig('ethers', ethers)
adaptorConfigs.registerAdaptorConfig('solana', solana)
adaptorConfigs.registerAdaptorConfig('starknet', starknet)
adaptorConfigs.registerAdaptorConfig('sui', sui)
adaptorConfigs.registerAdaptorConfig('tron', tron)
adaptorConfigs.registerAdaptorConfig('ton', ton)

export interface IMesonAdaptorNodeOptions extends IMesonBaseOptions {
  rpcManagerURL?: string
  getRpcURLs?: () => Record<string, string[]>
  failoverTimeout?: number
  autoInit?: boolean
}

export interface IMesonNode {
  readonly rpcs: IMesonRpcs
  readonly presets: IMesonPresets
  readonly adaptors: IMesonAdaptors
  readonly loader?: IMesonRpcs
}

export class MesonNode implements IMesonNode {

  public readonly rpcs: MesonRpcMonitor

  public readonly presets: IMesonPresets

  public readonly adaptors: IMesonAdaptors

  public readonly signer: MesonSigner

  public readonly loader?: IMesonRpcs

  constructor (options: IMesonAdaptorNodeOptions) {

    const {
      rpcManagerURL,
      getRpcURLs,
      failoverTimeout,
      autoInit,
      ...mesonOptions
    } = options

    const presets = this.presets = meson.useNetworks(mesonOptions)
    const adaptors = this.adaptors = new MesonAdaptorManager()
    this.signer = new MesonSigner(adaptors, presets)

    const [rpcs, loader] = this.initRpcs(getRpcURLs, rpcManagerURL)

    this.rpcs = rpcs
    this.loader = loader

    adaptors.init({
      presets,
      failoverTimeout: failoverTimeout || 15000,
      getNetworkUrls: networkId => {

        if (rpcs.isReady) {
          return rpcs.getHealthyRpcStatus(networkId).map(item => item.url)
        }

        if (loader && loader.isReady) {
          return loader.getHealthyRpcStatus(networkId).map(item => item.url)
        }

        return []
      },
    })

    if (autoInit) {
      this.init().catch((e) => {
        console.error('Failed to initialize MesonNode:', e)
      })
    }
  }

  public async init (): Promise<void> {

    try {

      if (!this.loader) {
        await this.rpcs.refreshAllRpcStatus()
        return
      }

      await this.loader.refreshAllRpcStatus()
      const status = this.loader.getAllHealthyRpcStatus()
      this.rpcs.setAllRpcStatus(status)
      await this.rpcs.refreshAllRpcStatus()
    } catch (e) {
      console.error('Failed to refresh RPC status:', e)
    }
  }

  public isRpcStatusReady (): boolean {
    return this.rpcs.isReady
  }

  public refreshAllRpcStatus (): Promise<void> {
    return this.rpcs.refreshAllRpcStatus()
  }

  public waitForRpcStatusReady (): Promise<void> {
    return this.rpcs.waitForReady()
  }

  private initRpcs (getRpcURLs?: () => Record<string, string[]>, rpcManagerURL?: string): [MesonRpcMonitor, IMesonRpcs?] {

    if (getRpcURLs) {
      return [
        new MesonRpcMonitor({
          getRpcURLs,
          presets: this.presets,
          adaptors: this.adaptors,
        }),
      ]
    }

    if (rpcManagerURL) {

      const loader = new meson.Rpcs(rpcManagerURL)

      return [
        new MesonRpcMonitor({
          getRpcURLs: () => {

            const status = loader.getAllHealthyRpcStatus()

            return Object.fromEntries(Object.entries(status).map(([networkId, data]) => {
              return [networkId, data.map(status => status.url)]
            }))
          },
          presets: this.presets,
          adaptors: this.adaptors,
        }),
        loader,
      ]
    }

    throw new Error('Either rpcManagerURL or getRpcURLs must be provided')
  }
}

export const useMesonNode = (options: IMesonAdaptorNodeOptions): MesonNode => {
  return new MesonNode(options)
}
