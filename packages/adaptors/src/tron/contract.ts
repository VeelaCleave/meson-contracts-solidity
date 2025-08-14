/**
 * @file contract
 */
import { utils } from 'ethers'

import TronWeb from 'tronweb'
import { IMesonTronFailoverNetworkClient } from './type'
import { TronWallet } from './wallet'

export class TronContract {

  readonly #contract

  public readonly wallet: TronWallet | null

  public readonly networkClient: IMesonTronFailoverNetworkClient

  constructor (address: string, abi, adaptor: TronWallet | IMesonTronFailoverNetworkClient) {
    this.wallet = (adaptor instanceof TronWallet) ? adaptor : null
    this.networkClient = (adaptor instanceof TronWallet) ? adaptor.networkClient : adaptor
    this.#contract = this.wallet
      ? this.wallet.tronWeb.contract(abi, address)
      : this.networkClient.contract(abi, address)

    Object.entries(this.#contract.methodInstances)
      .forEach(([name, { abi }]: [string, {abi: any}]) => {
        if (abi?.type === 'function') {
          if (['view', 'pure'].includes(abi.stateMutability)) {
            Object.defineProperty(this, name, {
              enumerable: true,
              value: (...args) => this._read(name, abi, args),
              writable: false,
            })
          } else {
            Object.defineProperty(this, name, {
              enumerable: true,
              value: (...args) => this._write(name, abi, args),
              writable: false,
            })
          }
        }
      })
  }

  get address () {
    return TronWeb.address.fromHex(this.#contract.address)
  }

  get provider () {
    return this.networkClient
  }

  get signer () {
    if (this.wallet) {
      return this.wallet
    }
    throw new Error('TronWeb instance doesn\'t have a signer.')
  }

  get interface () {
    return new utils.Interface(this.#contract.abi)
  }

  get filters () {
    throw new Error('TronContract.filters not implemented')
  }

  connect (adaptor: TronWallet | IMesonTronFailoverNetworkClient) {
    return new TronContract(this.address, this.#contract.abi, adaptor)
  }

  queryFilter () {
  }

  on () {
  }

  removeAllListeners () {
  }

  async _read (name: string, abi, args: any[]) {
    let overrides
    if (args.length > abi.inputs.length) {
      overrides = args.pop()
    }
    return await this.#contract[name](...args).call(overrides)
  }

  async _write (name: string, abi, args: any[]) {
    let overrides
    if (args.length > abi.inputs.length) {
      overrides = args.pop()
    }
    return await this.signer.sendTransaction({
      contract: this.#contract,
      method: name,
      args,
    }, overrides)
  }
}
