/**
 * @file client
 */
import { BigNumber, utils } from 'ethers'
import { SuiClient, type SuiTransactionBlockResponse } from '@mysten/sui/client'

import { IMesonNetwork } from '@mesonfi/base'

import { MesonNetworkClientBase } from '../MesonNetworkClientBase'
import { MesonData } from '../types'

import { IMesonSuiNetworkClient } from './type'

const mesonAddress = '0x371a30d40fcc357a37d412c4750a57303d58c9482e5f51886e46f7bf774028f3'

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export class SuiNetworkClient extends MesonNetworkClientBase<'sui'> implements IMesonSuiNetworkClient {

  public readonly nodeUrl = '[Sui nodeUrl not available]'

  constructor (url: string, network: IMesonNetwork) {

    super(url, network)

    return this.inherit(SuiClient, [{ url }])
  }

  async getBlockInfo () {

    const total = await this.getTotalTransactionBlocks()
    const { nextCursor } = await this.queryTransactionBlocks({ limit: 1 })
    const tb = await this.getTransactionBlock({ digest: nextCursor })

    return {
      lastBlockNumber: total.toString(),
      lastBlockTimestamp: Math.floor(Number(tb.timestampMs) / 1e3).toString(),
    }
  }

  public async _detectNetwork (): Promise<string> {
    return await this.getRpcApiVersion()
  }

  public async getBlockNumber () {

    const { lastBlockNumber } = await this.getBlockInfo()

    return Number(lastBlockNumber)
  }

  public async getGasPrice () {
    return BigNumber.from(0)
  }

  public async _getTokenBalance (addr: string, coinType?: string): Promise<BigNumber> {
    const data = await this.callSuper('getBalance', { owner: addr, coinType })
    return BigNumber.from(data.totalBalance)
  }

  public async getBalance (addr: string) {
    return this._getTokenBalance(addr)
  }

  public async getCode (addr: string): Promise<string> {
    return ''
  }

  public async getLogs (filter: MesonData) {

    const data = await this.queryTransactionBlocks({
      filter: { InputObject: filter.address },
      order: 'descending',
    })

    return data.data.map(({ digest }) => ({ transactionHash: digest }))
  }

  public async send (method: string, params: MesonData) {
    if (method === 'eth_getBlockByNumber') {
      if (params[0] === 'latest') {
        return this._getTransactionBlock(mesonAddress)
      }
    } else if (method === 'eth_getBlockByHash') {
      if (params[0] === 'n/a') {
        return {}
      }
      return this._getTransactionBlock(mesonAddress, params[0])
    } else if (method === 'eth_getTransactionByHash' || method === 'eth_getTransactionReceipt') {
      return await this.waitForTransaction(params[0])
    }
  }

  async waitForTransaction (digest: string, confirmations?: number, timeout?: number) {
    const txRes = await this.getTransactionBlock({ digest, options: { showInput: true } })
    return this._wrapSuiTx(txRes)
  }

  private async _getTransactionBlock (digest: string, cursor = null) {
    const result = await this.queryTransactionBlocks({
      filter: { InputObject: digest },
      options: { showInput: true },
      limit: 2,
      cursor,
    })
    const txbs = result.data || []
    return {
      hash: txbs[0]?.digest,
      parentHash: result.nextCursor,
      number: '',
      timestamp: Math.floor(Number(txbs[0]?.timestampMs) / 1000).toString(),
      transactions: txbs.map(tx => this._wrapSuiTx(tx)),
    }
  }

  public _wrapSuiTx (txRes: SuiTransactionBlockResponse) {
    const moveCalls = this._moveCallsFromTxResponse(txRes)

    return {
      blockHash: 'n/a',
      blockNumber: '',
      hash: txRes.digest,
      from: utils.hexZeroPad(txRes.transaction?.data.sender || '0x', 32),
      to: moveCalls?.[0]?.package,
      value: '0',
      input: JSON.stringify(moveCalls),
      timestamp: Math.floor(Number(txRes.timestampMs) / 1000).toString(),
      status: txRes.errors?.length ? '0x0' : '0x1',
    }
  }

  private _moveCallsFromTxResponse (txRes: SuiTransactionBlockResponse) {
    const txData = txRes.transaction?.data.transaction
    if (txData?.kind === 'ProgrammableTransaction') {
      return txData.transactions.map(tx => {
        if ('MoveCall' in tx) {
          const {
            module,
            function: functionName,
            arguments: _arguments,
            type_arguments: typeArguments,
          } = tx.MoveCall
          const packageName = utils.hexZeroPad(tx.MoveCall.package || '0x', 32)
          return {
            package: packageName,
            target: `${packageName}::${module}::${functionName}`,
            arguments: _arguments.map(arg => {
              if (arg !== 'GasCoin' && 'Input' in arg) {
                const input = txData.inputs[arg.Input]
                if (input.type === 'pure') {
                  if (input.valueType === 'vector<u8>') {
                    let value: any = input.value
                    if (typeof value === 'string') {
                      value = utils.toUtf8Bytes(value)
                    }
                    return utils.hexlify((value as MesonData))
                  } else {
                    return input.value
                  }
                } else if (input.type === 'object') {
                  return input.objectId
                }
              }

              return undefined
            }),
            typeArguments,
          }
        }

        return undefined
      }).filter(Boolean)
    }
  }
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type,@typescript-eslint/no-unsafe-declaration-merging
export interface SuiNetworkClient extends IMesonSuiNetworkClient {

}
