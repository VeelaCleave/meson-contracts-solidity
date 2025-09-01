/**
 * @file index
 */

import { ethers } from 'ethers'

import { ERC20Contract, MesonContract, meson } from '@mesonfi/base'
import { MesonData, WithProvider } from '../types'

import { EthersNetworkClient } from './client'
import { IMesonEthersFailoverNetworkClient } from './type'
import { fromExtension, fromPrivateKey } from './wallet'

export * from './type'

export { formatAddress, isAddress, clipRecipient } from './address'

export {
  EthersNetworkClient as NetworkClient,
}

export const Wallet = {
  Constructor: ethers.Wallet,
  fromPrivateKey,
  fromExtension,
}

export function getMesonInstance (address: string, networkClient: IMesonEthersFailoverNetworkClient): WithProvider<MesonContract, 'ethers'> {
  return new ethers.Contract(address, meson.ABI.Meson, networkClient) as MesonData
}

export function getERC20Instance (address: string, networkClient: IMesonEthersFailoverNetworkClient): WithProvider<ERC20Contract, 'ethers'> {
  return new ethers.Contract(address, meson.ABI.ERC20, networkClient) as MesonData
}
