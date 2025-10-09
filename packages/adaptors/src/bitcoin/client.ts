/**
 * @file client
 */
import axios from 'axios'
import { BigNumber } from 'ethers'
import { networks } from 'bitcoinjs-lib'

import { IMesonNetwork, meson } from '@mesonfi/base'

import { MesonNetworkClientBase } from '../MesonNetworkClientBase'
import { MesonData, WrappedTransaction } from '../types'
import { IMesonBitcoinNetworkClient } from './type'

export class BitcoinNetworkClient extends MesonNetworkClientBase<'bitcoin'> implements IMesonBitcoinNetworkClient {

  readonly isTestnet: boolean
  readonly mesonAddress: string

  constructor (url: string, network: IMesonNetwork) {

    super(url, network)

    this.isTestnet = network.id === 'bitcoin-signet'
    this.mesonAddress = network.mesonAddress
  }

  get network () {
    return this.isTestnet ? networks.testnet : networks.bitcoin
  }

  get nodeUrl () {
    return this.configUrl
  }

  async _detectNetwork (): Promise<boolean> {
    const response = await fetch(`${this.nodeUrl}/v1/lightning/statistics/latest`)
    const data = await response.json()
    return data != null
  }

  async getBlockNumber () {
    const response = await fetch(`${this.nodeUrl}/blocks/tip/height`)
    return await response.json()
  }

  async getGasPrice () {
    return BigNumber.from(0)
  }

  async getBlockInfo () {
    return {
      lastBlockNumber: await this.getBlockNumber(),
      // TODO
      lastBlockTimestamp: '',
    }
  }

  async getBalance (addr: string) {
    const response = await fetch(`${this.nodeUrl}/address/${addr}`)
    const data = await response.json()
    return BigNumber.from(data.chain_stats.funded_txo_sum).sub(data.chain_stats.spent_txo_sum)
  }

  async getCode (addr: string): Promise<string> {
    // TODO
    return ''
  }

  async getLogs (filter: MesonData) {
    const response = await this._fetch(`/address/${filter.address}/txs`)
    const txs = await response.json()
    return txs.map(raw => _wrapBtcEvent(raw, filter.address))
  }

  async _fetch (path: string): Promise<Response> {
    return fetch(`${this.nodeUrl}${path}`)
  }

  async _tx (data: string): Promise<string> {
    const response = await axios.post<string>(`${this.nodeUrl}/tx`, data, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })

    return response.data
  }

  async send (method: string, params: MesonData[]) {
    if (method === 'eth_getTransactionByHash') {
      return _wrapBtcTx(await this.#getTransaction(params[0]), this.mesonAddress)
    } else if (method === 'eth_getTransactionReceipt') {
      return _wrapBtcTx(await this.#getTransaction(params[0]), this.mesonAddress)
    }

    if (method === 'eth_getBlockByNumber') {
      if (params[0] === 'latest') {
        const hash = await this.#getTipHash()
        const block = await this.#getBlock(hash)
        const txs = params[1] && await this.#getBlockTxs(hash)
        return _wrapBtcBlock(block, txs || [], this.mesonAddress)
      }
      const hash = await this.#getBlockHashByHeight(params[0])
      const block = await this.#getBlock(hash)
      const txs = params[1] && await this.#getBlockTxs(hash)
      return _wrapBtcBlock(block, txs || [], this.mesonAddress)
    } else if (method === 'eth_getBlockByHash') {
      if (params[0] === 'n/a') {
        return {}
      }
      const block = await this.#getBlock(params[0])
      const txs = params[1] && await this.#getBlockTxs(params[0])
      return _wrapBtcBlock(block, txs || [], this.mesonAddress)
    }
  }

  async #getTipHash () {
    const response = await fetch(`${this.nodeUrl}/blocks/tip/hash`)
    return await response.json()
  }

  async #getBlockHashByHeight (height: number) {
    const response = await fetch(`${this.nodeUrl}/block-height/${height}`)
    return await response.json()
  }

  async #getBlock (hash: string) {
    const response = await fetch(`${this.nodeUrl}/block/${hash}`)
    return await response.json()
  }

  async #getBlockTxs (hash: string) {
    const response = await fetch(`${this.nodeUrl}/block/${hash}/txs`)
    const txs = await response.json()
    return txs
  }

  async #getTransaction (hash: string) {
    const response = await fetch(`${this.nodeUrl}/tx/${hash}`)
    const result = await response.text()
    if (result.includes('Transaction not found')) {
      return
    }
    return JSON.parse(result)
  }

  public async _getFeeRate () {
    const response = await fetch(`${this.nodeUrl}/v1/fees/recommended`)
    const data = await response.json()
    return data
  }

  async waitForTransaction (hash: string, confirmations?: number, timeout?: number) {
    return new Promise<WrappedTransaction>((resolve, reject) => {
      const tryGetTransaction = async () => {
        const info = await this.#getTransaction(hash)

        if (!info) {
          resolve(undefined)
          return
        }

        const height = await this.getBlockNumber()
        if (info.status.confirmed && height - info.status.block_height + 1 >= (confirmations || 1)) {
          clearInterval(h)
          resolve(_wrapBtcTx(info, this.mesonAddress))
        }
      }
      const h = setInterval(tryGetTransaction, 10_000)
      tryGetTransaction()

      if (timeout) {
        meson.timer(timeout).then(() => {
          clearInterval(h)
          reject(new Error('Time out'))
        })
      }
    })
  }
}

function _wrapBtcTx (raw: MesonData, mesonAddress: string) {
  const { status: block } = raw || {}
  const matched = raw.vout.filter(v => v.scriptpubkey_address === mesonAddress)
  return {
    blockHash: block.block_hash as string,
    blockNumber: block.block_height,
    hash: raw.txid,
    status: block.confirmed ? '1' : '0',
    to: matched.map(v => v.scriptpubkey_address),
    input: matched.map(v => v.value.toString()),
    value: '0',
    timestamp: block.block_time.toString(),
  }
}

function _wrapBtcBlock (block: MesonData, txs: MesonData[], mesonAddress: string) {
  return {
    hash: block.id,
    parentHash: block.previousblockhash,
    number: block.height,
    timestamp: block.timestamp.toString(),
    transactions: txs?.map(tx => _wrapBtcTx(tx, mesonAddress)) || [],
  }
}

function _wrapBtcEvent (raw, address) {
  const { status: block } = raw
  return {
    blockNumber: block.block_height,
    address,
    transactionHash: raw.txid,
  }
}
