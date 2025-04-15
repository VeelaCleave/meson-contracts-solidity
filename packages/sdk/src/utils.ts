import {BigNumber, type BigNumberish, utils} from 'ethers';
import TronWeb from 'tronweb'

export function timer(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const h = setTimeout(() => {
      clearTimeout(h)
      resolve()
    }, ms)
  })
}

export function timeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    timer(ms).then(() => {
      throw new Error('Time out')
    })
  ])
}

export function getSwapId(encoded: string, initiator: string) {
  const packed = utils.solidityPack(['bytes32', 'address'], [encoded, initiator])
  return utils.keccak256(packed)
}


export function fromSwapValue(value: BigNumberish) {
    return utils.formatUnits(value || '0', 6).replace(/\.0*$/, '')
}

export function toSwapValue(amount: string) {
    return utils.parseUnits(amount || '0', 6)
}

export function subValue(v1 = '0', v2 = '0') {
    return BigNumber.from(v1).sub(v2)
}

export function initiatorFromAddress(address: string) {
    return `0x${TronWeb.address.toHex(address).substring(2)}`
}

export {tokenType, categoryFromSymbol} from '@mesonfi/config';
