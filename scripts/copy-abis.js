const fs = require('fs');

const pairs = [[
    'artifacts/contracts/Meson.sol/Meson.json',
    'packages/config/abis/MesonAbi.json'
], [
    'artifacts/contracts/test/MockToken.sol/MockToken.json',
    'packages/config/abis/ERC20Abi.json'
]];

pairs.forEach(([from, to]) => {

    const content = fs.readFileSync(from, 'utf-8');
    const json = JSON.parse(content);

    const result = JSON.stringify({contractName: json.contractName, abi: json.abi}, null, 2);

    fs.writeFileSync(to, result, 'utf-8');
});
