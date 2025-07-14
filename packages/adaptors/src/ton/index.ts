/**
 * @file index
 */

import { ERC20Contract, MesonContract, meson } from '@mesonfi/base'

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

export function getMesonInstance (address: string, networkClient: IMesonTonFailoverNetworkClient): MesonContract {
  return getContract(address, meson.ABI.Meson, networkClient)
}

export function getERC20Instance (address: string, networkClient: IMesonTonFailoverNetworkClient): ERC20Contract {
  return getContract(address, meson.ABI.ERC20, networkClient)
}
