/**
 * @file wallet
 */
import TronWeb from 'tronweb'
import { MesonData } from '../types'
import { IMesonTronFailoverNetworkClient, IMesonTronWallet } from './type'

export class TronWallet implements IMesonTronWallet {

  public static fromExtension (ext: MesonData, client: IMesonTronFailoverNetworkClient): TronWallet {
    return new TronWallet(client, ext.signer)
  }

  public static fromPrivateKey (privateKey: string, client: IMesonTronFailoverNetworkClient): TronWallet {
    if (privateKey.startsWith('0x')) {
      privateKey = privateKey.substring(2)
    }
    const injectedAdaptor = new TronWeb({ fullHost: client.fullNode.host, privateKey })

    return new TronWallet(client, injectedAdaptor)
  }

  public readonly networkClient: IMesonTronFailoverNetworkClient

  public readonly tronWeb: MesonData

  public readonly addressFormat = 'tron'

  constructor (client: IMesonTronFailoverNetworkClient, tronWeb: MesonData) {
    this.networkClient = client
    this.tronWeb = tronWeb
  }

  get address () {
    return this.tronWeb.defaultAddress.base58
  }

  async transfer ({ to, value }) {
    const tx = await this.tronWeb.transactionBuilder.sendTrx(to, value.toString())
    const signed = await this.tronWeb.trx.sign(tx)
    const receipt = await this.tronWeb.trx.sendRawTransaction(signed)
    return {
      hash: receipt.txID,
      wait: (confirmations: number) => this.networkClient.waitForTransaction(receipt.txID, confirmations),
    }
  }

  async sendTransaction (payload, overrides) {
    if (!payload.contract) {
      return await this.transfer(payload)
    }
    const { contract, method, args } = payload
    const hash = await contract[method](...args).send(overrides)
    return {
      hash,
      wait: (confirmations: number) => this.networkClient.waitForTransaction(hash, confirmations),
    }
  }

  async getTransaction (hash: string): Promise<any> {
    while (true) {
      try {
        return await this.networkClient.send('eth_getTransactionByHash', [hash])
      } catch {
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }
  }
}
