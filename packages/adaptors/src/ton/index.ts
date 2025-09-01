/**
 * @file index
 */

import { ERC20Contract, MesonContract, meson } from '@mesonfi/base'
import { WithProvider } from '../types'

import { TonNetworkClient } from './client'
import { getContract } from './contract'
import { IMesonTonFailoverNetworkClient } from './type'
import { TonExtWallet, TonWallet } from './wallet'

export * from './type'

export { formatAddress, isAddress, clipRecipient } from './address'

export {
  TonNetworkClient as NetworkClient,
}

export const Wallet = {
  Constructor: TonWallet,
  fromPrivateKey: TonWallet.fromPrivateKey,
  fromExtension: TonExtWallet.fromExtension,
}

export function getMesonInstance (address: string, networkClient: IMesonTonFailoverNetworkClient): WithProvider<MesonContract, 'ton'> {
  return getContract(address, meson.ABI.Meson, networkClient)
}

export function getERC20Instance (address: string, networkClient: IMesonTonFailoverNetworkClient): WithProvider<ERC20Contract, 'ton'> {
  return getContract(address, meson.ABI.ERC20, networkClient)
}
