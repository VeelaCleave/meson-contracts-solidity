/**
 * @file formatAddress
 */

import { utils } from 'ethers'
import { Address as TonAddress } from '@ton/core'

export function formatAddress (addr: string) {
  try {
    return TonAddress.parseFriendly(addr).address.toString({ bounceable: false })
  } catch {
    return ''
  }
}

export function isAddress (addr: string) {
  return !!formatAddress(addr)
}

export function clipRecipient (recipient: string) {

  if (utils.isAddress(recipient)) {
    return recipient
  }

  return '0x' + TonAddress.parse(recipient).toRaw().toString('hex').substring(0, 40)
}
