/**
 * @file MesonAdaptorManager
 */
import { BigNumber } from '@ethersproject/bignumber'

import { adaptors, IMesonFailoverNetworkClient, WithProvider } from '@mesonfi/adaptors'
import { ERC20Contract, IMesonBalance, IMesonNetwork, meson, MesonAddressFormat, MesonContract } from '@mesonfi/base'
import { CallOverrides, utils, type Wallet } from 'ethers'
import {
  IMesonClients,
  IMesonClient,
  IMesonTokenWithAddress,
} from './types'
import { SignedSwapRequestData } from './MesonSigner'

export class MesonClient<T extends MesonAddressFormat = MesonAddressFormat> implements IMesonClient<T> {

  public readonly mesonInstance: WithProvider<MesonContract, T>
  public readonly provider: IMesonFailoverNetworkClient<T>

  public declare readonly network: IMesonNetwork
  public declare readonly networkId: string
  public declare readonly addressFormat: T

  #clients: IMesonClients
  #tokens: IMesonTokenWithAddress[] = []

  constructor (clients: IMesonClients, instance: WithProvider<MesonContract, T>, network: IMesonNetwork) {

    this.#clients = clients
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
    return this.#clients.getERC20Instance(tokenAddr, this.networkId)
  }

  public async ownerOfPool (poolIndex: number, ...overrides: [CallOverrides?]) {
    return this.formatAddress(await this.mesonInstance.ownerOfPool(poolIndex, ...overrides))
  }

  public async getAllowance (addr: string, tokenIndex: number) {

    if (meson.isCoreTokenIndex(tokenIndex)) {
      return meson.formatBalance(BigNumber.from(2).pow(128).sub(1))
    }

    const tokenAddr = await this.#asyncGetTokenAddr(tokenIndex, { from: addr })
    const tokenContract = this.getTokenContract(tokenAddr)
    const rawValue = await tokenContract.allowance(addr, this.address, { from: addr })
    const decimals = await tokenContract.decimals({ from: addr })
    return meson.formatBalance(rawValue, decimals)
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

    const { formatAddress } = adaptors.getAdaptorConfig(this.addressFormat)

    return formatAddress(addr)
  }

  async postSwap (encoded: string, initiator: string, poolIndex: number, overrides?: CallOverrides, populate?: boolean) {

    const opt: CallOverrides = { ...overrides }
    const swap = meson.Swap.decode(encoded)

    if (meson.isCoreTokenIndex(swap.inToken)) {
      opt.value = BigNumber.from(swap.amount).mul(10 ** (this.coreDecimals - 6))
    }

    if (populate) {
      return this.mesonInstance.populateTransaction?.postSwap(
        encoded,
        initiator,
        poolIndex,
        opt,
      )
    }

    return this.mesonInstance.postSwap(
      encoded,
      initiator,
      poolIndex,
      opt,
    )
  }

  async poolOfAuthorizedAddr (addr: string, ...overrides: [CallOverrides?]) {
    return await this.mesonInstance.poolOfAuthorizedAddr(addr, ...overrides)
  }

  async getSignerAddress (): Promise<string> {
    const signer = this.mesonInstance.signer as Wallet
    const address = signer.address || await signer.getAddress()
    return this.formatAddress(address)
  }

  async postSwapWithSignature (signedRequest: SignedSwapRequestData, poolIndex?: number, ...overrides: [CallOverrides?]) {

    if (typeof poolIndex === 'undefined') {
      const signer = await this.getSignerAddress()
      poolIndex = await this.poolOfAuthorizedAddr(signer)
      if (!poolIndex) {
        throw new Error(`Address ${signer} not registered. Please call depositAndRegister first.`)
      }
    }

    const sig = utils.splitSignature(signedRequest.signature)

    return this.mesonInstance.postSwapWithSignature(
      signedRequest.encoded,
      sig.r,
      sig.yParityAndS,
      signedRequest.initiator,
      poolIndex,
      ...overrides,
    )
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
