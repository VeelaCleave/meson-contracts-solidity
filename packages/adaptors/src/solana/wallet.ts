/**
 * @file wallet
 */
import { utils } from 'ethers'
import {
  Keypair as SolKeypair,
  PublicKey as SolPublicKey,
  Transaction as SolTransaction,
  SystemProgram,
  ComputeBudgetProgram,
} from '@solana/web3.js'
import nacl from 'tweetnacl'
import bs58 from 'bs58'
import { MesonData } from '../types'

import { IMesonSolanaFailoverNetworkClient, IMesonSolanaWallet, IMesonSolanaWalletWithExtension } from './type'

export class SolanaWallet implements IMesonSolanaWallet {

  public static fromPrivateKey (privateKey: string, client: IMesonSolanaFailoverNetworkClient): SolanaWallet {
    let keypair: SolKeypair

    if (!privateKey) {
      keypair = SolKeypair.generate()
    } else if (Array.isArray(privateKey)) {
      // specific for solana
      keypair = SolKeypair.fromSecretKey(new Uint8Array(privateKey))
    } else if (privateKey.startsWith('0x')) {
      keypair = SolKeypair.fromSeed(utils.arrayify(privateKey))
    } else {
      // specific for solana
      keypair = SolKeypair.fromSecretKey(bs58.decode(privateKey))
    }
    return new SolanaWallet(client, keypair)
  }

  public readonly keypair: SolKeypair

  public readonly networkClient: IMesonSolanaFailoverNetworkClient

  public readonly addressFormat = 'solana'

  constructor (client: IMesonSolanaFailoverNetworkClient, keypair: SolKeypair) {
    this.networkClient = client
    this.keypair = keypair
  }

  get publicKey () {
    return this.keypair.publicKey
  }

  get address () {
    return this.publicKey.toString()
  }

  signMessage (msg: string) {
    let signData: Uint8Array
    if (utils.isHexString(msg)) {
      signData = utils.arrayify(msg)
    } else {
      signData = utils.toUtf8Bytes(msg)
    }
    const signature = nacl.sign.detached(signData, this.keypair.secretKey)
    return utils.hexlify(signature)
  }

  async sendTransaction (tx, options: {gasPrice?: number} = { gasPrice: 500_000 }) {
    if (!(tx instanceof SolTransaction)) {
      tx = new SolTransaction().add(
        SystemProgram.transfer({
          fromPubkey: this.publicKey,
          toPubkey: new SolPublicKey(tx.to),
          lamports: tx.value.toString(),
        }),
      )
    }
    if (options.gasPrice) {
      tx.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: options.gasPrice }))
    }
    const hash = await this.networkClient.sendTransaction(tx, [this.keypair])
    return {
      hash,
      wait: () => this.networkClient.waitForTransaction(hash, 1),
    }
  }

  async deploy (module: string, metadata: string) {
  }
}

export class SolanaExtWallet extends SolanaWallet implements IMesonSolanaWalletWithExtension {

  public static fromExtension (ext: MesonData, client: IMesonSolanaFailoverNetworkClient): SolanaExtWallet {
    return new SolanaExtWallet(client, ext)
  }

  readonly ext: any

  constructor (client: IMesonSolanaFailoverNetworkClient, ext) {
    super(client, null)
    this.ext = ext
  }

  get publicKey () {
    return new SolPublicKey(this.address)
  }

  get address () {
    return this.ext?.currentAccount?.address
  }

  async sendTransaction (tx: SolTransaction, options?) {
    tx.recentBlockhash = await this.networkClient._detectNetwork()
    tx.feePayer = this.publicKey
    const hash = await this.ext.sendTransaction(tx)
    return {
      hash,
      wait: () => this.networkClient.waitForTransaction(hash, 1),
    }
  }

  async deploy (): Promise<any> {
    throw new Error('Cannot deploy with extention wallet')
  }
}
