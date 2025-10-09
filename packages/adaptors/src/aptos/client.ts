/**
 * @file AptosProvider
 */

import { BigNumber, utils } from 'ethers'
import { Aptos as AptosClient, Network, AptosConfig, type LedgerInfo } from '@aptos-labs/ts-sdk'

import { IMesonNetwork } from '@mesonfi/base'

import { MesonNetworkClientBase } from '../MesonNetworkClientBase'

import { IMesonAptosNetworkClient } from './type'

// ad hoc
const mesonAddress = '0x521ac831177db52270301c7e4f068f8ee4231e47ba571fab86de718dc181f4cf'

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export class AptosNetworkClient extends MesonNetworkClientBase<'aptos'> implements IMesonAptosNetworkClient {

  constructor (url: string, network: IMesonNetwork) {

    super(url, network)

    return this.inherit(
      AptosClient,
      [
        new AptosConfig({
          fullnode: url,
          indexer: process.env.APTOS_GRAPHQL_URL || 'https://api.mainnet.aptoslabs.com/v1/graphql',
          network: Network.CUSTOM,
          fullnodeConfig: {
            HEADERS: { Authorization: `Bearer ${process.env.APTOS_API_KEY}` },
          },
          indexerConfig: {
            HEADERS: { Authorization: `Bearer ${process.env.APTOS_GRAPHQL_API_KEY}` },
          },
        }),
      ],
    )
  }

  public get nodeUrl (): string {
    return this.config.fullnode
  }

  async _detectNetwork (): Promise<LedgerInfo> {
    return await this.getLedgerInfo()
  }

  async getBlockNumber () {
    const info = await this._detectNetwork()
    return Number(info.block_height)
  }

  async getBlockInfo () {

    const ledgerInfo = await this._detectNetwork()

    return {
      lastBlockNumber: Number(ledgerInfo.block_height).toString(),
      lastBlockTimestamp: Math.floor(Number(ledgerInfo.ledger_timestamp) / 1e6).toString(),
    }
  }

  async getGasPrice () {
    return BigNumber.from(0)
  }

  async getBalance (addr: string) {
    const type = '0x1::coin::CoinStore<0x1::aptos_coin::AptosCoin>'

    try {
      const result = await this.getAccountResource({ accountAddress: addr, resourceType: type })
      return BigNumber.from(result.coin.value)
    } catch (e) {
      if (e.errors) {
        e = e.errors[0]
      }
      if (e.data?.error_code === 'resource_not_found') {
        return BigNumber.from(0)
      }
      throw e
    }
  }

  async getCode (addr: string): Promise<string> {
    // TODO
    return ''
  }

  async getLogs (filter) {
    const query = `
      query QueryMesonEvents($fromBlock: numeric, $toBlock: numeric, $limit: Int) {
        meson_swaps(
          where: { block_height: { _gte: $fromBlock, _lte: $toBlock } }
          order_by: { version: desc }
          limit: $limit
        ) {
          encoded
          event
          hash
          version
          block_height
        }
      }
    `
    const data = await this.queryIndexer<{ meson_swaps: unknown[] }>({
      query: {
        query,
        variables: { fromBlock: filter.fromBlock || 0, toBlock: filter.toBlock || 1e12 },
      },
    })
    return data.meson_swaps.map(raw => _wrapAptosEvent(raw, filter.address))
  }

  async send (method, params) {
    if (method === 'eth_getBlockByNumber') {
      if (params[0] === 'latest') {
        const number = await this.getBlockNumber()
        const block = await this.getBlockByHeight({ blockHeight: number, options: { withTransactions: false } })
        return _wrapAptosBlock(block)
      } else {
        const number = parseInt(params[0])
        const block = await this.getBlockByHeight({ blockHeight: number, options: { withTransactions: params[1] } })
        return _wrapAptosBlock(block)
      }
    } else if (method === 'eth_getBlockByHash') {
      if (params[0] === 'n/a') {
        return {}
      }
      const number = parseInt(params[0])
      const block = await this.getBlockByHeight({ blockHeight: number, options: { withTransactions: params[1] } })
      return _wrapAptosBlock(block)
    } else if (method === 'eth_getTransactionByHash') {
      if (params[0].startsWith('0x')) {
        return _wrapAptosTx(await this.getTransactionByHash({ transactionHash: params[0] }))
      }
      return _wrapAptosTx(await this.getTransactionByVersion({ ledgerVersion: params[0] }))
    } else if (method === 'eth_getTransactionReceipt') {
      if (params[0].startsWith('0x')) {
        return _wrapAptosTx(await this.getTransactionByHash({ transactionHash: params[0] }))
      }
      return _wrapAptosTx(await this.getTransactionByVersion({ ledgerVersion: params[0] }))
    }
  }

  async waitForTransaction (hash: string, confirmations?: number, timeout?: number) {

    const result = await this.callSuper('waitForTransaction', {
      transactionHash: hash,
      options: {
        checkSuccess: !!confirmations,
        timeoutSecs: (timeout || 20_000) / 1000,
      },
    })
    return _wrapAptosTx(result)
  }
}

function _wrapAptosEvent (raw, address) {
  const { transaction_block_height, transaction_version } = raw
  return {
    blockNumber: transaction_block_height,
    address,
    transactionHash: transaction_version.toString(),
  }
}

function _wrapAptosBlock (raw) {
  return {
    hash: '0x' + Number(raw.block_height).toString(16),
    parentHash: '0x' + Number(raw.block_height - 1).toString(16),
    number: raw.block_height,
    timestamp: Math.floor(raw.block_timestamp / 1000000).toString(),
    transactions: raw.transactions?.filter(tx => tx.type === 'user_transaction').map(_wrapAptosTx) || [],
  }
}

function _wrapAptosTx (raw) {
  let to = raw.payload?.function?.split('::')?.[0] || '0x'
  let payload = raw.payload

  // ad hoc for okx
  if (raw.payload?.function === '0xdd6dba734fc12f45618be09d9456dbe101698fd2eca68bb2e4e64172a122b64f::meson_adapter::xbridge_meson') {
    payload = {
      type: 'entry_function_payload',
      function: `${mesonAddress}::MesonSwap::postSwap`,
      arguments: [
        payload.arguments[7],
        payload.arguments[8],
        '1', // payload.arguments[9],
      ],
      contractAddress: to,
    }
    to = mesonAddress
  }

  return {
    blockHash: 'n/a',
    blockNumber: '',
    hash: utils.hexZeroPad(raw.hash, 32),
    from: utils.hexZeroPad(raw.sender, 32),
    to: utils.hexZeroPad(to, 32),
    value: '0',
    input: JSON.stringify(payload),
    timestamp: Math.floor(raw.timestamp / 1000000).toString(),
    status: raw.success ? '0x1' : '0x0',
  }
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type,@typescript-eslint/no-unsafe-declaration-merging
export interface AptosNetworkClient extends IMesonAptosNetworkClient {
}
