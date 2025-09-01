import { utils } from 'ethers'
import { Account as AptosAccount, Ed25519PrivateKey } from '@aptos-labs/ts-sdk'
import { MesonData } from '../types'
import {
  IMesonAptosFailoverNetworkClient,
  IMesonAptosWallet,
  IMesonAptosWalletWithExtension,
} from './type'

export class AptosWallet implements IMesonAptosWallet {

  public static fromPrivateKey (privateKey: string, client: IMesonAptosFailoverNetworkClient): IMesonAptosWallet {
    if (privateKey && !privateKey.startsWith('0x')) {
      privateKey = '0x' + privateKey
    }
    const key = new Ed25519PrivateKey(privateKey)
    const signer = AptosAccount.fromPrivateKey({ privateKey: key })
    return new AptosWallet(client, signer)
  }

  public readonly networkClient: IMesonAptosFailoverNetworkClient

  public readonly addressFormat = 'aptos'

  readonly account: AptosAccount

  constructor (client: IMesonAptosFailoverNetworkClient, account: AptosAccount) {
    this.networkClient = client
    this.account = account
  }

  get address (): string {
    return this.account.accountAddress.toString()
  }

  signMessage (msg: string) {
    return this.account.sign(utils.toUtf8Bytes(msg)).toString()
  }

  async sendTransaction (payload, options) {
    const transaction = await this.networkClient.transaction.build.simple({
      sender: this.address,
      data: {
        function: payload.function,
        functionArguments: payload.arguments,
        typeArguments: payload.type_arguments,
      },
    })
    const tx = await this.networkClient.signAndSubmitTransaction({ signer: this.account, transaction })

    return {
      hash: utils.hexZeroPad(tx.hash, 32),
      wait: () => this.networkClient.waitForTransaction(tx.hash),
    }
  }

  async deploy (module: string, metadata: string) {
    // let hash = await this.client.publishPackage(
    //   this.account,
    //   new HexString(metadata).toUint8Array(),
    //   [new TxnBuilderTypes.Module(new HexString(module).toUint8Array())]
    // )
    // hash = utils.hexZeroPad(hash, 32)

    // return {
    //   hash,
    //   wait: () => this.waitForTransaction(hash)
    // }
  }
}

export class AptosExtWallet extends AptosWallet implements IMesonAptosWalletWithExtension {

  public static fromExtension (ext: MesonData, client: IMesonAptosFailoverNetworkClient): IMesonAptosWalletWithExtension {
    return new AptosExtWallet(client, ext)
  }

  readonly ext: MesonData

  constructor (client: IMesonAptosFailoverNetworkClient, ext: MesonData) {
    super(client, null)
    this.ext = ext
  }

  get address () {
    // TODO: might be different for different exts
    return this.ext.signer.account() as string
  }

  async sendTransaction (payload, options) {
    // This method is provided by `@manahippo/aptos-wallet-adapter`
    const tx = await this.ext.signer.signAndSubmitTransaction(payload, options)
    // TODO: error handling
    return {
      hash: utils.hexZeroPad(tx.hash, 32),
      wait: () => this.networkClient.waitForTransaction(tx.hash),
    }
  }

  async deploy (): Promise<any> {
    throw new Error('Cannot deploy with extension wallet')
  }
}
