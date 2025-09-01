/**
 * @file address
 */
import { utils } from 'ethers'

export function formatAddress (addr: string) {
  if (utils.isAddress(addr)) {
    return utils.getAddress(addr).toLowerCase()
  } else {
    return addr
  }
}

export function isAddress (addr: string): boolean {
  return utils.isHexString(addr) && utils.isAddress(addr)
}

export function clipRecipient (recipient: string): string {
  return recipient
}
