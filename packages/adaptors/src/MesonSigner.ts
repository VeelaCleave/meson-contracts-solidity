/**
 * @file MesonSigner
 */
import { utils, Wallet } from 'ethers'

import { IMesonPresets, meson } from '@mesonfi/base'

import { IMesonAdaptors, MesonData } from './types'

export type CompactSignature = string;

export interface SignedSwapRequestData {
  testnet?: boolean
  encoded: string
  initiator: string
  fromContract?: string
  signature: CompactSignature
}

export interface SignedSwapReleaseData extends SignedSwapRequestData {
  recipient: string
}

const NOTICE_SIGN_REQUEST = 'Sign to request a swap on Meson'
const NOTICE_SIGN_RELEASE = 'Sign to release a swap on Meson'
const NOTICE_TESTNET_SIGN_REQUEST = 'Sign to request a swap on Meson (Testnet)'
const NOTICE_TESTNET_SIGN_RELEASE = 'Sign to release a swap on Meson (Testnet)'

const nonTyped = (encoded: string) => parseInt(encoded[15], 16) >= 8
const fromTron = (encoded: string) => encoded.substring(60, 64) === '00c3'
const toTron = (encoded: string) => encoded.substring(54, 58) === '00c3'
const noticeRecipient = (encoded: string) => (toTron(encoded) ? 'Recipient (tron address in hex format)' : 'Recipient')

export interface IMesonSwapSigner {

  getAddress(encoded?: string): string

  signSwapRequest(encoded: string, testnet?: boolean): Promise<CompactSignature>

  signSwapRelease(encoded: string, recipient: string, testnet?: boolean): Promise<CompactSignature>

  signWithdraw(encoded: string, recipient: string): Promise<CompactSignature>
}

export class MesonSigner {

  public readonly adaptors: IMesonAdaptors

  public readonly presets: IMesonPresets

  constructor (adaptors: IMesonAdaptors, presets: IMesonPresets) {
    this.adaptors = adaptors
    this.presets = presets
  }

  hashRequest (encoded: string, testnet?: boolean): string {
    return utils.keccak256(this.prehashRequest(encoded, testnet))
  }

  prehashRequest (encoded: string, testnet?: boolean): string {
    if (fromTron(encoded)) {
      const header = nonTyped(encoded) ? '\x19TRON Signed Message:\n33\n' : '\x19TRON Signed Message:\n32\n'
      return utils.solidityPack(['string', 'bytes32'], [header, encoded])
    } else if (nonTyped(encoded)) {
      const header = '\x19Ethereum Signed Message:\n32'
      return utils.solidityPack(['string', 'bytes32'], [header, encoded])
    }
    const notice = testnet ? NOTICE_TESTNET_SIGN_REQUEST : NOTICE_SIGN_REQUEST
    const typeHash = utils.solidityKeccak256(['string'], [`bytes32 ${notice}`])
    return utils.solidityPack(['bytes32', 'bytes32'], [typeHash, utils.keccak256(encoded)])
  }

  prehashRelease (encoded: string, recipient: string, testnet?: boolean): string {

    const swap = meson.Swap.decode(encoded)
    const network = this.presets.getNetworkFromShortCoinType(swap.outChain)

    if (fromTron(encoded)) {
      const header = nonTyped(encoded) ? '\x19TRON Signed Message:\n53\n' : '\x19TRON Signed Message:\n32\n'
      return utils.solidityPack(
        ['string', 'bytes32', 'address'],
        [header, encoded, this.adaptors.clipRecipient(network.addressFormat, recipient)],
      )
    } else if (nonTyped(encoded)) {
      const header = '\x19Ethereum Signed Message:\n52'
      return utils.solidityPack(
        ['string', 'bytes32', 'address'],
        [header, encoded, this.adaptors.clipRecipient(network.addressFormat, recipient)],
      )
    }
    const notice = testnet ? NOTICE_TESTNET_SIGN_RELEASE : NOTICE_SIGN_RELEASE
    const typeHash = utils.solidityKeccak256(
      ['string', 'string'],
      [`bytes32 ${notice}`, `address ${noticeRecipient(encoded)}`],
    )
    const valueHash = utils.solidityKeccak256(
      ['bytes32', 'address'],
      [encoded, this.adaptors.clipRecipient(network.addressFormat, recipient)],
    )

    return utils.solidityPack(['bytes32', 'bytes32'], [typeHash, valueHash])
  }

  hashRelease (encoded: string, recipient: string, testnet?: boolean): string {
    return utils.keccak256(this.prehashRelease(encoded, recipient, testnet))
  }

  hashWithdraw (encoded: string, recipient: string): string {

    const swap = meson.Swap.decode(encoded)
    const network = this.presets.getNetworkFromShortCoinType(swap.outChain)

    return utils.keccak256(
      utils.solidityPack(
        ['bytes32', 'address'],
        [encoded, this.adaptors.clipRecipient(network.addressFormat, recipient)],
      ),
    )
  }

  checkSignatureData (data: SignedSwapRequestData): [false, string] | null {

    if (!data.encoded) {
      return [false, 'Missing encoded']
    }

    if (!data.initiator) {
      return [false, 'Missing initiator']
    }

    if (!data.signature) {
      return [false, 'Missing signature']
    }

    try {
      meson.Swap.decode(data.encoded)
    } catch {
      return [false, 'Invalid encoded swap data']
    }

    return null
  }

  checkRequestSignature (data: SignedSwapRequestData): [true] | [false, string] {

    const base = this.checkSignatureData(data)

    if (base) {
      return base
    }

    const digest = this.hashRequest(data.encoded, data.testnet)
    const recovered = utils.recoverAddress(digest, data.signature).toLowerCase()

    if (recovered !== data.initiator.toLowerCase()) {
      return [false, 'Invalid signature']
    }

    return [true]
  }

  checkReleaseSignature (data: SignedSwapReleaseData): [true] | [false, string] {

    const base = this.checkSignatureData(data)

    if (base) {
      return base
    }

    if (!data.recipient) {
      return [false, 'Missing recipient']
    }

    const digest = this.hashRelease(data.encoded, data.recipient, data.testnet)
    const recovered = utils.recoverAddress(digest, data.signature).toLowerCase()

    if (recovered !== data.initiator.toLowerCase()) {
      return [false, 'Invalid signature']
    }

    return [true]
  }

  createRemoteSwapSigner (remote: RemoteSigner, nonEcdsa = false): IMesonSwapSigner {

    if (nonEcdsa) {
      return new NonEcdsaRemoteSwapSigner(this, remote)
    }

    return new RemoteSwapSigner(this, remote)
  }

  async signSwapRequest (signer: IMesonSwapSigner, encoded: string, testnet?: boolean): Promise<SignedSwapRequestData> {

    const signature = await signer.signSwapRequest(encoded, testnet)
    const initiator = signer.getAddress(encoded)
    const data: SignedSwapRequestData = {
      encoded,
      initiator,
      signature,
    }

    if (testnet) {
      data.testnet = true
    }

    return data
  }

  async signSwapRelease (signer: IMesonSwapSigner, encoded: string, recipient: string, testnet?: boolean): Promise<SignedSwapReleaseData> {

    const signature = await signer.signSwapRelease(encoded, recipient, testnet)
    const initiator = signer.getAddress(encoded)

    const data: SignedSwapReleaseData = {
      encoded,
      initiator,
      recipient,
      signature,
    }

    if (testnet) {
      data.testnet = true
    }

    return data
  }

  signWithdraw (signer: IMesonSwapSigner, encoded: string, recipient: string): Promise<CompactSignature> {
    return signer.signWithdraw(encoded, recipient)
  }
}

export class EthersWalletSwapSigner implements IMesonSwapSigner {

  public readonly wallet: Wallet

  public readonly signer: MesonSigner

  constructor (signer: MesonSigner, wallet: Wallet) {
    this.signer = signer
    this.wallet = wallet
  }

  public getAddress (): string {
    return this.wallet.address
  }

  public async signSwapRequest (encoded: string, testnet?: boolean): Promise<CompactSignature> {
    const digest = this.signer.hashRequest(encoded, testnet)
    const signature = this.wallet._signingKey().signDigest(digest)
    return signature.compact
  }

  public async signSwapRelease (encoded: string, recipient: string, testnet?: boolean): Promise<CompactSignature> {
    const digest = this.signer.hashRelease(encoded, recipient, testnet)
    const signature = this.wallet._signingKey().signDigest(digest)
    return signature.compact
  }

  public async signWithdraw (encoded: string, recipient: string): Promise<CompactSignature> {
    const digest = this.signer.hashWithdraw(encoded, recipient)
    const signature = this.wallet._signingKey().signDigest(digest)
    return signature.compact
  }
}

export interface RemoteSigner {
  getAddress: () => string
  signMessage: (data: MesonData) => Promise<string>
  signTypedData: (data: MesonData) => Promise<string>
}

export class RemoteSwapSigner implements IMesonSwapSigner {

  public readonly signer: MesonSigner

  public readonly remoteSigner: RemoteSigner

  constructor (signer: MesonSigner, remoteSigner: RemoteSigner) {
    this.signer = signer
    this.remoteSigner = remoteSigner
  }

  public getAddress (): string {
    return this.remoteSigner.getAddress()
  }

  public async signSwapRequest (encoded: string, testnet?: boolean): Promise<CompactSignature> {
    let signature
    if (fromTron(encoded)) {
      signature = await this.remoteSigner.signMessage(encoded.replace('0x', '0x0a'))
    } else if (nonTyped(encoded)) {
      signature = await this.remoteSigner.signMessage(encoded)
    } else {
      const notice = testnet ? NOTICE_TESTNET_SIGN_REQUEST : NOTICE_SIGN_REQUEST
      const data = [{ type: 'bytes32', name: notice, value: encoded }]
      signature = await this.remoteSigner.signTypedData(data)
    }
    return utils.splitSignature(signature).compact
  }

  public async signSwapRelease (encoded: string, recipient: string, testnet?: boolean): Promise<CompactSignature> {

    const swap = meson.Swap.decode(encoded)
    const network = this.signer.presets.getNetworkFromShortCoinType(swap.outChain)

    let signature: string
    if (fromTron(encoded)) {
      const message = utils.solidityPack(
        ['bytes32', 'address'], [encoded, this.signer.adaptors.clipRecipient(network.addressFormat, recipient)],
      ).replace('0x', '0x0a')
      signature = await this.remoteSigner.signMessage(message)
    } else if (nonTyped(encoded)) {
      const message = utils.solidityPack(
        ['bytes32', 'address'],
        [encoded, this.signer.adaptors.clipRecipient(network.addressFormat, recipient)],
      )
      signature = await this.remoteSigner.signMessage(message)
    } else {
      const notice = testnet ? NOTICE_TESTNET_SIGN_RELEASE : NOTICE_SIGN_RELEASE
      const data = [
        { type: 'bytes32', name: notice, value: encoded },
        {
          type: 'address',
          name: noticeRecipient(encoded),
          value: this.signer.adaptors.clipRecipient(network.addressFormat, recipient),
        },
      ]
      signature = await this.remoteSigner.signTypedData(data)
    }
    return utils.splitSignature(signature).compact
  }

  public async signWithdraw (): Promise<CompactSignature> {
    throw new Error('signWithdraw is not implemented for RemoteSwapSigner')
  }
}

export class NonEcdsaRemoteSwapSigner implements IMesonSwapSigner {

  public readonly signer: MesonSigner

  public readonly remoteSigner: RemoteSigner

  readonly #initiatorSwapSigners: Map<string, EthersWalletSwapSigner>

  #currentInitiator: string

  constructor (signer: MesonSigner, remoteSigner: RemoteSigner) {
    this.signer = signer
    this.remoteSigner = remoteSigner
    this.#currentInitiator = ''
    this.#initiatorSwapSigners = new Map()
  }

  public getAddress (encoded = ''): string {

    if (encoded) {

      const swapSigner = this.#initiatorSwapSigners.get(encoded)

      if (swapSigner) {
        return swapSigner.getAddress()
      }

      throw new Error('Swap signer not found for the given encoded swap data')
    }

    return this.#currentInitiator
  }

  public async signSwapRequest (encoded: string, testnet?: boolean): Promise<CompactSignature> {
    const signature = await this.remoteSigner.signMessage(this._swapMessage(encoded))
    const swapSigner = this._swapSignerFromSeed(signature)
    this.#initiatorSwapSigners.set(encoded, swapSigner)
    this.#currentInitiator = swapSigner.getAddress()
    return await swapSigner.signSwapRequest(encoded, testnet)
  }

  public async signSwapRelease (encoded: string, recipient: string, testnet?: boolean): Promise<CompactSignature> {

    let swapSigner = this.#initiatorSwapSigners.get(encoded)

    if (!swapSigner) {
      const signature = await this.remoteSigner.signMessage(this._swapMessage(encoded))
      swapSigner = this._swapSignerFromSeed(signature)
      this.#initiatorSwapSigners.set(encoded, swapSigner)
      this.#currentInitiator = swapSigner.getAddress()
    }

    return await swapSigner.signSwapRelease(encoded, recipient, testnet)
  }

  public async signWithdraw (encoded: string, recipient: string): Promise<CompactSignature> {

    let swapSigner = this.#initiatorSwapSigners.get(encoded)

    if (!swapSigner) {

      const signature = await this.remoteSigner.signMessage(this._swapMessage(encoded))
      swapSigner = this._swapSignerFromSeed(signature)
      this.#initiatorSwapSigners.set(encoded, swapSigner)
      this.#currentInitiator = swapSigner.getAddress()
    }
    return await swapSigner.signWithdraw(encoded, recipient)
  }

  private _swapSignerFromSeed (seed: string) {
    const hdNode = utils.HDNode.fromSeed(seed)
    const wallet = new Wallet(hdNode)
    return new EthersWalletSwapSigner(this.signer, wallet)
  }

  private _swapMessage (encoded: string) {
    return `Sign for a swap on Meson:\n${encoded}`
  }
}
