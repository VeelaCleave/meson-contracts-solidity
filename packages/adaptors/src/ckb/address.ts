/**
 * @file formatAddress
 */

import { utils } from 'ethers'
import { config, helpers } from '@ckb-lumos/lumos'

export function isAddress (addr: string) {
  return !!addr
}

export function formatAddress (addr: string) {
  return addr
}

export function clipRecipient (recipient: string) {

  if (utils.isAddress(recipient)) {
    return recipient
  }

  const lockScript = helpers.parseAddress(recipient, {
    config: recipient.startsWith('ckb') ? config.MAINNET : config.TESTNET,
  })

  if (!lockScript.args.startsWith('0x0001')) {
    throw new Error('Recipient not supported. Please enter a JoyID address.')
  }

  return lockScript.args.replace('0x0001', '0x')
}
