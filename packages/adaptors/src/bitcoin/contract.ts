/**
 * @file getContract
 */
import { meson } from '@mesonfi/base'
import { BigNumber } from 'ethers'
import { MesonData } from '../types'
import { IMesonBitcoinFailoverNetworkClient } from './type'
import { BtcWallet } from './wallet'

export function getContract (address: string, abi: MesonData, adaptor: IMesonBitcoinFailoverNetworkClient | BtcWallet) {

  const networkClient = adaptor instanceof BtcWallet ? adaptor.networkClient : adaptor

  return new Proxy({}, {
    get (target, prop: string) {
      if (prop === 'address') {
        return address
      } else if (prop === 'provider') {
        return adaptor
      } else if (prop === 'signer') {
        if (adaptor instanceof BtcWallet) {
          return adaptor
        }
        throw new Error('BtcContract doesn\'t have a signer.')
      } else if (prop === 'interface') {
        return {
          format: () => abi,
          parseTransaction: () => {
            // tx.data
            return { name: '', args: [] }
          },
        }
      } else if (['queryFilter', 'on', 'removeAllListeners'].includes(prop)) {
        return () => {
        }
      } else if (prop === 'connect') {
        return (wallet: BtcWallet) => getContract(address, abi, wallet)
      } else if (prop === 'filters') {
        throw new Error('BtcContract.filters not implemented')
      } else if (prop === 'pendingTokenBalance') {
        return async (tokenIndex: number) => {
        }
      }

      const method = abi.find(item => item.name === prop)
      if (method?.type === 'function') {

        if (['view', 'pure'].includes(method.stateMutability)) {
          return async (...args) => {
            // ERC20 like
            if (prop === 'name') {
              return 'Bitcoin'
            } else if (prop === 'symbol') {
              return 'BTC'
            } else if (prop === 'decimals') {
              return 8
            } else if (prop === 'balanceOf') {
              return await networkClient.getBalance(args[0])
            } else if (prop === 'allowance') {
              return BigNumber.from(2).pow(128).sub(1)
            }

            // Meson
            if (prop === 'getShortCoinType') {
              return '0x0000'
            } else if (prop === 'getSupportedTokens') {
              return { tokens: ['0x0000000000000000000000000000000000000001'], indexes: [243] }
            } else if (prop === 'poolTokenBalance') {
              const balance = await networkClient.getBalance(address)
              return balance.div(100) // decimals 8 -> 6
            } else if (prop === 'serviceFeeCollected') {
              return BigNumber.from(0)
            }
          }
        } else {
          return async (...args) => {
            let options
            if (args.length > method.inputs.length) {
              options = args.pop()
            }

            const swap = meson.Swap.decode(args[0])
            if (prop === 'directRelease') {
              const [encoded, _r, _yParityAndS, initiator, recipient] = args
              const swapId = meson.getSwapId(encoded, initiator)
              return await (adaptor as BtcWallet).sendTransaction({
                encoded,
                swapId, // TODO: deprecated
                to: recipient,
                value: swap.amount.sub(swap.fee).mul(100).toNumber(),
              })
            } else if (prop === 'directExecuteSwap') {
              const [encoded] = args
              return await (adaptor as BtcWallet).sendTransaction({
                encoded,
                to: address,
                value: swap.amount.mul(100).toNumber(),
              })
            } else {
              throw new Error(`Method ${prop} is not implemented.`)
            }
          }
        }
      }
    },
  })
}
