/**
 * @file client
 */
import {BigNumber} from '@ethersproject/bignumber';
import {errors, providers} from 'ethers';
import {Provider as ZkProvider} from 'zksync-web3';

import {IMesonNetwork} from '@mesonfi/base';
import {MesonNetworkClientBase} from '../MesonNetworkClientBase';

import {MesonData, WebSocketConstructor} from '../types';
import {IMesonEthersNetworkClient} from './type';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
export class EthersNetworkClient extends MesonNetworkClientBase<'ethers'> implements IMesonEthersNetworkClient {

  public readonly nodeUrl: string;

  constructor(url: string, network: IMesonNetwork, WebSocket: WebSocketConstructor | null) {

    super(url, network);
    this.nodeUrl = url;
    return this.#initProviders(network, WebSocket);
  }

  public async sendTransaction(signedTransaction: string | Promise<string>): Promise<providers.TransactionResponse> {
    return new Promise((resolve, reject) => {

      const h = setTimeout(() => {
        console.log('tx_timeout');
        reject(new Error('Time out'));
      }, 10_000);

      this.callSuper('sendTransaction', signedTransaction).then(res => {
        clearTimeout(h);
        resolve(res);
      }).catch(reject);
    });
  }

  public async perform(method: string, params: MesonData) {
    try {
      return await this.callSuper('perform', method, params);
    } catch (e) {
      if (e.code === errors.CALL_EXCEPTION) {
        e.code = errors.SERVER_ERROR;
      }
      throw e;
    }
  }

  public async getBlockInfo() {

    const latestBlockResp = await this.send('eth_getBlockByNumber', ['latest', false]);

    return {
      lastBlockNumber: Number(latestBlockResp.number).toString(),
      lastBlockTimestamp: Number(latestBlockResp.timestamp).toString()
    };
  }

  public getBlockNumber(): Promise<number> {
    return this.callSuper('getBlockNumber');
  }

  public getBalance(addr: string): Promise<BigNumber> {
    return this.callSuper('getBalance', [addr]);
  }

  #initProviders(network: IMesonNetwork, WebSocket: WebSocketConstructor | null) {

    const url = this.configUrl;
    const providerNetwork = {name: network.name, chainId: Number(network.chainId)};

    if (url.startsWith('ws')) {
      const socketUrl = WebSocket ? new WebSocket(url) : url;
      return this.inherit(providers.WebSocketProvider, [socketUrl, providerNetwork]);
    }

    const connectionInfo = {
      url,
      timeout: 10_000,
      throttleLimit: 3,
      throttleCallback: async (attempt: number, url: string) => {
        console.log('[429]', url, attempt);
        return true;
      }
    };

    if (network.id.startsWith('zksync') || network.id.startsWith('zklink')) {
      return this.inherit(ZkProvider, [connectionInfo, providerNetwork]);
    }

    return this.inherit(providers.StaticJsonRpcProvider, [connectionInfo, providerNetwork]);
  }
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type,@typescript-eslint/no-unsafe-declaration-merging
export interface EthersNetworkClient extends IMesonEthersNetworkClient {
}
