/**
 * @file formatAddress
 */

import { utils } from 'ethers'

export function formatAddress (addr: string) {
  const parts = addr.split('::')
  if (!parts[0].startsWith('0x')) {
    parts[0] = '0x' + parts[0]
  }
  parts[0] = utils.hexZeroPad(parts[0], 32)
  return parts.join('::')
}

export function isAddress (addr: string): boolean {
  return utils.isHexString(addr) && addr.length <= 66 && addr.length > 50
}

export function clipRecipient (recipient: string) {

  if (utils.isAddress(recipient)) {
    return recipient
  }

  return utils.hexZeroPad(recipient, 32).substring(0, 42)
}
