import React, { useState } from 'react';
import { useAccount, useConnect, useDisconnect, useContractWrite, useContractRead } from 'wagmi';
import { parseUnits } from 'viem';
import { CONTRACT_ADDRESSES, ERC20_CONFIG } from '../config/wagmi';
import { ERC20_ABI, TOKEN_BANK_ABI } from '../abis';

// 地址格式校验
const isAddressValid = (addr: string) => /^0x[0-9a-fA-F]{40}$/.test(addr);

const TokenBankApp: React.FC = () => {
  // 钱包状态
  const { address, isConnected } = useAccount();
  const { connect, connectors, isLoading: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();

  // 表单状态
  const [transferTo, setTransferTo] = useState('');
  const [transferAmount, setTransferAmount] = useState('0');
  const [approveAmount, setApproveAmount] = useState('0');
  const [depositAmount, setDepositAmount] = useState('0');
  const [withdrawAmount, setWithdrawAmount] = useState('0');
  const [txHash, setTxHash] = useState<Record<string, string>>({
    transfer: '',
    approve: '',
    deposit: '',
    withdraw: '',
  });

  // ========================== 数据查询（修正函数名）==========================
  // ERC20 余额
  const erc20BalanceRead = useContractRead({
    address: CONTRACT_ADDRESSES.ERC20_TOKEN,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: [address],
    enabled: isConnected,
  });

  // 授权给 TokenBank 的数量
  const allowanceRead = useContractRead({
    address: CONTRACT_ADDRESSES.ERC20_TOKEN,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: [address, CONTRACT_ADDRESSES.TOKEN_BANK],
    enabled: isConnected,
  });

  // 个人存款（修正：userDeposit）
  const userDepositsRead = useContractRead({
    address: CONTRACT_ADDRESSES.TOKEN_BANK,
    abi: TOKEN_BANK_ABI,
    functionName: 'userDeposit', // ✅ 匹配 ABI
    args: [address],
    enabled: isConnected,
  });

  // 总存款（修正：totalDeposit）
  const totalDepositsRead = useContractRead({
    address: CONTRACT_ADDRESSES.TOKEN_BANK,
    abi: TOKEN_BANK_ABI,
    functionName: 'totalDeposit', // ✅ 匹配 ABI
    enabled: isConnected,
  });

  // ========================== 写入操作 ==========================
  // ERC20 转账
  const transferWrite = useContractWrite({
    address: CONTRACT_ADDRESSES.ERC20_TOKEN,
    abi: ERC20_ABI,
    functionName: 'transfer',
    args: [
      transferTo as `0x${string}`,
      parseUnits(transferAmount || '0', ERC20_CONFIG.DECIMALS),
    ],
    onSuccess: (data) => {
      setTxHash(prev => ({ ...prev, transfer: data.hash }));
      erc20BalanceRead.refetch();
    },
  });

  // 授权
  const approveWrite = useContractWrite({
    address: CONTRACT_ADDRESSES.ERC20_TOKEN,
    abi: ERC20_ABI,
    functionName: 'approve',
    args: [
      CONTRACT_ADDRESSES.TOKEN_BANK,
      parseUnits(approveAmount || '0', ERC20_CONFIG.DECIMALS),
    ],
    onSuccess: (data) => {
      setTxHash(prev => ({ ...prev, approve: data.hash }));
      allowanceRead.refetch();
    },
  });

  // 存款
  const depositWrite = useContractWrite({
    address: CONTRACT_ADDRESSES.TOKEN_BANK,
    abi: TOKEN_BANK_ABI,
    functionName: 'deposit',
    args: [parseUnits(depositAmount || '0', ERC20_CONFIG.DECIMALS)],
    onSuccess: (data) => {
      setTxHash(prev => ({ ...prev, deposit: data.hash }));
      userDepositsRead.refetch();
      totalDepositsRead.refetch();
      erc20BalanceRead.refetch();
      allowanceRead.refetch();
    },
  });

  // 取款
  const withdrawWrite = useContractWrite({
    address: CONTRACT_ADDRESSES.TOKEN_BANK,
    abi: TOKEN_BANK_ABI,
    functionName: 'withdraw',
    args: [parseUnits(withdrawAmount || '0', ERC20_CONFIG.DECIMALS)],
    onSuccess: (data) => {
      setTxHash(prev => ({ ...prev, withdraw: data.hash }));
      userDepositsRead.refetch();
      totalDepositsRead.refetch();
      erc20BalanceRead.refetch();
    },
  });

  // 格式化金额（修复 bigint 转 string）
  const formatAmount = (amount: bigint | undefined) => {
    if (!amount) return '0';
    return parseUnits(amount.toString(), -ERC20_CONFIG.DECIMALS).toString();
  };

  // 连接钱包
  const connectWallet = () => connect({ connector: connectors[0] });

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem', fontFamily: 'Arial, sans-serif' }}>
      <h1 style={{ textAlign: 'center', color: '#2c3e50', marginBottom: '2rem' }}>
        TokenBank 完整交互平台
      </h1>

      {/* 钱包连接 */}
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        {isConnected ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <span style={{ color: '#27ae60', fontWeight: 'bold' }}>已连接 ✅</span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '250px' }}>
              {address}
            </span>
            <button
              onClick={() => disconnect()}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#e74c3c',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
            >
              断开连接
            </button>
          </div>
        ) : (
          <button
            onClick={connectWallet}
            disabled={isConnecting}
            style={{
              padding: '0.8rem 2rem',
              backgroundColor: isConnecting ? '#95a5a6' : '#3498db',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '1rem',
              cursor: isConnecting ? 'not-allowed' : 'pointer',
              fontWeight: 'bold',
            }}
          >
            {isConnecting ? '连接中...' : '连接钱包（MetaMask）'}
          </button>
        )}
      </div>

      {/* 交易哈希提示 */}
      {Object.values(txHash).some(hash => hash) && (
        <div style={{ textAlign: 'center', color: '#27ae60', marginBottom: '1rem', padding: '1rem', backgroundColor: '#f0fff4', borderRadius: '8px' }}>
          最近交易：
          {Object.entries(txHash).map(([type, hash]) => hash && (
            <span key={type} style={{ margin: '0 0.5rem' }}>
              {type}：
              <a
                href={`https://sepolia.etherscan.io/tx/${hash}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#3498db', textDecoration: 'underline' }}
              >
                {hash.slice(0, 8)}...
              </a>
            </span>
          ))}
          <button
            onClick={() => setTxHash({ transfer: '', approve: '', deposit: '', withdraw: '' })}
            style={{ marginLeft: '1rem', padding: '0.3rem 0.8rem', backgroundColor: '#ddd', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
          >
            清空
          </button>
        </div>
      )}

      {/* 数据查询中心 */}
      {isConnected && (
        <div style={{ backgroundColor: '#f5f5f5', padding: '1.5rem', borderRadius: '12px', marginBottom: '2rem' }}>
          <h2 style={{ color: '#2c3e50', marginBottom: '1.5rem' }}>📊 数据查询中心</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
            <div style={{ backgroundColor: 'white', padding: '1.2rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h3 style={{ color: '#7f8c8d', marginBottom: '0.8rem', fontSize: '1rem' }}>当前 ERC20 余额</h3>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2c3e50' }}>
                {erc20BalanceRead.isLoading ? '加载中...' : `${formatAmount(erc20BalanceRead.data as bigint)} ${ERC20_CONFIG.SYMBOL}`}
              </p>
            </div>
            <div style={{ backgroundColor: 'white', padding: '1.2rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h3 style={{ color: '#7f8c8d', marginBottom: '0.8rem', fontSize: '1rem' }}>授权给 TokenBank 的数量</h3>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#2c3e50' }}>
                {allowanceRead.isLoading ? '加载中...' : `${formatAmount(allowanceRead.data as bigint)} ${ERC20_CONFIG.SYMBOL}`}
              </p>
            </div>
            <div style={{ backgroundColor: 'white', padding: '1.2rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h3 style={{ color: '#7f8c8d', marginBottom: '0.8rem', fontSize: '1rem' }}>你的 TokenBank 存款</h3>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#27ae60' }}>
                {userDepositsRead.isLoading ? '加载中...' : `${formatAmount(userDepositsRead.data as bigint)} ${ERC20_CONFIG.SYMBOL}`}
              </p>
            </div>
            <div style={{ backgroundColor: 'white', padding: '1.2rem', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h3 style={{ color: '#7f8c8d', marginBottom: '0.8rem', fontSize: '1rem' }}>TokenBank 总存款</h3>
              <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#3498db' }}>
                {totalDepositsRead.isLoading ? '加载中...' : `${formatAmount(totalDepositsRead.data as bigint)} ${ERC20_CONFIG.SYMBOL}`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 操作区域 */}
      {isConnected ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
          {/* 转账 */}
          <div style={{ backgroundColor: '#f0f7ff', padding: '1.5rem', borderRadius: '12px' }}>
            <h2 style={{ color: '#2c3e50', marginBottom: '1.5rem' }}>💸 ERC20 转账</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <input
                type="text"
                placeholder="接收地址（0x开头）"
                value={transferTo}
                onChange={(e) => setTransferTo(e.target.value)}
                style={{ padding: '0.8rem', border: '1px solid #ddd', borderRadius: '8px', fontSize: '1rem' }}
              />
              {!isAddressValid(transferTo) && transferTo && (
                <p style={{ color: '#e74c3c', fontSize: '0.9rem', margin: 0 }}>地址格式错误（需 0x 开头的 42 位字符）</p>
              )}
              <input
                type="number"
                placeholder={`转账金额（${ERC20_CONFIG.SYMBOL}）`}
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                style={{ padding: '0.8rem', border: '1px solid #ddd', borderRadius: '8px', fontSize: '1rem' }}
                step="0.01"
                min="0"
              />
              <button
                onClick={() => transferWrite.write?.()}
                disabled={transferWrite.isLoading || !isAddressValid(transferTo) || Number(transferAmount) <= 0}
                style={{
                  padding: '0.8rem 1.5rem',
                  backgroundColor: transferWrite.isLoading ? '#95a5a6' : '#3498db',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  cursor: transferWrite.isLoading ? 'not-allowed' : 'pointer',
                }}
              >
                {transferWrite.isLoading ? '转账中...' : '确认转账'}
              </button>
            </div>
          </div>

          {/* TokenBank 操作 */}
          <div style={{ backgroundColor: '#fdf2f8', padding: '1.5rem', borderRadius: '12px' }}>
            <h2 style={{ color: '#2c3e50', marginBottom: '1.5rem' }}>🏦 TokenBank 操作</h2>
            
            {/* 授权 */}
            <div style={{ marginBottom: '1.5rem', padding: '1rem', backgroundColor: 'white', borderRadius: '8px' }}>
              <h3 style={{ color: '#2c3e50', marginBottom: '1rem', fontSize: '1.1rem' }}>1. 授权 ERC20</h3>
              <input
                type="number"
                placeholder={`授权金额（${ERC20_CONFIG.SYMBOL}）`}
                value={approveAmount}
                onChange={(e) => setApproveAmount(e.target.value)}
                style={{ width: '100%', padding: '0.8rem', border: '1px solid #ddd', borderRadius: '8px', fontSize: '1rem' }}
                step="0.01"
                min="0"
              />
              <button
                onClick={() => approveWrite.write?.()}
                disabled={approveWrite.isLoading || Number(approveAmount) <= 0}
                style={{
                  marginTop: '1rem',
                  padding: '0.8rem 1.5rem',
                  backgroundColor: approveWrite.isLoading ? '#95a5a6' : '#9b59b6',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  cursor: approveWrite.isLoading ? 'not-allowed' : 'pointer',
                }}
              >
                {approveWrite.isLoading ? '授权中...' : '确认授权'}
              </button>
            </div>

            {/* 存款 */}
            <div style={{ marginBottom: '1.5rem', padding: '1rem', backgroundColor: 'white', borderRadius: '8px' }}>
              <h3 style={{ color: '#2c3e50', marginBottom: '1rem', fontSize: '1.1rem' }}>2. 存款</h3>
              <input
                type="number"
                placeholder={`存款金额（${ERC20_CONFIG.SYMBOL}）`}
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                style={{ width: '100%', padding: '0.8rem', border: '1px solid #ddd', borderRadius: '8px', fontSize: '1rem' }}
                step="0.01"
                min="0"
              />
              <button
                onClick={() => depositWrite.write?.()}
                disabled={depositWrite.isLoading || Number(depositAmount) <= 0}
                style={{
                  marginTop: '1rem',
                  padding: '0.8rem 1.5rem',
                  backgroundColor: depositWrite.isLoading ? '#95a5a6' : '#27ae60',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  cursor: depositWrite.isLoading ? 'not-allowed' : 'pointer',
                }}
              >
                {depositWrite.isLoading ? '存款中...' : '确认存款'}
              </button>
            </div>

            {/* 取款 */}
            <div style={{ padding: '1rem', backgroundColor: 'white', borderRadius: '8px' }}>
              <h3 style={{ color: '#2c3e50', marginBottom: '1rem', fontSize: '1.1rem' }}>3. 取款</h3>
              <input
                type="number"
                placeholder={`取款金额（${ERC20_CONFIG.SYMBOL}）`}
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                style={{ width: '100%', padding: '0.8rem', border: '1px solid #ddd', borderRadius: '8px', fontSize: '1rem' }}
                step="0.01"
                min="0"
              />
              <button
                onClick={() => withdrawWrite.write?.()}
                disabled={withdrawWrite.isLoading || Number(withdrawAmount) <= 0}
                style={{
                  marginTop: '1rem',
                  padding: '0.8rem 1.5rem',
                  backgroundColor: withdrawWrite.isLoading ? '#95a5a6' : '#e67e22',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  cursor: withdrawWrite.isLoading ? 'not-allowed' : 'pointer',
                }}
              >
                {withdrawWrite.isLoading ? '取款中...' : '确认取款'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ textAlign: 'center', color: '#7f8c8d', fontSize: '1.1rem', padding: '2rem', backgroundColor: '#f8f8f8', borderRadius: '8px' }}>
          请先连接钱包以使用所有功能
        </div>
      )}
    </div>
  );
};

export default TokenBankApp;