/**
 * @file RpcMonitor
 */
import {
  meson,
  IMesonRpcs,
  MesonNetworkStatus,
  IMesonPresets,
  MesonAddressFormat,
} from '@mesonfi/base'
import { IMesonAdaptorManager } from './types'

export interface MesonRpcMonitorOptions {
  getRpcURLs: () => Record<string, string[]>
  presets: IMesonPresets
  adaptors: IMesonAdaptorManager
}

export class MesonRpcMonitor extends meson.RpcStatusCache implements IMesonRpcs {

  protected getRpcURLs: () => Record<string, string[]>
  protected presets: IMesonPresets
  protected adaptors: IMesonAdaptorManager

  constructor (options: MesonRpcMonitorOptions) {
    super()
    this.getRpcURLs = options.getRpcURLs
    this.presets = options.presets
    this.adaptors = options.adaptors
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

  protected async getStatus<T extends MesonAddressFormat> (networkId: string, url: string): Promise<MesonNetworkStatus> {

    const networkClient = this.adaptors.getNetworkClient<T>(networkId, url)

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
