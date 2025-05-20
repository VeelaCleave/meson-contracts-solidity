/**
 * @file index
 */

export interface IMesonNetworkStatus {
  networkId: string;
  current?: boolean;
  url: string;
  healthy: boolean;
  latency?: number;
  error?: string;
  lastBlockNumber?: string;
  lastBlockTimestamp?: string;
  gasPrice?: string;
}
