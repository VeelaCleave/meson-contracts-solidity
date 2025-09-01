/**
 * @file formatAddress
 */

import { utils } from 'ethers'

export function isAddress (addr: string) {
  return !!addr
}

export function formatAddress (addr: string) {
  return utils.hexZeroPad(addr, 32)
}

export function clipRecipient (recipient: string) {

  if (utils.isAddress(recipient)) {
    return recipient
  }

  return utils.hexZeroPad(recipient, 32).substring(0, 42)
}
