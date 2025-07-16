/**
 * @file MesonAdaptorManager
 */
import { BigNumber } from '@ethersproject/bignumber'
import { ERC20Contract, IMesonBalance, IMesonNetwork, meson, MesonAddressFormat, MesonContract } from '@mesonfi/base'
import type { CallOverrides } from 'ethers'
import { adaptorConfigs } from './MesonAdaptorConfigManager'
import {
  IMesonAdaptorManager,
  IMesonClient,
  IMesonFailoverNetworkClient,
  IMesonTokenWithAddress,
  WithProvider,
} from './types'

export class MesonClient<T extends MesonAddressFormat = MesonAddressFormat> implements IMesonClient<T> {

  public readonly mesonInstance: WithProvider<MesonContract, T>
  public readonly provider: IMesonFailoverNetworkClient<T>

  public declare readonly network: IMesonNetwork
  public declare readonly networkId: string
  public declare readonly addressFormat: T

  #adaptor: IMesonAdaptorManager
  #tokens: IMesonTokenWithAddress[] = []

  constructor (adaptor: IMesonAdaptorManager, instance: WithProvider<MesonContract, T>, network: IMesonNetwork) {

    this.#adaptor = adaptor
    this.mesonInstance = instance
    this.provider = instance.provider

    Object.assign(this, {
      addressFormat: network.addressFormat,
      networkId: network.id,
      network,
    })
  }

  public get address (): string {
    return this.formatAddress(this.mesonInstance.address)
  }

  public get coreDecimals () {
    switch (this.addressFormat) {
      case 'aptos':
      case 'bitcoin':
      case 'ckb':
        return 8
      case 'sui':
      case 'solana':
        return 9
      case 'tron':
        return 6
      default:
        return 18
    }
  }

  public async ready (overrides: CallOverrides = {}): Promise<IMesonTokenWithAddress[]> {

    if (!this.#tokens.length) {

      const { tokens, indexes } = await this.mesonInstance.getSupportedTokens({
        from: this.network.mesonAddress,
        ...overrides,
      })

      this.#tokens = tokens.map((addr, i) => ({
        tokenIndex: indexes[i],
        addr: this.formatAddress(addr),
      }))
    }

    return this.#tokens
  }

  public async serviceFeeCollected (tokenIndex: number, overrides: CallOverrides = {}): Promise<IMesonBalance> {

    const rawValue = await this.mesonInstance.serviceFeeCollected(tokenIndex, {
      from: this.network.mesonAddress,
      ...overrides,
    })

    return meson.formatBalance(rawValue, 6)
  }

  public async getTokenBalance (addr: string, tokenIndex: number): Promise<IMesonBalance> {

    if (meson.isCoreTokenIndex(tokenIndex)) {
      const rawValue = await this.getBalance(addr)
      return meson.formatBalance(rawValue, this.coreDecimals)
    }
    const tokenAddr = await this.#asyncGetTokenAddr(tokenIndex, { from: addr })
    const tokenContract = this.getTokenContract(tokenAddr)
    const rawValue = await tokenContract.balanceOf(addr, { from: addr })
    const decimals = await tokenContract.decimals({ from: addr })
    return meson.formatBalance(rawValue, decimals)
  }

  public getTokenContract (tokenAddr: string): WithProvider<ERC20Contract> {
    return this.#adaptor.getERC20Instance(tokenAddr, this.networkId)
  }

  public async getBalance (addr: string): Promise<BigNumber> {
    return await this.provider.getBalance(this.formatAddress(addr))
  }

  public async getBalanceInPool (owner: string, tokenIndex: number): Promise<IMesonBalance> {
    const tokenAddr = await this.#asyncGetTokenAddr(tokenIndex, { from: owner })
    const rawValue = await this.mesonInstance.poolTokenBalance(tokenAddr, owner, { from: owner })
    return meson.formatBalance(rawValue, 6)
  }

  public formatAddress (addr: string): string {

    if (meson.CONSTANTS.ADDRESS_ONE === addr) {
      return addr
    }

    const { formatAddress } = adaptorConfigs.getAdaptorConfig(this.addressFormat)

    return formatAddress(addr)
  }

  async #asyncGetTokenAddr (tokenIndex: number, overrides?: CallOverrides) {

    await this.ready(overrides)

    const token = this.#tokens.find(t => t.tokenIndex === tokenIndex)

    if (!token) {
      throw new Error(`No token for index ${tokenIndex}`)
    }

    return token.addr
  }
}
