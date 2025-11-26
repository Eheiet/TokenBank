import { createConfig, configureChains, sepolia } from 'wagmi';
import { publicProvider } from 'wagmi/providers/public';
import { InjectedConnector } from 'wagmi/connectors/injected';

// 合约地址（修正后，确保 42 位）
export const CONTRACT_ADDRESSES = {
  TOKEN_BANK: '0x8Ff1927560f49488045025e71A2f596581411926' as `0x${string}`,
  ERC20_TOKEN: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C723F' as `0x${string}`, // 补F到42位
};

// ERC20 配置（根据你的代币调整）
export const ERC20_CONFIG = {
  DECIMALS: 6, // USDC 是 6 位小数，若为自己的代币改为 18
  SYMBOL: 'USDC',
};

// Wagmi 配置
const { chains, publicClient } = configureChains(
  [sepolia],
  [publicProvider()]
);

export const wagmiConfig = createConfig({
  autoConnect: true,
  connectors: [
    new InjectedConnector({
      chains,
      options: { shimDisconnect: true, name: 'MetaMask' },
    }),
  ],
  publicClient,
});

export {};