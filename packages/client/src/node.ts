/**
 * @file node
 */

import { IMesonPresets, IMesonBaseOptions, meson } from '@mesonfi/base'
import { rpcs, IMesonRpcs } from '@mesonfi/rpc'
import { MesonClientManager } from './MesonClientManager'
import { IMesonClients } from './types'
import { MesonSigner } from './MesonSigner'

export interface IMesonAdaptorNodeOptions extends IMesonBaseOptions {
  rpcManagerURL?: string
  getRpcURLs?: () => Record<string, string[]>
  failoverTimeout?: number
  autoInit?: boolean
}

export class MesonNode {

  public readonly rpcs: rpcs.Monitor

  public readonly presets: IMesonPresets

  public readonly clients: IMesonClients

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
    const clients = this.clients = new MesonClientManager()
    this.signer = new MesonSigner(clients, presets)

    const [rpcs, loader] = this.initRpcs(getRpcURLs, rpcManagerURL)

    this.rpcs = rpcs
    this.loader = loader
    this.init = this.init.bind(this)
    this.refreshAllRpcStatus = this.refreshAllRpcStatus.bind(this)
    this.isRpcStatusReady = this.isRpcStatusReady.bind(this)
    this.waitForRpcStatusReady = this.waitForRpcStatusReady.bind(this)

    clients.init({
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

  private initRpcs (getRpcURLs?: () => Record<string, string[]>, rpcManagerURL?: string): [rpcs.Monitor, IMesonRpcs?] {

    if (getRpcURLs) {
      return [
        new rpcs.Monitor({
          getRpcURLs,
          presets: this.presets,
        }),
      ]
    }

    if (rpcManagerURL) {

      const loader = new rpcs.Rpcs(rpcManagerURL)

      return [
        new rpcs.Monitor({
          getRpcURLs: () => {

            const status = loader.getAllHealthyRpcStatus()

            return Object.fromEntries(Object.entries(status).map(([networkId, data]) => {
              return [networkId, data.map(status => status.url)]
            }))
          },
          presets: this.presets,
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
