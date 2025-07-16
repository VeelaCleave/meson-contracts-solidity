/**
 * @file index
 */

import { ERC20Contract, MesonContract, meson } from '@mesonfi/base'
import { WithProvider } from '../types'

import { AptosNetworkClient } from './client'
import { getContract } from './contract'
import { IMesonAptosFailoverNetworkClient } from './type'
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

export function getMesonInstance (address: string, networkClient: IMesonAptosFailoverNetworkClient): WithProvider<MesonContract, 'aptos'> {
  return getContract(address, meson.ABI.Meson, networkClient)
}

export function getERC20Instance (address: string, networkClient: IMesonAptosFailoverNetworkClient): WithProvider<ERC20Contract, 'aptos'> {
  return getContract(address, meson.ABI.ERC20, networkClient)
}
