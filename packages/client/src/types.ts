/**
 * @file index
 */
import type { BigNumber } from '@ethersproject/bignumber'
import {
  IMesonFailoverNetworkClient, IMesonNetworkClient,
  IMesonWallet,
  IMesonWalletWithExtension,
  MesonData,
  WithProvider,
} from '@mesonfi/adaptors'
import {
  ERC20Contract, IMesonBalance,
  IMesonNetwork,
  MesonAddressFormat,
  MesonContract,
} from '@mesonfi/base'
import type { CallOverrides } from 'ethers'

export interface IMesonTokenWithAddress {
  tokenIndex: number
  addr: string
}

export interface IMesonClient<T extends MesonAddressFormat = MesonAddressFormat> {
  readonly mesonInstance: WithProvider<MesonContract, T>
  readonly provider: IMesonFailoverNetworkClient<T>
  readonly network: IMesonNetwork
  readonly networkId: string
  readonly addressFormat: T
  readonly address: string

  ready(overrides?: CallOverrides): Promise<IMesonTokenWithAddress[]>

  getTokenBalance(addr: string, tokenIndex: number): Promise<IMesonBalance>

  getBalance(addr: string): Promise<BigNumber>

  getBalanceInPool(owner: string, tokenIndex: number): Promise<IMesonBalance>

  getTokenContract(tokenAddr: string): WithProvider<ERC20Contract>

  getAllowance(address: string, tokenIndex: number): Promise<IMesonBalance>

  formatAddress(addr: string): string

  serviceFeeCollected(tokenIndex: number, overrides?: CallOverrides): Promise<IMesonBalance>

  ownerOfPool(poolIndex: number, overrides?: CallOverrides): Promise<string>
}

export interface IMesonClients {

  isAddress(addressFormat: MesonAddressFormat, address: string): boolean

  formatAddress(addressFormat: MesonAddressFormat, address: string): string

  clipRecipient(addressFormat: MesonAddressFormat, recipient: string): string

  getFailoverNetworkClient<T extends MesonAddressFormat = MesonAddressFormat>(networkId: string, force?: boolean): IMesonFailoverNetworkClient<T>

  getNetworkClient<T extends MesonAddressFormat = MesonAddressFormat>(networkId: string, url?: string): IMesonNetworkClient<T>

  getWalletByPrivateKey<T extends MesonAddressFormat = MesonAddressFormat>(privateKey: string, networkId: string): IMesonWallet<T>

  getWalletFromExtension<T extends MesonAddressFormat = MesonAddressFormat>(ext: MesonData, networkId: string): IMesonWalletWithExtension<T>

  getMesonInstance(networkId: string): WithProvider<MesonContract>

  getERC20Instance(tokenAddr: string, networkId: string): WithProvider<ERC20Contract>

  getMesonClient<T extends MesonAddressFormat = MesonAddressFormat>(networkId: string): IMesonClient<T>

  getMesonInstanceByWallet<T extends MesonAddressFormat = MesonAddressFormat>(wallet: IMesonWallet<T> | IMesonWalletWithExtension<T>): WithProvider<MesonContract, T>

  getERC20InstanceByWallet<T extends MesonAddressFormat = MesonAddressFormat>(address: string, wallet: IMesonWallet<T> | IMesonWalletWithExtension<T>): WithProvider<ERC20Contract, T>

  getMesonClientByWallet<T extends MesonAddressFormat = MesonAddressFormat>(wallet: IMesonWallet<T> | IMesonWalletWithExtension<T>): IMesonClient<T>
}
