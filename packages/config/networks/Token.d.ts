export type MesonfiAddressFormat =
    'ethers'
    | 'bitcoin'
    | 'tron'
    | 'aptos'
    | 'sui'
    | 'solana'
    | 'starknet'
    | 'ckb'
    | 'ton';

export interface IMesonfiTokenData {

    tokenIndex: number;

    symbol: string;

    name: string;

    icon?: string;

    addr: string;

    decimals: number;

    link?: string;
}

export interface IMesonfiNetworkNativeCurrency {

    symbol: string;

    decimals: number;

    name?: string;
}

export interface IMesonfiNetworkMetadata {
    tx_hash_siglock?: string;
    tx_hash_refcell?: string;
    tx_hash_joyid?: string;
    tx_hash_xudt?: string;
    code_hash_refcell?: string;
    code_hash_xudt?: string;
    pools?: Array<Array<number | string>>;
}

export interface IMesonfiNetworkData {

    id: string;

    name: string;

    alias: string;

    chainId: string;

    explorer?: string;

    slip44: string;

    shortSlip44: string;

    addressFormat: MesonfiAddressFormat;

    url: string;

    mesonAddress: string;

    nativeCurrency?: IMesonfiNetworkNativeCurrency;

    extensions: string[];

    metadata?: IMesonfiNetworkMetadata;

    tokens: IMesonfiTokenData[];
}


export interface IMesonfiTokenDataWithPartner extends IMesonfiTokenData {

    disabled?: boolean;

    partner?: string;
}

export interface IMesonfiNetworkDataWithPartner extends Omit<IMesonfiNetworkData, 'tokens'> {

    disabled?: boolean;

    tokens: IMesonfiTokenDataWithPartner[];
}
