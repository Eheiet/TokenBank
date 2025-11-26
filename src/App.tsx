import React from 'react';
import { WagmiConfig } from 'wagmi';
import { wagmiConfig } from './config/wagmi';
import TokenBankApp from './components/TokenBankApp';

function App() {
  return (
    <WagmiConfig config={wagmiConfig}>
      <TokenBankApp />
    </WagmiConfig>
  );
}

export default App;