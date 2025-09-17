/**
 * @file MesonNetwork
 */

import {
  IMesonNetwork,
  IMesonNetworkData,
  IMesonNetworkNativeCurrency,
  MesonAddressFormat,
} from '../types'

import { MesonToken } from './MesonToken'

export class MesonNetwork implements IMesonNetwork {

  public static create (data: IMesonNetworkData): MesonNetwork {
    return new MesonNetwork(data)
  }

  public readonly tokens: MesonToken[] = []

  protected readonly data: IMesonNetworkData

  protected readonly tokenMap: Record<string, MesonToken> = {}

  protected constructor (data: IMesonNetworkData) {
    this.data = data
    this.initTokens()
  }

  public get id () {
    return this.data.id
  }

  public get networkId () {
    return this.data.id
  }

  public get name () {
    return this.data.name
  }

  public get alias () {
    return this.data.alias
  }

  public get chainId () {
    return this.data.chainId
  }

  public get slip44 () {
    return this.data.slip44
  }

  public get shortSlip44 () {
    return this.data.shortSlip44
  }

  public get addressFormat (): MesonAddressFormat {
    return this.data.addressFormat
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

  public get url () {
    return this.data.url
  }

  public get disabled () {
    return this.data.disabled
  }

  public get mesonAddress () {
    return this.data.mesonAddress
  }

  public get explorer () {
    return this.data.explorer
  }

  public get nativeCurrency (): IMesonNetworkNativeCurrency | undefined {
    return this.data.nativeCurrency
  }

  public get metadata () {
    return this.data.metadata
  }

  public get extensions () {
    return this.data.extensions
  }

  public getData () {
    return this.data
  }

  public supportExtension (extensionType: string) {
    return this.extensions.includes(extensionType)
  }

  public getMesonAddressLink () {
    return `${this.explorer}/address/${this.mesonAddress}`
  }

  public hasToken (tokenIndex: number): boolean {
    return this.tokens.some(t => t.tokenIndex === tokenIndex)
  }

  public getTokenByTokenIndex (tokenIndex: number): MesonToken {
    return this.tokenMap[tokenIndex]
  }

  public getTokensByCategory (category: string): MesonToken[] {
    return this.tokens.filter(t => t.category === category.toLowerCase())
  }

  public getTokenByCategory (category: string): MesonToken | undefined {
    return this.getTokensByCategory(category)[0]
  }

  public getCoreToken (): MesonToken | undefined {
    return this.tokens.find(t => t.isCoreToken)
  }

  public getCoreSymbol (): string | undefined {
    return this.getCoreToken()?.symbol
  }

  protected initTokens () {
    this.data.tokens.forEach(tokenData => {
      const token = MesonToken.create(this, tokenData)
      this.tokenMap[token.tokenIndex] = token
      this.tokens.push(token)
    })
  }
}
