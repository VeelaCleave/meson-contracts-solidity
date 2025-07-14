/**
 * @file wallet
 */
import { KeyPair, keyPairFromSecretKey, keyPairFromSeed } from '@ton/crypto'
import { beginCell, storeMessage } from '@ton/core'
import { Address, Cell, internal, external, OpenedContract, Sender, WalletContractV4 } from '@ton/ton'
import { MesonData } from '../types'
import { IMesonTonFailoverNetworkClient, IMesonTonWallet } from './type'

export class TonWallet implements IMesonTonWallet {

  public static fromPrivateKey (_key = '', client: IMesonTonFailoverNetworkClient): TonWallet {
    if (!_key) {
      throw new Error('No private key given')
    }

    const key = _key.replace(/^0x/, '')
    if (key.length === 64) {
      return new TonWallet(client, keyPairFromSeed(Buffer.from(key, 'hex')))
    } else if (key.length === 128) {
      return new TonWallet(client, keyPairFromSecretKey(Buffer.from(key, 'hex')))
    }
  }

  readonly #publicKey: Buffer
  readonly #secretKey: Buffer
  readonly #wallet: WalletContractV4
  readonly #walletContract: OpenedContract<WalletContractV4>
  readonly #walletSender: Sender
  readonly #address: Address

  public readonly networkClient: IMesonTonFailoverNetworkClient

  public readonly addressFormat = 'ton'

  constructor (client: IMesonTonFailoverNetworkClient, keypair?: KeyPair) {

    this.networkClient = client

    if (keypair) {
      this.#publicKey = keypair.publicKey
      this.#secretKey = keypair.secretKey
      this.#wallet = WalletContractV4.create({ workchain: 0, publicKey: keypair.publicKey })
      this.#walletContract = client.open(this.#wallet)
      this.#walletSender = this.#walletContract.sender(keypair.secretKey)
      this.#address = this.#wallet.address
    }
  }

  get pubkey (): Buffer {
    return this.#publicKey
  }

  get address (): string {
    return this.#address.toString({ bounceable: false })
  }

  async transfer (to: string, value: bigint) {
    return this.sendTransaction({ to, value })
  }

  async sendTransaction (data: {to: string | Address; value: bigint; body?: Cell; swapId?: string}) {
    const seqno = await this.#walletContract.getSeqno()
    const transfer = this.#wallet.createTransfer({
      seqno,
      secretKey: this.#secretKey,
      messages: [internal(data)],
    })
    const msg = external({ to: this.#address, init: null, body: transfer })
    const cell = beginCell().store(storeMessage(msg)).endCell()
    const hash = cell.hash().toString('hex')
    await this.networkClient.sendFile(cell.toBoc())
    return {
      hash,
      wait: (_: number) => this.networkClient.waitForTransaction(hash),
    }
  }
}

export class TonExtWallet extends TonWallet {

  public static fromExtension (ext: MesonData, client: IMesonTonFailoverNetworkClient): TonExtWallet {
    return new TonExtWallet(client, ext)
  }

  readonly ext: MesonData

  constructor (client: IMesonTonFailoverNetworkClient, ext) {
    super(client)
    this.ext = ext
  }

  get address () {
    return this.ext?.currentAccount?.address
  }

  async sendTransaction (data: {to: string; value: bigint; body?: Cell; swapId?: string}) {
    const submitTs = Math.floor(Date.now() / 1e3)
    const hash = await this.ext?.sendTransaction({
      validUntil: submitTs + 120,
      messages: [
        {
          address: data.to.toString(),
          amount: data.value.toString(),
          payload: data.body?.toBoc().toString('base64'),
        },
      ],
    })
    return {
      hash,
      wait: () => this.networkClient.waitForTransaction(hash),
    }
  }

  async deploy (): Promise<any> {
    throw new Error('Cannot deploy with extention wallet')
  }
}
