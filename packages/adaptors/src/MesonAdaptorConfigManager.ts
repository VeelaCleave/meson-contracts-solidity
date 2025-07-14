/**
 * @file MesonAdaptorManager
 */

import type { MesonAddressFormat } from '@mesonfi/base'

import { IMesonAdaptorConfig, WebSocketConstructor } from './types'

export class MesonAdaptorConfigManager {

  private readonly adaptorConfigs: Partial<Record<MesonAddressFormat, IMesonAdaptorConfig>> = {}

  private WebSocketConstructor: WebSocketConstructor | null = null

  public registerWebSocketConstructor (WebSocketConstructor: WebSocketConstructor): void {

    if (this.WebSocketConstructor) {
      throw new Error('WebSocketConstructor already registered')
    }

    this.WebSocketConstructor = WebSocketConstructor
  }

  public registerAdaptorConfig<T extends MesonAddressFormat> (addressFormat: T, adaptor: IMesonAdaptorConfig<T>): void {

    if (this.adaptorConfigs[addressFormat]) {
      throw new Error(`Adaptor for address format ${addressFormat} already registered`)
    }

    this.adaptorConfigs[addressFormat] = adaptor
  }

  public getAdaptorConfig<T extends MesonAddressFormat> (addressFormat: MesonAddressFormat): IMesonAdaptorConfig<T> {

    if (!this.adaptorConfigs[addressFormat]) {
      throw new Error(`Adaptor for address format ${addressFormat} not registered`)
    }

    return this.adaptorConfigs[addressFormat] as IMesonAdaptorConfig<T>
  }

  public getWebSocketConstructor (): WebSocketConstructor | null {
    return this.WebSocketConstructor
  }
}

export const adaptorConfigs = new MesonAdaptorConfigManager()
