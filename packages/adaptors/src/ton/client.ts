/**
 * @file client
 */
import { BigNumber } from 'ethers'
import { Address } from '@ton/core'
import { TonClient } from '@ton/ton'
import { HttpClient, Api as TonApi, Trace } from 'tonapi-sdk-js'

import { IMesonNetwork, IMesonToken, meson } from '@mesonfi/base'
import { MesonNetworkClientBase } from '../MesonNetworkClientBase'
import type { MesonData, WrappedTransaction } from '../types'
import { IMesonTonNetworkClient } from './type'

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export class TonNetworkClient extends MesonNetworkClientBase<'ton'> implements IMesonTonNetworkClient {

  readonly tokens: IMesonToken[]

  private _tonApi: TonApi<HttpClient>

  constructor (url: string, network: IMesonNetwork) {

    super(url, network)

    this._tonApi = new TonApi(new HttpClient({
      baseUrl: network.metadata.url_tonconsole,
      baseApiParams: {
        headers: {
          Authorization: `Bearer ${process.env.TON_CONSOLE_API}`,
          'Content-type': 'application/json',
        },
      },
    }))

    this.tokens = network.tokens

    return this.inherit(
      TonClient,
      [
        { endpoint: url, apiKey: process.env.TON_API },
      ],
    )
  }

  get nodeUrl () {
    return this.parameters.endpoint
  }

  async getBlockInfo () {

    return {
      lastBlockNumber: String(await this.getBlockNumber()),
      lastBlockTimestamp: '',
    }
  }

  async _detectNetwork (): Promise<boolean> {
    return (await this.getMasterchainInfo()).latestSeqno !== 0
  }

  async getBlockNumber () {
    return (await this.getMasterchainInfo()).latestSeqno
  }

  async getGasPrice () {
    return BigNumber.from(0) // TODO
  }

  async getBalance (addr: string) {
    const tonAddr = Address.parse(addr)
    const balance = await this.callSuper('getBalance', tonAddr)
    return BigNumber.from(balance)
  }

  async getCode (addr: string) {
    return '' // TODO
  }

  async getLogs (filter: MesonData) {
    return []
  }

  private async _getTransaction (hash: string) {
    return await this._tonApi.traces.getTrace(hash)
  }

  async send (method, params) {
    if (method === 'eth_getTransactionByHash') {
      return this._wrapTonTx(await this._getTransaction(params[0]))
    } else if (method === 'eth_getTransactionReceipt') {
      return this._wrapTonTx(await this._getTransaction(params[0]))
    }

    if (method === 'eth_getBlockByNumber') {
      if (params[0] === 'latest') {
        // return _wrapTronBlock(await this.client.trx.getCurrentBlock())
      } else {
        console.warn('TonAdaptor: \'eth_getBlockByNumber\' unsupported')
        return
      }
    } else if (method === 'eth_getBlockByHash') {
      // return _wrapTronBlock(await this.client.trx.getBlockByHash(params[0]))
    }
    throw new Error(`TonAdaptor: '${method}' unsupported`)
  }

  async waitForTransaction (hash: string, confirmations?: number, timeout?: number): Promise<WrappedTransaction> {
    return new Promise((resolve, reject) => {
      const tryGetTransaction = async () => {
        let info: Trace
        try {
          info = await this._getTransaction(hash)
        } catch {
        }
        if (Object.keys(info || {}).length) {
          clearInterval(h)
          resolve(this._wrapTonTx(info))
        }
      }
      const h = setInterval(tryGetTransaction, 3000)
      tryGetTransaction()

      if (timeout) {
        meson.timer(timeout * 1000).then(() => {
          clearInterval(h)
          reject(new Error('Time out'))
        })
      }
    })
  }

  protected _wrapTonTx (tx: Trace) {
    const { transaction } = tx
    const { decoded_op_name, decoded_body } = transaction.in_msg

    let messageList
    if (decoded_op_name === 'wallet_signed_v3' || decoded_op_name === 'wallet_signed_v4') {
      messageList = decoded_body.payload.map(a => a.message)
    } else if (decoded_op_name === 'wallet_signed_external_v5_r1') {
      messageList = decoded_body.actions.map(a => a.msg)
    }

    const parsed = messageList?.map(msg => {
      switch (msg.sum_type) {
        case 'MessageInternal': {
          const data = msg.message_internal.body.value
          if (data.sum_type === 'JettonTransfer') {
            return {
              value: data.value.amount,
              to: Address.parseRaw(data.value.destination).toString({ bounceable: false }),
            }
          }
          return
        }
        default:
          console.log(msg)

      }
    })

    return {
      blockHash: 'n/a',
      blockNumber: '',
      block: Number(transaction.block.split(',')[2].replace(')', '')), // (0,e000000000000000,46178664)
      hash: transaction.hash,
      from: Address.parseRaw(transaction.account.address).toString({ bounceable: false }),
      to: parsed.map(v => v.to),
      input: parsed.map(v => v.value),
      timestamp: transaction.utime.toString(),
      status: transaction.success ? '0x1' : '0x0',
    }
  }
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type,@typescript-eslint/no-unsafe-declaration-merging
export interface TonNetworkClient extends IMesonTonNetworkClient {
}
