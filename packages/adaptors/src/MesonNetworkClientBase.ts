/**
 * @file MesonNetworkClientBase
 */
import { IMesonNetwork, MesonAddressFormat } from '@mesonfi/base'
import { MesonData } from './types'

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
