import { BigNumber } from 'ethers'
import * as btclib from 'bitcoinjs-lib'
import ecc from '@bitcoinerlab/secp256k1'

import { ECPairInterface, ECPairFactory } from 'ecpair'
import { MesonData } from '../types'
import { IMesonBitcoinFailoverNetworkClient, IMesonBitcoinWallet, IMesonBitcoinWalletWithExtension } from './type'

btclib.initEccLib(ecc)

const ECPair = ECPairFactory(ecc)

export class BtcWallet implements IMesonBitcoinWallet {

  public static fromPrivateKey (privateKey: string, client: IMesonBitcoinFailoverNetworkClient): IMesonBitcoinWallet {
    if (privateKey.startsWith('0x')) {
      // HEX format
      const buffer = Buffer.from(privateKey.substring(2), 'hex')
      const keypair = ECPair.fromPrivateKey(buffer, { network: client.network })
      return new BtcWallet(client, keypair)
    } else if (privateKey) {
      // WIF format
      const keypair = ECPair.fromWIF(privateKey, client.network)
      return new BtcWallet(client, keypair)
    }
  }

  public readonly networkClient: IMesonBitcoinFailoverNetworkClient

  public readonly addressFormat = 'bitcoin'

  readonly #keypair: ECPairInterface
  readonly #pubkey: MesonData
  readonly #address: string

  readonly #dustValue: number
  readonly #tolerance: number

  constructor (client: IMesonBitcoinFailoverNetworkClient, keypair?: MesonData) {

    this.networkClient = client

    if (keypair) {
      this.#keypair = keypair
      this.#pubkey = keypair.publicKey
      this.#address = btclib.payments.p2wpkh({ pubkey: this.pubkey, network: client.network }).address
    }

    this.#dustValue = 600
    this.#tolerance = 4
  }

  get pubkey (): MesonData {
    return this.#pubkey
  }

  get address (): string {
    return this.#address
  }

  async _getTransferSkeleton ({ to, value }) {
    // Fetch utxos
    const response = await this.networkClient._fetch(`/address/${this.#address}/utxo`)
    const utxos = (await response.json()).sort(() => Math.sign(Math.random() - 0.5))
    const feeRate = (await this.networkClient._getFeeRate()).fastestFee

    // Collect utxos until reach the value
    let collectedValue = 0
    const utxoHexs = []
    let fee = Math.ceil((
      10.5 + // vBytes for Overhead. See https://bitcoinops.org/en/tools/calc-size/
      31 * 2 + // vBytes for 2 Outputs (P2WPKH)
      this.#tolerance // vBytes for fault tolerance
    ) * feeRate)

    while (collectedValue < value + fee) {
      const utxo = utxos.pop()
      if (!utxo) {
        throw new Error('Insufficient balance')
      }
      if (utxo.value < this.#dustValue) {
        continue
      }
      const response = await this.networkClient._fetch(`/tx/${utxo.txid}/hex`)
      const utxoHex = await response.text()
      utxoHexs.push([utxo.txid, utxo.vout, utxoHex])
      collectedValue += utxo.value
      fee += 68 * feeRate // vBytes for an extra Input (P2WPKH)
    }

    // Build psbt
    const psbt = new btclib.Psbt({ network: this.networkClient.network })
    for (const [txid, vout, hex] of utxoHexs) {
      psbt.addInput({
        hash: txid,
        index: vout,
        nonWitnessUtxo: Buffer.from(hex, 'hex'),
      })
    }

    // Add outputs
    psbt.addOutput({
      address: to,
      value,
    })
    psbt.addOutput({
      address: this.#address,
      value: collectedValue - value - Math.ceil(fee),
    })

    return psbt
  }

  async transfer ({ to, value }) {
    // Collect signatures
    const psbt = await this._getTransferSkeleton({ to, value: value.toNumber() })
    psbt.signAllInputs(this.#keypair)

    // Validate and finalize
    const validator = (pubkey: Buffer, msghash: Buffer, signature: Buffer) =>
      ECPair.fromPublicKey(pubkey).verify(msghash, signature)
    psbt.validateSignaturesOfInput(0, validator)
    psbt.finalizeAllInputs()

    // Broadcast
    const txHex = psbt.extractTransaction().toHex()
    const data = await this.networkClient._tx(txHex)

    return {
      hash: data,
      wait: (confirmations: number) => this.networkClient.waitForTransaction(data, confirmations),
    }
  }

  async sendTransaction ({ to, value }: {swapId?: string; to: string; value: number}) {
    return this.transfer({ to, value })
  }
}

export class BtcWalletFromExtension extends BtcWallet {

  public static fromExtension (ext: MesonData, client: IMesonBitcoinFailoverNetworkClient): IMesonBitcoinWalletWithExtension {
    return new BtcWalletFromExtension(client, ext)
  }

  readonly ext: MesonData

  constructor (client: IMesonBitcoinFailoverNetworkClient, ext: MesonData) {
    super(client)
    this.ext = ext
  }

  get address (): string {
    return this.ext?._selectedAddress
  }

  async deploy (): Promise<any> {
    throw new Error('Cannot deploy with extention wallet')
  }

  override async transfer ({ to, value }) {
    const hash = await this.ext?.transfer(to, BigNumber.from(value).toNumber())
    return {
      hash,
      wait: () => this.networkClient.waitForTransaction(hash),
    }
  }

  override async sendTransaction ({ to, value }) {
    return this.transfer({ to, value })
  }
}
