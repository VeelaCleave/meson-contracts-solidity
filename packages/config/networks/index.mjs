import mainnets from './mainnets.json' assert {type: 'json'};
import testnets from './testnets.json' assert {type: 'json'};
import v0_mainnets from './v0/mainnets.json' assert {type: 'json'};
import v0_testnets from './v0/testnets.json' assert {type: 'json'};
import category from './category.json' assert {type: 'json'};

function tokenCategory(i) {

    if (category[i]) {
        return category[i];
    }
    return 'unsupported';
}

function tokenType(tokenIndex, pod = false) {

    if (tokenIndex >= 252) {
        return 'eth';
    }

    if (tokenIndex >= 248) {
        return 'bnb';
    }

    if (tokenIndex >= 244) {
        return 'sol';
    }

    if (tokenIndex >= 240) {
        return 'btc';
    }

    if (tokenIndex >= 236) {
        return 'matic';
    }

    if (tokenIndex === 191) {
        return 'gas-token';
    }

    if (tokenIndex <= 64) {
        if (pod && tokenIndex <= 32 && tokenIndex > 16) {
            return 'pod';
        }
        return 'stablecoins';
    }

    if (tokenIndex <= 112) {
        // [65, 112] -> [1, 24]
        return (Math.floor((tokenIndex + 1) / 2) - 32).toString();
    }

    if (tokenIndex <= 128) {
        // [113, 128] -> [33, 48]
        return (tokenIndex - 80).toString();
    }

    return 'unknown';
}

function iconFromToken(token) {

    if (token.icon) {
        return token.icon;
    }

    return tokenCategory(token.tokenIndex);
}

const TOKEN_CATEGORY_TYPE_MAP = Object.entries(category).reduce((acc, [key, value]) => {
    acc[value] = acc[value] == null ? tokenType(+key) : acc[value];
    return acc;
}, []);

function getTokenTypeFromCategory(tokenCategory) {
    return TOKEN_CATEGORY_TYPE_MAP[tokenCategory] || 'unknown';
}

export {
    mainnets,
    testnets,
    v0_mainnets,
    v0_testnets,
    tokenCategory,
    tokenType,
    iconFromToken,
    getTokenTypeFromCategory
};
