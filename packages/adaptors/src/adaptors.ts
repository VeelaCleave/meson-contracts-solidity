/**
 * @file index
 */
import { type MesonAddressFormat } from '@mesonfi/base'
import { adaptorConfigs } from './MesonAdaptorConfigManager'
import { IMesonAdaptorConfig, WebSocketConstructor } from './types'

export const registerWebSocketConstructor: (WebSocketConstructor: WebSocketConstructor) => void = adaptorConfigs.registerWebSocketConstructor.bind(adaptorConfigs)

export const registerAdaptorConfig: <T extends MesonAddressFormat> (addressFormat: T, adaptor: IMesonAdaptorConfig<T>) => void = adaptorConfigs.registerAdaptorConfig.bind(adaptorConfigs)

export const getAdaptorConfig: <T extends MesonAddressFormat> (addressFormat: MesonAddressFormat) => IMesonAdaptorConfig<T> = adaptorConfigs.getAdaptorConfig.bind(adaptorConfigs)

export { MesonAdaptorManager } from './MesonAdaptorManager'
export { MesonRpcMonitor } from './MesonRpcMonitor'
export { MesonSigner, RemoteSwapSigner, NonEcdsaRemoteSwapSigner, EthersWalletSwapSigner } from './MesonSigner'
