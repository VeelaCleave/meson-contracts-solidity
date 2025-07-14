/**
 * @file index
 */

import { ERC20Contract, MesonContract, meson } from '@mesonfi/base'

import { AptosNetworkClient } from './client'
import { getContract } from './contract'
import { IMesonAptosFailoverNetworkClient, IMesonAptosNetworkClient } from './type'
import { AptosExtWallet, AptosWallet } from './wallet'

export * from './type'

export { formatAddress, isAddress, clipRecipient } from './address'

export {
  AptosNetworkClient as NetworkClient,
}

export const Wallet = {
  Constructor: AptosWallet,
  fromPrivateKey: AptosWallet.fromPrivateKey,
  fromExtension: AptosExtWallet.fromExtension,
}

export function getMesonInstance (address: string, networkClient: IMesonAptosFailoverNetworkClient): MesonContract {
  return getContract(address, meson.ABI.Meson, networkClient)
}

export function getERC20Instance (address: string, networkClient: IMesonAptosFailoverNetworkClient): ERC20Contract {
  return getContract(address, meson.ABI.ERC20, networkClient)
}
