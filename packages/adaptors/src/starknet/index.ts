/**
 * @file index
 */

import { ERC20Contract, meson, MesonContract } from '@mesonfi/base'
import { WithProvider } from '../types'

import { StarknetNetworkClient } from './client'
import { getContract } from './contract'
import { IMesonStarknetFailoverNetworkClient } from './type'
import { StarkExtWallet, StarkWallet } from './wallet'

import AbiMeson from './abi/Meson.json'
import AbiERC20 from './abi/ERC20.json'

export * from './type'

export { formatAddress, isAddress, clipRecipient } from './address'

export {
  StarknetNetworkClient as NetworkClient,
}

export const Wallet = {
  Constructor: StarkWallet,
  fromPrivateKey: StarkWallet.fromPrivateKey,
  fromExtension: StarkExtWallet.fromExtension,
}

export function getMesonInstance (address: string, networkClient: IMesonStarknetFailoverNetworkClient): WithProvider<MesonContract, 'starknet'> {
  return getContract(address, meson.ABI.Meson, AbiMeson, networkClient) as WithProvider<MesonContract, 'starknet'>
}

export function getERC20Instance (address: string, networkClient: IMesonStarknetFailoverNetworkClient): WithProvider<ERC20Contract, 'starknet'> {
  return getContract(address, meson.ABI.ERC20, AbiERC20, networkClient) as WithProvider<ERC20Contract, 'starknet'>
}
