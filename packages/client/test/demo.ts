/**
 * @file demo
 */

import {initAdaptors} from '@mesonfi/adaptors/src/all';
import {useMesonNode} from '../src/node';

initAdaptors();

const {clients, rpcs, waitForRpcStatusReady, init} = useMesonNode({
  rpcManagerURL: 'https://rpcs.meson.fi'
});

async function main() {

  await init();
  await waitForRpcStatusReady();

  const mesonClient = clients.getMesonClient('bnb');
  const networkClient = clients.getNetworkClient('bnb');

  console.log(await networkClient.getBalance('0x666d6b8a44d226150ca9058beebafe0e3ac065a2'));
  console.log(await mesonClient.getTokenBalance('0x666d6b8a44d226150ca9058beebafe0e3ac065a2', 251));

  await networkClient.getBlockInfo();

  await mesonClient.ready();

  console.log(await networkClient.getBlockInfo());
  console.log(await networkClient.getGasPrice());

  const contract = mesonClient.mesonInstance;

  console.log(await contract.getSupportedTokens());

  const wallet = clients.getWalletByPrivateKey('', 'aptos');

  await wallet.sendTransaction('foo', 'bar');

  if (wallet.addressFormat === 'aptos') {
    const message = wallet.signMessage('xxx');
    console.log(message);
  }

  setInterval(() => {
    console.log(JSON.stringify(rpcs.getAllHealthyRpcStatus()));
  }, 3000);
}

void main();
