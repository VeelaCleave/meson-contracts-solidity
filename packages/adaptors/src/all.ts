/**
 * @file all
 */

import * as adaptors from './adaptors'

import * as aptos from './aptos'
import * as bitcoin from './bitcoin'
import * as ckb from './ckb'
import * as ethers from './ethers'
import * as solana from './solana'
import * as starknet from './starknet'
import * as sui from './sui'
import * as tron from './tron'
import * as ton from './ton'

export function initAdaptors () {
  adaptors.registerAdaptorConfig('aptos', aptos)
  adaptors.registerAdaptorConfig('bitcoin', bitcoin)
  adaptors.registerAdaptorConfig('ckb', ckb)
  adaptors.registerAdaptorConfig('ethers', ethers)
  adaptors.registerAdaptorConfig('solana', solana)
  adaptors.registerAdaptorConfig('starknet', starknet)
  adaptors.registerAdaptorConfig('sui', sui)
  adaptors.registerAdaptorConfig('tron', tron)
  adaptors.registerAdaptorConfig('ton', ton)
}

export {
  adaptors,
}

export * from './types'

export type { MesonAdaptorConfigManager } from './MesonAdaptorConfigManager'

export type * from './aptos/type'
export type * from './bitcoin/type'
export type * from './ckb/type'
export type * from './ethers/type'
export type * from './solana/type'
export type * from './starknet/type'
export type * from './sui/type'
export type * from './ton/type'
export type * from './tron/type'
