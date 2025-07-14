/**
 * @file index
 */

import { ERC20Contract, MesonContract, meson } from '@mesonfi/base'

import { CkbNetworkClient } from './client'
import { getContract } from './contract'
import { IMesonCkbFailoverNetworkClient } from './type'
import { CkbWallet, CkbWalletFromJoyId } from './wallet'

export * from './type'

export { formatAddress, isAddress, clipRecipient } from './address'

export {
  CkbNetworkClient as NetworkClient,
}

export const Wallet = {
  Constructor: CkbWallet,
  fromPrivateKey: CkbWallet.fromPrivateKey,
  fromExtension: CkbWalletFromJoyId.fromExtension,
}

export function getMesonInstance (address: string, networkClient: IMesonCkbFailoverNetworkClient): MesonContract {
  return getContract(address, meson.ABI.Meson, networkClient)
}

export function getERC20Instance (address: string, networkClient: IMesonCkbFailoverNetworkClient): ERC20Contract {
  return getContract(address, meson.ABI.ERC20, networkClient)
}
