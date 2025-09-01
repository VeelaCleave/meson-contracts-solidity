/**
 * @file client
 */
import { BigNumber, type providers } from 'ethers'
import {
  RpcProvider as StarkProvider,
  Contract as StarkContract,
} from 'starknet'
import * as RPCSPEC07 from 'starknet-types-07'

import { IMesonNetwork, meson } from '@mesonfi/base'
import { MesonNetworkClientBase } from '../MesonNetworkClientBase'
import type { MesonData, WrappedTransaction } from '../types'

import AbiERC20 from './abi/ERC20.json'
import parseCalldata from './parse'
import { IMesonStarknetNetworkClient } from './type'

const ETH_ADDRESS = '0x049d36570d4e46f48e99674bd3fcc84644ddd6b96f7c741b1562b82f9e004dc7'
const STRK_ADDRESS = '0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d'

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export class StarknetNetworkClient extends MesonNetworkClientBase<'starknet'> implements IMesonStarknetNetworkClient {

  public declare readonly _coreToken: StarkContract

  constructor (url: string, network: IMesonNetwork) {

    super(url, network)

    const client = this.inherit(
      StarkProvider,
      [
        { nodeUrl: url },
      ] as MesonData,
    )

    client._coreToken = new StarkContract(AbiERC20, STRK_ADDRESS, client)

    return client
  }

  get nodeUrl () {
    return this.channel.nodeUrl
  }

  async getBlockInfo () {

    await this.getSyncingStats()
    const block = await this.getBlock('latest')

    return {
      lastBlockNumber: block.block_number.toString(),
      lastBlockTimestamp: block.timestamp.toString(),
    }
  }

  async detectNetwork (): Promise<MesonData> {
    return await this.getChainId()
  }

  async getBlockNumber () {
    const result = await this.getBlockLatestAccepted()
    return result.block_number
  }

  async getGasPrice () {
    return BigNumber.from(0)
  }

  async getTransactionCount (addr: string) {
    return await this.getNonceForAddress(addr)
  }

  async getBalance (addr: string) {
    const balance = await this._coreToken.balance_of(addr)
    return BigNumber.from(balance)
  }

  async getCode (addr: string): Promise<string> {
    // TODO
    return ''
  }

  async getLogs (filter: providers.Filter) {
    const eventFilter: RPCSPEC07.EventFilter = {
      from_block: { block_number: Number(filter.fromBlock) },
      to_block: { block_number: Number(filter.toBlock) },
      address: filter.address,
      chunk_size: 100, // TODO
    }
    const result = await this.getEvents(eventFilter)
    return result.events.map(raw => _wrapStarknetEvent(raw, filter.address)).reverse()
  }

  async send (method, params) {
    if (method === 'eth_getTransactionByHash') {
      return _wrapStarknetTx(await this.getTransactionByHash(params[0]))
    } else if (method === 'eth_getTransactionReceipt') {
      return _wrapStarknetReceipt(await this.getTransactionReceipt(params[0]))
    }

    if (method === 'eth_getBlockByNumber' || method === 'eth_getBlockByHash') {
      if (params[0] === 'n/a') {
        return {}
      }
      if (params[1]) {
        return _wrapStarknetBlock(await this.getBlockWithTxs(params[0]))
      } else {
        return _wrapStarknetBlock(await this.getBlockWithTxHashes(params[0]))
      }
    }
  }

  async waitForTransaction (hash: string, confirmations?: number, timeout?: number) {
    return new Promise<WrappedTransaction>((resolve, reject) => {
      const tryGetTransaction = async () => {
        try {
          const receipt: MesonData = await this.getTransactionReceipt(hash)
          if (receipt.finality_status) {
            clearInterval(h)
            resolve(_wrapStarknetReceipt(receipt))
          }
        } catch {
        }
      }
      const h = setInterval(tryGetTransaction, 5000)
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
export interface StarknetNetworkClient extends IMesonStarknetNetworkClient {
}

function _wrapStarknetEvent (raw, address) {
  const { block_number, transaction_hash } = raw
  return {
    blockNumber: block_number,
    address,
    transactionHash: transaction_hash,
  }
}

function _wrapStarknetBlock (raw: RPCSPEC07.BlockWithTxs | RPCSPEC07.BlockWithTxHashes | MesonData) {
  if (!('block_hash' in raw)) {
    return
  }
  return {
    hash: raw.block_hash,
    parentHash: raw.parent_hash,
    number: raw.block_number,
    timestamp: raw.timestamp,
    transactions: raw.transactions.map(tx => _wrapStarknetTx(tx)).filter(Boolean),
  }
}

function _wrapStarknetTx (raw: RPCSPEC07.TransactionWithHash | MesonData) {
  if (!raw?.transaction_hash) {
    return
  }
  const { transaction_hash, type, version } = raw
  if (type !== 'INVOKE') {
    return
  }
  if (version !== '0x1' && version !== '0x3') {
    return
  }
  const { sender_address, calldata } = raw
  const parsed = parseCalldata(calldata)
  return {
    blockHash: 'n/a',
    hash: transaction_hash,
    from: sender_address,
    to: parsed.map(d => d.to),
    input: parsed,
    value: '0',
  }
}

function _wrapStarknetReceipt (raw: RPCSPEC07.TransactionReceipt | MesonData) {
  const {
    transaction_hash,
    actual_fee,
    execution_status,
    finality_status,
  } = raw
  if (!finality_status) {
    return
  }
  return {
    blockHash: raw.block_hash,
    blockNumber: raw.block_number,
    hash: transaction_hash,
    status: execution_status === 'SUCCEEDED' ? '0x1' : '0x0',
  }
}
