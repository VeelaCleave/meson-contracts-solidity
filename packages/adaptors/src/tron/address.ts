/**
 * @file formatAddress
 */

import TronWeb from 'tronweb'

export function isAddress (addr: string): boolean {
  return TronWeb.isAddress(addr)
}

export function formatAddress (addr: string): string {
  return TronWeb.address.fromHex(addr)
}

export function clipRecipient (recipient: string): string {
  return `0x${TronWeb.address.toHex(recipient).substring(2)}`
}
