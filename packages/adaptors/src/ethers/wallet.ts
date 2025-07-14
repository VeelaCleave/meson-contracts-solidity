import { ethers } from 'ethers'
import { MesonData } from '../types'
import {
  IMesonEthersFailoverNetworkClient,
  IMesonEthersWallet,
  IMesonEthersWalletWithExtension,
} from './type'

export function fromPrivateKey (privateKey: string, networkClient: IMesonEthersFailoverNetworkClient): IMesonEthersWallet {

  const addressFormat = 'ethers' as const

  if (!privateKey) {
    const wallet = ethers.Wallet.createRandom()
    return Object.assign(wallet.connect(networkClient), { networkClient, addressFormat })
  }

  return Object.assign(new ethers.Wallet(privateKey, networkClient), { networkClient, addressFormat })
}

export function fromExtension (ext: MesonData, networkClient: IMesonEthersFailoverNetworkClient): IMesonEthersWalletWithExtension {

  const addressFormat = 'ethers' as const

  return Object.assign(ext.signer, { networkClient, addressFormat })
}
