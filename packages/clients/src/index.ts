/**
 * @file index
 */

import {MesonClientManager} from './lib/MesonClients';

export * from './lib/MesonClients';

export const mesonClientManager = new MesonClientManager();
