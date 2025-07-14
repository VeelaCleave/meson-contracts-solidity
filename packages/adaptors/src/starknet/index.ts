/**
 * @file index
 */

import { ERC20Contract, MesonContract } from '@mesonfi/base'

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

export function getMesonInstance (address: string, networkClient: IMesonStarknetFailoverNetworkClient): MesonContract {
  return getContract(address, AbiMeson, networkClient) as MesonContract
}

export function getERC20Instance (address: string, networkClient: IMesonStarknetFailoverNetworkClient): ERC20Contract {
  return getContract(address, AbiERC20, networkClient) as ERC20Contract
}
