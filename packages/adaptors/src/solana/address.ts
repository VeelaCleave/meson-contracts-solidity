/**
 * @file formatAddress
 */

import { PublicKey as SolPublicKey } from '@solana/web3.js'
import { utils } from 'ethers'

export function formatAddress (addr: string): string {
  try {
    return new SolPublicKey(addr).toString()
  } catch {
    return ''
  }
}

export function isAddress (addr: string): boolean {
  return !!formatAddress(addr)
}

export function clipRecipient (recipient: string) {

  if (utils.isAddress(recipient)) {
    return recipient
  }

  return utils.hexlify(utils.base58.decode(recipient)).substring(0, 42)
}
