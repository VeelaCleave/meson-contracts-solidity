/**
 * @file index
 */

import { ethers } from 'ethers'

import { ERC20Contract, MesonContract, meson } from '@mesonfi/base'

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

export function getMesonInstance (address: string, networkClient: IMesonEthersFailoverNetworkClient): MesonContract {
  return new ethers.Contract(address, meson.ABI.Meson, networkClient) as MesonContract
}

export function getERC20Instance (address: string, networkClient: IMesonEthersFailoverNetworkClient): ERC20Contract {
  return new ethers.Contract(address, meson.ABI.ERC20, networkClient) as ERC20Contract
}
