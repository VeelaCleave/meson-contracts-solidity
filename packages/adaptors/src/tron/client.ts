/**
 * @file client
 */
import { BigNumber, providers } from 'ethers'
import TronWeb from 'tronweb'

import { IMesonNetwork, meson } from '@mesonfi/base'
import { MesonNetworkClientBase } from '../MesonNetworkClientBase'
import type { WrappedTransaction } from '../types'
import { IMesonTronNetworkClient } from './type'

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export class TronNetworkClient extends MesonNetworkClientBase<'tron'> implements IMesonTronNetworkClient {

  constructor (url: string, network: IMesonNetwork) {

    super(url, network)

    return this.inherit(
      TronWeb,
      [
        { fullHost: url },
      ],
    )
  }

  get nodeUrl () {
    return this.fullNode.host
  }

  get rpcUrl () {
    const url = this.nodeUrl
    if (url.includes('quiknode')) {
      return url + '/jsonrpc'
    } else if (url.includes('ankr')) {
      return url.replace('premium-http/tron', 'tron_jsonrpc')
    }
  }

  async getBlockInfo () {

    const latestBlock = await this.trx.getConfirmedCurrentBlock()

    return {
      lastBlockNumber: latestBlock.block_header.raw_data.number,
      lastBlockTimestamp: Math.floor(latestBlock.block_header.raw_data.timestamp / 1000).toString(),
    }
  }

  async detectNetwork (): Promise<boolean> {
    return this.fullNode.isConnected()
  }

  async getBlockNumber () {
    const latestBlock = await this.trx.getCurrentBlock()
    return latestBlock?.block_header?.raw_data?.number
  }

  async getGasPrice () {
    return BigNumber.from(420_000_000_000_000)
  }

  async getTransactionCount (addr: string) {
  }

  async getBalance (addr) {
    return BigNumber.from(await this.trx.getBalance(addr))
  }

  async getCode (addr: string): Promise<string> {
    const account = await this.trx.getAccount(addr)
    return account.type === 'Contract' ? '0x1' : '0x'
  }

  async getLogs (filter) {
    const provider = new providers.JsonRpcProvider(this.rpcUrl)
    return await provider.getLogs({
      ...filter,
      address: TronWeb.address.toHex(filter.address).replace(/^41/, '0x'),
    })
  }

  async send (method, params) {
    if (method === 'eth_getBlockByNumber') {
      if (params[0] === 'latest') {
        return _wrapTronBlock(await this.trx.getCurrentBlock())
      } else {
        console.warn('TronAdaptor: \'eth_getBlockByNumber\' unsupported')
        return
      }
    } else if (method === 'eth_getBlockByHash') {
      return _wrapTronBlock(await this.trx.getBlockByHash(params[0]))
    } else if (method === 'eth_getTransactionByHash') {
      return _wrapTronTx(await this.trx.getTransaction(params[0]))
    } else if (method === 'eth_getTransactionReceipt') {
      return _wrapTronReceipt(await this.trx.getUnconfirmedTransactionInfo(params[0]))
    }
    throw new Error(`TronAdaptor: '${method}' unsupported`)
  }

  async waitForTransaction (hash: string, confirmations?: number, timeout?: number) {
    return new Promise<WrappedTransaction>((resolve, reject) => {
      const tryGetTransaction = async () => {
        let info
        try {
          if (confirmations) {
            info = await this.trx.getTransactionInfo(hash)
          } else {
            info = await this.trx.getUnconfirmedTransactionInfo(hash)
          }
        } catch {}
        if (Object.keys(info || {}).length) {
          clearInterval(h)
          resolve(_wrapTronReceipt(info))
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
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type,@typescript-eslint/no-unsafe-declaration-merging
export interface TronNetworkClient extends IMesonTronNetworkClient {
}

function _wrapTronBlock (raw) {
  return {
    hash: raw.blockID,
    parentHash: raw.block_header.raw_data.parentHash,
    number: raw.block_header.raw_data.number,
    timestamp: Math.floor(raw.block_header.raw_data.timestamp / 1000).toString(),
    transactions: raw.transactions?.map(_wrapTronTx) || [],
  }
}

function _wrapTronEvent (raw) {
  const { block, timestamp, contract, name, transaction } = raw
  return {
    blockNumber: block,
    address: contract,
    name,
    transactionHash: transaction,
  }
}

function _wrapTronTx (raw) {
  const {
    ref_block_hash: blockHash,
    timestamp,
  } = raw.raw_data || {}
  const {
    owner_address: from, // hex
    contract_address: to, // hex
    data,
  } = raw.raw_data?.contract[0]?.parameter?.value || {}

  return {
    blockHash: '',
    blockNumber: '',
    hash: raw.txID,
    from: TronWeb.address.fromHex(from),
    to: TronWeb.address.fromHex(to),
    value: '0',
    input: `0x${data}`,
    timestamp: Math.floor(timestamp / 1000).toString(),
    ...raw,
  }
}

function _wrapTronReceipt (raw) {
  const { energy_usage, energy_usage_total, net_usage } = raw.receipt
  return {
    blockHash: '',
    status: raw.receipt?.result === 'SUCCESS' ? '1' : '0',
    blockNumber: raw.blockNumber,
    timestamp: Math.floor(raw.blockTimeStamp / 1000).toString(),
    fee: raw.fee || 0,
    logs: raw.log?.map(log => ({
      address: TronWeb.address.fromHex(`0x${log.address}`),
      topics: log.topics.map(topic => `0x${topic}`),
      data: `0x${log.data || ''}`,
    })),
  }
}
