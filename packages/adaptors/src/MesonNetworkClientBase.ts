/**
 * @file MesonNetworkClientBase
 */
import { IMesonNetwork, MesonAddressFormat } from '@mesonfi/base'
import { IMesonAdaptorBlockInfo, MesonData } from './types'
import { BigNumber } from 'ethers'

const __SUPER__ = Symbol('__SUPER__')

export abstract class MesonNetworkClientBase<T extends MesonAddressFormat> {

  public readonly addressFormat: T

  public readonly networkId: string

  public readonly configUrl: string

  protected constructor (url: string, network: IMesonNetwork) {
    this.addressFormat = network.addressFormat as T
    this.networkId = network.id
    this.configUrl = url
  }

  public abstract get nodeUrl (): string

  public abstract getBlockInfo(): Promise<IMesonAdaptorBlockInfo>

  public abstract getBlockNumber(): Promise<number>

  // public abstract getGasPrice(): Promise<BigNumber>

  public abstract getBalance(addr: string): Promise<BigNumber>

  // public abstract getCode(addr: string): Promise<string>
  //
  // public abstract getLogs(filter: MesonData): Promise<MesonData>
  //
  // public abstract send(method: string, params: MesonData[]): Promise<MesonData>

  // public abstract waitForTransaction(hash: string, confirmations?: number, timeout?: number): Promise<WrappedTransaction>

  protected inherit<T extends new (...args: MesonData[]) => MesonData>(Constructor: T, args: ConstructorParameters<T>): MesonData {

    const origin = Object.getPrototypeOf(this)
    const instance = new Constructor(...args)
    const base = Object.getPrototypeOf(instance)
    const target = {}

    Object.defineProperty(target, 'callSuper', {
      configurable: false,
      enumerable: false,
      writable: false,
      value: this.callSuper.bind(instance),
    })

    Object.defineProperties(target, Object.getOwnPropertyDescriptors(origin))
    Object.defineProperty(target, 'constructor', {
      configurable: true,
      enumerable: false,
      writable: false,
      value: Constructor,
    })
    Object.setPrototypeOf(target, base)
    Object.setPrototypeOf(instance, target)

    Object.assign(instance, this)
    Object.defineProperty(instance, __SUPER__, {
      enumerable: false,
      configurable: false,
      writable: false,
      value: base,
    })

    return instance
  }

  protected callSuper (method: string, ...args: MesonData[]): MesonData {
    return this[__SUPER__][method].apply(this, args)
  }
}
