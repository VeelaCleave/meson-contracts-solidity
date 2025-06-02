# Tools and Configs of Meson Smart Contract

This is a toolkit for Meson Smart Contract, which includes the following:

- Contract Abis
- Supported Networks and Tokens
- Useful library classes and helper functions

## Install

To install the base package, run:

```bash
npm install @mesonfi/base
```

or yarn

```bash
yarn add @mesonfi/base
```

Notice: the minimum version of `@mesonfi/base` is `1.27.1`, you must use other meson packages with the same version or
higher.

## Base Usage

If you only want to use `@mesonfi/base` in your project without custom network or token configuration, you can use it
like this:

```javascript
import {mesonBase} from '@mesonfi/base';

mesonBase.timer(10 * 1000).then(async () => {
    const type = mesonBase.getTokenType(33);
    const category = mesonBase.getTokenCategory(33);
    const MeonAbi = mesonBase.ABI.Meson;
})

```

below are all the available classes and functions in `@mesonfi/base`:

### Useful Classes

- mesonBase.Rpcs: class to get healthy RPCs supported by Meson, it can be used to do contract interaction for all
  supported network.

```javascript

import {mesonBase} from '@mesonfi/base';

const demo = async () => {

    const rpcs = new mesonBase.Rpcs('http://path.to/rpc');

    await rpcs.refreshAllRpcStatus();

    console.log(rpcs.getAllHealthyRpcStatus());
}
```

### Useful Functions

- mesonBase.getTokenType: function to get the token type which is defined in Meson Smart Contract.
- mesonBase.getTokenCategory: function to get the token category which is defined in Meson Smart Contract.
- mesonBase.getTokenTypeFromCategory: function to get the token type from the token category.
- mesonBase.isAddressFormat: function to check if the provided address format is valid for Meson Smart Contract.
- mesonBase.isCoreTokenIndex: function to check if the provided token index is a core token index in Meson Smart Contract.
- mesonBase.initiatorFromAddress: function to get the initiator address from the provided address.
- mesonBase.fromSwapValue and mesonBase.toSwapValue: functions to convert the swap value between Meson Smart Contract
  and the frontend.
- mesonBase.getSwapId: function to get the swap ID by combining the initiator address and the encoded swap data.
- mesonBase.formatSaltHeader and mesonBase.parseSaltHeader: functions to format and parse the salt header for swaps.
- mesonBase.formatBalance: function to format the balance value to a human-readable string.
- mesonBase.getIconFromToken: function to get the icon name from the token data, then you can get the token image from
  `https://static.meson.fi/icon/token/${name}.png`
- mesonBase.timer and mesonBase.timeout: tools to create a timer or timeout for async operations.

### Useful Constants

- mesonBase.CONSTANTS.AddressFormat: constants for the address format used in Meson Smart Contract.
- mesonBase.CONSTANTS.CategoryTokenMap: a map of token indexes to the token categories.
- mesonBase.CONSTANTS.ADDRESS_ONE: the core token address in Meson Smart Contract.
- mesonBase.CONSTANTS.ADDRESS_ZERO: the zero address in Meson Smart Contract.

### Useful Configs

- mesonBase.ABI.Meson: the ABI of the Meson Smart Contract.
- mesonBase.ABI.ERC20: the ABI of the ERC20 token contract.
- mesonBase.Networks.Mainnets: All supported mainnet networks and tokens.
- mesonBase.Networks.Testnets: All supported testnet networks and tokens.
- mesonBase.Networks.V0Mainnets: All supported mainnet networks and tokens in v0 version.
- mesonBase.Networks.V0Testnets: All supported testnet networks and tokens in v0 version.

## Advanced Usage

`@mesonfi/base` also provides a toolkit for manage networks and tokens, which provides more flexibility for your project
including: helper functions, network or token maps and TypeScript support.

### Customize your Networks and Tokens

To customize your networks and tokens, you have 2 ways:

- use `mesonBase.use`: this function will replace the default networks and tokens with your custom ones.

```javascript

import {mesonBase} from '@mesonfi/base';

// this is the default config for meson website
mesonBase.use({
    useTestnet: false,
    v0: false,
    withDisabled: false,
    disabledChains: [],
    allowEmptyTokens: false,
    networkMatcher: (partner) => {
        return !partner || partner.startsWith('^');
    }
});

// After you can
const networks = mesonBase.getNetworks();
const network = mesonBase.getNetworkByNetworkId('eth');
const tokens = network.tokens;
const coreToken = network.getCoreToken();
```

- use `mesonBase.useNetworks`: this function will create a new MesonBase instance with your custom networks and tokens.

```javascript

import {mesonBase} from '@mesonfi/base';

// this is the default config for explorer and backend.
const presets = mesonBase.useNetworks({
    useTestnet: false,
    v0: false,
    withDisabled: true,
    disabledChains: [],
    allowEmptyTokens: true,
});

// After you can
const networks = presets.getNetworks();
const network = presets.getNetworkByNetworkId('eth');
const tokens = presets.tokens;
const coreToken = presets.getCoreToken();
```

`mesonBase.useNetworks` can be used when you want to create a new instance of `MesonBase`  which is different from the
website.
