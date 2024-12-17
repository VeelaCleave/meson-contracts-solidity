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


export function  fromSwapValue (value: BigNumberish) {
    return utils.formatUnits(value || '0', 6).replace(/\.0*$/, '')
}

export function  toSwapValue (amount: string) {
    return utils.parseUnits(amount || '0', 6)
}

export function  subValue (v1 = '0', v2 = '0') {
    return BigNumber.from(v1).sub(v2)
}

export function  initiatorFromAddress (address: string) {
    return `0x${TronWeb.address.toHex(address).substring(2)}`
}

export function  tokenType (tokenIndex: number, pod?: boolean) {
    if (tokenIndex >= 252) {
        return 'eth'
    } else if (tokenIndex >= 248) {
        return 'bnb'
    } else if (tokenIndex >= 244) {
        return 'sol'
    } else if (tokenIndex >= 240) {
        return 'btc'
    } else if (tokenIndex >= 236) {
        return 'matic'
    } else if (tokenIndex === 191) {
        return 'gas-token'
    } else if (tokenIndex <= 64) {
        if (pod && tokenIndex <= 32 && tokenIndex > 16) {
            return 'pod'
        }
        return 'stablecoins'
    } else if (tokenIndex <= 112) {
        // [65, 112] -> [1, 24]
        return (Math.floor((tokenIndex + 1) / 2) - 32).toString()
    } else if (tokenIndex <= 128) {
        // [113, 128] -> [33, 48]
        return (tokenIndex - 80).toString()
    } else {
        return 'unknown'
    }
}

export function  categoryFromSymbol (symbol: string) {
    if (!symbol) {
        return
    }
    const lowerCaseSymbol = symbol.toLowerCase()
    if (lowerCaseSymbol.includes('eth')) {
        return 'eth'
    } else if (lowerCaseSymbol.includes('bnb')) {
        return 'bnb'
    } else if (lowerCaseSymbol.includes('sol')) {
        return 'sol'
    } else if (lowerCaseSymbol.includes('btc')) {
        return 'btc'
    } else if (lowerCaseSymbol.includes('matic')) {
        return 'matic'
    } else if (lowerCaseSymbol.includes('usdc') || lowerCaseSymbol.includes('usdbc')) {
        return 'usdc'
    } else if (lowerCaseSymbol.includes('usdt') || lowerCaseSymbol.includes('usd₮')) {
        return 'usdt'
    } else if (lowerCaseSymbol.includes('busd')) {
        return 'busd'
    } else if (lowerCaseSymbol.includes('dai')) {
        return 'dai'
    } else if (lowerCaseSymbol.includes('cusd')) {
        if (symbol === 'cUSD') {
            return 'cusd'
        } else {
            return 'tomo_cusd'
        }
    } else if (lowerCaseSymbol.includes('pod')) {
        return 'pod'
    } else {
        return lowerCaseSymbol
    }
}
