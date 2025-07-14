/**
 * @file index
 */

import { ERC20Contract, MesonContract, meson } from '@mesonfi/base'

import { SolanaNetworkClient } from './client'
import { getContract } from './contract'
import { IMesonSolanaFailoverNetworkClient } from './type'
import { SolanaExtWallet, SolanaWallet } from './wallet'

export * from './type'

export { formatAddress, isAddress, clipRecipient } from './address'

export {
  SolanaNetworkClient as NetworkClient,
}

export const Wallet = {
  Constructor: SolanaWallet,
  fromPrivateKey: SolanaWallet.fromPrivateKey,
  fromExtension: SolanaExtWallet.fromExtension,
}

export function getMesonInstance (address: string, networkClient: IMesonSolanaFailoverNetworkClient): MesonContract {
  return getContract(address, meson.ABI.Meson, networkClient) as MesonContract
}

export function getERC20Instance (address: string, networkClient: IMesonSolanaFailoverNetworkClient): ERC20Contract {
  return getContract(address, meson.ABI.ERC20, networkClient) as ERC20Contract
}
