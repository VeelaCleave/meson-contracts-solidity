/**
 * @file demo
 */
import {meson} from '@mesonfi/base';
import {adaptors} from '../src';
import * as aptos from '../src/aptos';
import * as bitcoin from '../src/bitcoin';
import * as ckb from '../src/ckb';
import * as ethers from '../src/ethers';
import * as solana from '../src/solana';
import * as starknet from '../src/starknet';
import * as sui from '../src/sui';
import * as ton from '../src/ton';
import * as tron from '../src/tron';

adaptors.registerAdaptorConfig('aptos', aptos);
adaptors.registerAdaptorConfig('ckb', ckb);
adaptors.registerAdaptorConfig('ethers', ethers);
adaptors.registerAdaptorConfig('starknet', starknet);
adaptors.registerAdaptorConfig('sui', sui);
adaptors.registerAdaptorConfig('bitcoin', bitcoin);
adaptors.registerAdaptorConfig('solana', solana);
adaptors.registerAdaptorConfig('ton', ton);
adaptors.registerAdaptorConfig('tron', tron);

// adaptors.registerWebSocketConstructor(WebSocket);

const manager = adaptors.useAdaptors({
  rpcManagerURL: 'https://rpcs.meson.fi',
  presets: meson.useNetworks({})
});

async function main() {

  await manager.waitForRpcStatusReady();

  const mesonClient = manager.getMesonClient('bnb');
  const networkClient = manager.getNetworkClient('bnb');
  const network = manager.presets.getNetworkByNetworkId('bnb');

  console.log(await networkClient.getBalance('0x666d6b8a44d226150ca9058beebafe0e3ac065a2'));
  console.log(await mesonClient.getTokenBalance('0x666d6b8a44d226150ca9058beebafe0e3ac065a2', 251));

  await networkClient.getBlockInfo();

  await mesonClient.ready();

  console.log(await networkClient.getBlockInfo());
  console.log(await networkClient.getGasPrice());

  const contract = mesonClient.mesonInstance;

  console.log(await contract.getSupportedTokens());

  const wallet = manager.getWalletByPrivateKey('', 'aptos');

  await wallet.sendTransaction('foo', 'bar');

  if (wallet.addressFormat === 'aptos') {
    const message = wallet.signMessage('xxx');
    console.log(message);
  }

  setInterval(() => {
    console.log(JSON.stringify(manager.rpcs.getAllHealthyRpcStatus()));
  }, 3000);
}

void main();
