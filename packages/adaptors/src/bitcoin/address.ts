/**
 * @file formatAddress
 */

import { utils } from 'ethers'
import * as btclib from 'bitcoinjs-lib'

export function parseAddress (addr: string) {
  try {
    const result = btclib.address.fromBech32(addr)
    return { addr, format: 'bech32', hex: '0x' + result.data.toString('hex') }
  } catch {
  }

  try {
    const result = btclib.address.fromBase58Check(addr)
    return { addr, format: 'base58', hex: '0x' + result.hash.toString('hex') }
  } catch {
  }
}

export function formatAddress (addr: string): string {
  return parseAddress(addr)?.addr
}

export function isAddress (addr: string) {
  return !!formatAddress(addr)
}

export function clipRecipient (recipient: string) {

  if (utils.isAddress(recipient)) {
    return recipient
  }

  const parsed = parseAddress(recipient)

  if (!parsed) {
    throw new Error('Invalid bitcoin address')
  }

  return parsed.hex.substring(0, 42)
}
