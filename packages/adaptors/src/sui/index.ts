/**
 * @file index
 */

import { ERC20Contract, MesonContract, meson } from '@mesonfi/base'
import { WithProvider } from '../types'

import { SuiNetworkClient } from './client'
import { getContract } from './contract'
import { IMesonSuiFailoverNetworkClient } from './type'
import { SuiExtWallet, SuiWallet } from './wallet'

export * from './type'

export { formatAddress, isAddress, clipRecipient } from './address'

export {
  SuiNetworkClient as NetworkClient,
}

export const Wallet = {
  Constructor: SuiWallet,
  fromPrivateKey: SuiWallet.fromPrivateKey,
  fromExtension: SuiExtWallet.fromExtension,
}

export function getMesonInstance (address: string, networkClient: IMesonSuiFailoverNetworkClient): WithProvider<MesonContract, 'sui'> {
  return getContract(address, meson.ABI.Meson, networkClient) as WithProvider<MesonContract, 'sui'>
}

export function getERC20Instance (address: string, networkClient: IMesonSuiFailoverNetworkClient): WithProvider<ERC20Contract, 'sui'> {
  return getContract(address, meson.ABI.ERC20, networkClient) as WithProvider<ERC20Contract, 'sui'>
}
