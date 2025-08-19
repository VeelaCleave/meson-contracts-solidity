import { utils } from 'ethers'
import { CallData } from 'starknet'
import v0 from './v0.json'
import v1 from './v1.json'
import execute from './execute.json'

export default function parse (calldata) {
  try {
    return parse_v0(calldata)
  } catch {
    return parse_v1(calldata)
  }
}

const parser_v0 = new CallData(v0)
function parse_v0 (calldata) {
  const result = parser_v0.parse('__execute__', calldata)
  const { calls, data } = result as { calls: any[]; data: bigint[] }
  return calls.map(({ offset, len, ...calldata }) => formatCalldata({
    ...calldata,
    data: data.slice(Number(offset), Number(offset) + Number(len)),
  }))
}

const parser_v1 = new CallData(v1)
const parser_execute = new CallData(execute)
function parse_v1 (calldata) {
  const result = parser_v1.parse('__execute__', calldata)
  return (result as any).calls.map((calldata) => {
    try {
      const executeData = parser_execute.parse('execute', calldata.data)
      const result2 = parser_execute.parse('execute_from_outside_v2', (executeData as any).calldata)
      return (result2 as any).outside_execution.calls.map(formatCalldata)
    } catch {}

    return formatCalldata(calldata)
  }).flat()
}

function formatCalldata (calldata) {
  return {
    to: utils.hexZeroPad(calldata.to, 32),
    selector: utils.hexZeroPad(calldata.selector, 32),
    data: calldata.data.map(d => utils.hexlify(d)),
  }
}
