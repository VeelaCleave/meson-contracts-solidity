/**
 * @file RpcMonitor
 */
import {
  meson,
  MesonNetworkStatus,
  IMesonPresets,
} from '@mesonfi/base'
import { adaptors } from '@mesonfi/adaptors'
import { MesonRpcStatusCache } from './MesonRpcStatusCache'
import { IMesonRpcs } from './types'

export interface MesonRpcMonitorOptions {
  getRpcURLs: () => Record<string, string[]>
  presets: IMesonPresets
}

export class MesonRpcMonitor extends MesonRpcStatusCache implements IMesonRpcs {

  protected getRpcURLs: () => Record<string, string[]>
  protected presets: IMesonPresets

  constructor (options: MesonRpcMonitorOptions) {
    super()
    this.getRpcURLs = options.getRpcURLs
    this.presets = options.presets
  }

  // internal methods, use for meson and free
  public setAllRpcStatus (map: Record<string, MesonNetworkStatus[]>): void {
    for (const [networkId, data] of Object.entries(map)) {
      this.update(networkId, data)
    }

    this.setReady()
  }

  public async refreshAllRpcStatus (): Promise<void> {
    try {
      this.setAllRpcStatus(await this.fetchRpcs())
    } catch (err) {
      console.error(err)
    }
  }

  public async fetchRpcs (): Promise<Record<string, MesonNetworkStatus[]>> {
    const map = this.getRpcURLs()

    const tasks = Object.keys(map)
      .filter(item => this.presets.hasNetwork(item))
      .map(async networkId => {
        const network = this.presets.getNetworkByNetworkId(networkId)
        const urls = map[networkId] || []

        if (!map[networkId].length) {
          urls.push(network.url)
        }

        const status = await Promise.all(urls.map(async url => {
          return this.getStatus(networkId, url)
        }))

        return [networkId, status] as const
      }).flat(1)

    return Object.fromEntries(await Promise.all(tasks))
  }

  protected async getStatus (networkId: string, url: string): Promise<MesonNetworkStatus> {

    const network = this.presets.getNetworkByNetworkId(networkId)
    const { NetworkClient } = adaptors.getAdaptorConfig(network.addressFormat)
    const networkClient = new NetworkClient(url, network, adaptors.getWebSocketConstructor())

    try {

      const startTime = Date.now()
      const block = await networkClient.getBlockInfo()
      const endTime = Date.now()
      const gasPrice = await networkClient.getGasPrice()

      return {
        url,
        networkId: networkClient.networkId,
        addressFormat: networkClient.addressFormat,
        healthy: true,
        latency: endTime - startTime,
        ...block,
        gasPrice: gasPrice.toString(),
      }
    } catch (error) {
      return {
        url,
        networkId: networkClient.networkId,
        addressFormat: networkClient.addressFormat,
        healthy: false,
        error: meson.getErrorMessage(error),
      }
    }
  }
}
