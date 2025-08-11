/**
 * @file MesonAdaptorManager
 */
import {
  meson,
  IMesonPresets,
  IMesonRpcs,
  MesonAddressFormat,
  MesonContract,
  ERC20Contract,
} from '@mesonfi/base'
import { MesonClient } from './MesonClient'
import { MesonSigner } from './MesonSigner'
import {
  IMesonNetworkClient,
  IMesonWallet,
  IMesonWalletWithExtension,
  MesonData,
  IMesonAdaptors,
  IMesonFailoverNetworkClient,
  WithProvider,
  IMesonClient,
} from './types'
import { adaptorConfigs } from './MesonAdaptorConfigManager'

import { MesonRpcMonitor } from './MesonRpcMonitor'

export interface MesonAdaptorManagerOptions {
  rpcs: IMesonRpcs
  presets: IMesonPresets
  failoverTimeout?: number
}

export class MesonAdaptorManager implements IMesonAdaptors {

  public declare rpcs: IMesonRpcs

  public declare presets: IMesonPresets

  public readonly signer = new MesonSigner(this)

  private readonly clientMap: Record<string, IMesonClient> = {}

  private readonly networkClientMap: Record<string, Record<string, IMesonNetworkClient>> = {}

  private readonly failoverMap: Record<string, IMesonFailoverNetworkClient> = {}

  private declare timeout: number

  public init (options: MesonAdaptorManagerOptions) {

    const { rpcs, presets, failoverTimeout } = options

    this.timeout = failoverTimeout || 3000
    this.presets = presets
    this.rpcs = rpcs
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

  public isAddress (addressFormat: MesonAddressFormat, address: string): boolean {

    const adaptor = adaptorConfigs.getAdaptorConfig(addressFormat)

    if (!adaptor) {
      throw new Error(`Adaptor for ${addressFormat} not found`)
    }

    return adaptor.isAddress(address)
  }

  public formatAddress (addressFormat: MesonAddressFormat, address: string): string {

    const adaptor = adaptorConfigs.getAdaptorConfig(addressFormat)

    if (!adaptor) {
      throw new Error(`Adaptor for ${addressFormat} not found`)
    }

    return adaptor.formatAddress(address)
  }

  public clipRecipient (addressFormat: MesonAddressFormat, recipient: string): string {

    const adaptor = adaptorConfigs.getAdaptorConfig(addressFormat)

    if (!adaptor) {
      throw new Error(`Adaptor for ${addressFormat} not found`)
    }

    return adaptor.clipRecipient(recipient)
  }

  public getFailoverNetworkClient<T extends MesonAddressFormat = MesonAddressFormat> (networkId: string, force = false): IMesonFailoverNetworkClient<T> {

    if (this.failoverMap[networkId] && !force) {
      return this.failoverMap[networkId] as IMesonFailoverNetworkClient<T>
    }

    const res: IMesonFailoverNetworkClient<T> = new Proxy({} as MesonData, {
      get: (_, p) => {

        const urls = this.rpcs.getHealthyRpcStatus(networkId).map(item => item.url)

        if (!urls.length) {
          const network = this.presets.getNetworkByNetworkId(networkId)
          urls.push(network.url)
        }

        if (p === 'sendTransaction') {
          return (...args: MesonData[]) => {
            return Promise.any(urls.map(url => {
              const client = this.getCachedNetworkClient<T>(networkId, url)
              return client[p](...args)
            }))
          }
        }

        const current = meson.getRandom(urls, true)
        const client = this.getCachedNetworkClient<T>(networkId, current)

        if (typeof client[p] !== 'function') {
          return client[p]
        }

        return (...args: MesonData[]) => {

          const result = client[p](...args)

          if (!result.then) {
            return result
          }

          const errors = []

          const run = async () => {
            try {
              return await meson.timeout(result, this.timeout)
            } catch (e) {
              errors.push(e)
            }

            while (urls.length) {
              const current = meson.getRandom(urls, true)
              const client = this.getCachedNetworkClient<T>(networkId, current)

              try {
                return await meson.timeout(client[p](...args), this.timeout)
              } catch (e) {
                errors.push(e)
              }
            }

            throw new AggregateError(errors, 'All failed')
          }

          return run()
        }
      },
    })

    if (!force) {
      this.failoverMap[networkId] = res
    }

    return res
  }

  public getNetworkClient<T extends MesonAddressFormat = MesonAddressFormat> (networkId: string, url?: string): IMesonNetworkClient<T> {

    if (url != null) {
      return this.getCachedNetworkClient(networkId, url)
    }

    if (this.isRpcStatusReady()) {

      const urls = this.rpcs.getHealthyRpcStatus(networkId).map(item => item.url)

      if (!urls.length) {
        const network = this.presets.getNetworkByNetworkId(networkId)
        urls.push(network.url)
      }

      return this.getCachedNetworkClient(networkId, meson.getRandom(urls))
    }

    const network = this.presets.getNetworkByNetworkId(networkId)

    return this.getCachedNetworkClient(networkId, network.url)
  }

  public getWalletByPrivateKey<T extends MesonAddressFormat = MesonAddressFormat> (privateKey: string, networkId: string): IMesonWallet<T> {

    const network = this.presets.getNetworkByNetworkId(networkId)
    const { Wallet } = adaptorConfigs.getAdaptorConfig<T>(network.addressFormat)

    return Wallet.fromPrivateKey(privateKey, this.getFailoverNetworkClient<T>(networkId))
  }

  public getWalletFromExtension<T extends MesonAddressFormat = MesonAddressFormat> (ext: MesonData, networkId: string): IMesonWalletWithExtension<T> {

    const network = this.presets.getNetworkByNetworkId(networkId)
    const { Wallet } = adaptorConfigs.getAdaptorConfig<T>(network.addressFormat)

    return Wallet.fromExtension(ext, this.getFailoverNetworkClient<T>(networkId))
  }

  public getMesonInstance<T extends MesonAddressFormat = MesonAddressFormat> (networkId: string): WithProvider<MesonContract, T> {

    const network = this.presets.getNetworkByNetworkId(networkId)
    const { getMesonInstance } = adaptorConfigs.getAdaptorConfig<T>(network.addressFormat)

    return getMesonInstance(network.mesonAddress, this.getFailoverNetworkClient<T>(networkId))
  }

  public getERC20Instance<T extends MesonAddressFormat = MesonAddressFormat> (tokenAddr: string, networkId: string): WithProvider<ERC20Contract, T> {

    const network = this.presets.getNetworkByNetworkId(networkId)
    const { getERC20Instance } = adaptorConfigs.getAdaptorConfig<T>(network.addressFormat)

    return getERC20Instance(tokenAddr, this.getFailoverNetworkClient<T>(networkId))
  }

  public getMesonClient<T extends MesonAddressFormat = MesonAddressFormat> (networkId: string): IMesonClient<T> {

    if (this.clientMap[networkId]) {
      return this.clientMap[networkId] as IMesonClient<T>
    }

    const network = this.presets.getNetworkByNetworkId(networkId)
    const contract = this.getMesonInstance<T>(networkId)
    const client = new MesonClient<T>(this, contract, network)

    this.clientMap[networkId] = client
    return client
  }

  public getMesonInstanceByWallet<T extends MesonAddressFormat = MesonAddressFormat> (wallet: IMesonWallet<T> | IMesonWalletWithExtension<T>): WithProvider<MesonContract, T> {

    const networkId = wallet.networkClient.networkId
    const network = this.presets.getNetworkByNetworkId(networkId)
    const { getMesonInstance } = adaptorConfigs.getAdaptorConfig<T>(network.addressFormat)

    return getMesonInstance(network.mesonAddress, wallet)
  }

  public getERC20InstanceByWallet<T extends MesonAddressFormat = MesonAddressFormat> (address: string, wallet: IMesonWallet<T> | IMesonWalletWithExtension<T>): WithProvider<ERC20Contract, T> {

    const networkId = wallet.networkClient.networkId
    const network = this.presets.getNetworkByNetworkId(networkId)
    const { getERC20Instance } = adaptorConfigs.getAdaptorConfig<T>(network.addressFormat)

    return getERC20Instance(address, wallet)
  }

  public getMesonClientByWallet<T extends MesonAddressFormat = MesonAddressFormat> (wallet: IMesonWallet<T> | IMesonWalletWithExtension<T>): IMesonClient<T> {

    const networkId = wallet.networkClient.networkId
    const network = this.presets.getNetworkByNetworkId(networkId)

    return new MesonClient<T>(this, this.getMesonInstanceByWallet(wallet), network)
  }

  private getCachedNetworkClient<T extends MesonAddressFormat = MesonAddressFormat> (networkId: string, url: string): IMesonNetworkClient<T> {

    const network = this.presets.getNetworkByNetworkId(networkId)

    if (this.networkClientMap[network.addressFormat] && this.networkClientMap[network.addressFormat][url]) {
      return this.networkClientMap[network.addressFormat][url] as IMesonNetworkClient<T>
    }

    const { NetworkClient } = adaptorConfigs.getAdaptorConfig<T>(network.addressFormat)

    const client = new NetworkClient(url, network, adaptorConfigs.getWebSocketConstructor())

    if (!this.networkClientMap[network.addressFormat]) {
      this.networkClientMap[network.addressFormat] = {}
    }

    this.networkClientMap[network.addressFormat][url] = client

    return client
  }

  private initRpcMonitor (rpcs: MesonRpcMonitor, loader?: IMesonRpcs): void {

    if (!loader) {
      rpcs.refreshAllRpcStatus().catch(console.error)
      return
    }

    loader.refreshAllRpcStatus().then(() => {

      const status = loader.getAllHealthyRpcStatus()

      rpcs.setAllRpcStatus(status)
      return rpcs.refreshAllRpcStatus()
    })
  }
}
