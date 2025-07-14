/**
 * @file wallet
 */
import { commons, hd, helpers, type Script, utils } from '@ckb-lumos/lumos'
import { BigNumber, type BigNumberish } from 'ethers'
import { MesonData } from '../types'
import { IMesonCkbFailoverNetworkClient } from './type'

export class CkbWallet {

  public static fromPrivateKey (input = '', client: IMesonCkbFailoverNetworkClient): CkbWallet {
    if (input.startsWith('0x')) {
      return new CkbWallet(client, { privateKey: input })
    } else if (input.startsWith('ck')) {
      return new CkbWallet(client, { address: input })
    }
  }

  public readonly networkClient: IMesonCkbFailoverNetworkClient

  public readonly addressFormat = 'ckb'

  readonly #address: string
  readonly #privateKey: string
  readonly publicKey: string

  protected _pkhPrefix: string

  constructor (client: IMesonCkbFailoverNetworkClient, opt: {address?: string; privateKey?: string}) {

    this.networkClient = client

    if (opt.privateKey) {
      this._pkhPrefix = '0x000000'
      this.#privateKey = opt.privateKey
      this.#address = helpers.encodeToAddress({
        codeHash: this.networkClient.network.SCRIPTS.SECP256K1_BLAKE160.CODE_HASH,
        hashType: this.networkClient.network.SCRIPTS.SECP256K1_BLAKE160.HASH_TYPE,
        args: hd.key.publicKeyToBlake160(hd.key.privateToPublic(opt.privateKey)),
      }, { config: this.networkClient.network })
    } else if (opt.address) {
      this.#address = opt.address
      this._pkhPrefix = this.networkClient._prefixFromCodeHash(this.lockScript.codeHash)
    }
  }

  get address (): string {
    return this.#address
  }

  get lockScript (): Script {
    return helpers.parseAddress(this.address, { config: this.networkClient.network })
  }

  get lockHash (): string {
    return utils.computeScriptHash(this.lockScript)
  }

  get pkh (): string {
    return this.lockScript.args.replace('0x', this._pkhPrefix)
  }

  async deploy () {
  }

  async _getTransferSkeleton ({ to, value }) {
    const cellProvider = {
      collector: query => this.networkClient.indexer.collector({ type: 'empty', data: '0x', ...query }),
    }

    let txSkeleton = helpers.TransactionSkeleton({ cellProvider })
    txSkeleton = await commons.common.transfer(
      txSkeleton,
      [this.#address],
      to,
      BigNumber.from(value).toBigInt(),
      undefined,
      undefined,
      { config: this.networkClient.network },
    )

    txSkeleton = await commons.common.payFeeByFeeRate(
      txSkeleton,
      [this.#address],
      1500,
      undefined,
      { config: this.networkClient.network },
    )

    return txSkeleton
  }

  async sendTransaction (txObject: helpers.TransactionSkeletonType | {to: string; value: BigNumberish}, ...args: any[]) {
    if (!this.#address) {
      throw new Error('Cannot sign the transaction. No private key.')
    }
    let txSkeleton: helpers.TransactionSkeletonType
    if (!(txObject instanceof helpers.TransactionSkeleton)) {
      txSkeleton = await this._getTransferSkeleton(txObject as {to: string; value: any})
    } else {
      txSkeleton = txObject
    }
    const prepared = commons.common.prepareSigningEntries(txSkeleton, { config: this.networkClient.network })
    const signatures = prepared.get('signingEntries')
      .map(({ message }) => hd.key.signRecoverable(message, this.#privateKey))
    const tx = helpers.sealTransaction(prepared, signatures.toJSON())
    const hash = await this.networkClient.sendTransaction(tx, 'passthrough')
    return {
      hash,
      wait: () => this.networkClient.waitForTransaction(hash),
    }
  }
}

export class CkbWalletFromJoyId extends CkbWallet {

  public static fromExtension (ext: MesonData, client: IMesonCkbFailoverNetworkClient): CkbWalletFromJoyId {
    return new CkbWalletFromJoyId(client, ext)
  }

  readonly ext: MesonData

  constructor (client: IMesonCkbFailoverNetworkClient, ext) {
    super(client, {})
    this.ext = ext
    this._pkhPrefix = '0x01'
  }

  get address (): string {
    return this.ext?.currentAccount?.address
  }

  async deploy (): Promise<any> {
    throw new Error('Cannot deploy with extention wallet')
  }

  async sendTransaction (txSkeleton: helpers.TransactionSkeletonType, witnessIndex = 0) {
    const converted = this.#convertTxSkeleton(txSkeleton)
    const tx = await this.ext?.signRawTransaction(converted, witnessIndex)
    const hash = await this.networkClient.sendTransaction(tx, 'passthrough')
    return {
      hash,
      wait: () => this.networkClient.waitForTransaction(hash),
    }
  }

  #convertTxSkeleton (txSkeleton: helpers.TransactionSkeletonType) {
    return {
      version: '0x0',
      cellDeps: txSkeleton.cellDeps.toJSON(),
      headerDeps: [],
      inputs: txSkeleton.inputs.toJSON().map((input, inputIndex) => ({
        previousOutput: input.outPoint,
        since: txSkeleton.inputSinces.get(inputIndex) || '0x0',
      })),
      outputs: txSkeleton.outputs.toJSON().map(output => output.cellOutput),
      outputsData: txSkeleton.outputs.toJSON().map(x => x.data),
      witnesses: txSkeleton.witnesses.toJSON(),
    }
  }
}
