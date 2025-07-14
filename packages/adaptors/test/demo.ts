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
  getRpcURLs: () => ({
    'aptos': [
      'https://api.mainnet.aptoslabs.com/v1'
    ],
    'eth': [
      'https://eth-mainnet.public.blastapi.io'
    ]
  }),
  presets: meson.useNetworks({})
});

async function main() {

  await manager.waitForRpcStatusReady();

  const network = manager.presets.getNetworkByNetworkId('zklink');
  const networkClient = manager.getFailoverNetworkClient(network.networkId);

  if (networkClient.addressFormat === 'aptos') {
    const network = await networkClient._detectNetwork();
  }

  console.log(await networkClient.getBlockInfo());
  console.log(await networkClient.getGasPrice());

  const contract = manager.getMesonInstance(network.mesonAddress, network.networkId);

  console.log(await contract.getSupportedTokens())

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
