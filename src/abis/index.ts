// ERC20 合约基础 ABI（字符串格式，适配你的定义）
export const ERC20_ABI = [
  'function name() external view returns (string)',
  'function symbol() external view returns (string)',
  'function decimals() external view returns (uint8)',
  'function balanceOf(address owner) external view returns (uint256)',
  'function transfer(address to, uint256 amount) external returns (bool)',
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function allowance(address owner, address spender) external view returns (uint256)',
] as const;

// TokenBank 合约 ABI（字符串格式，适配你的定义）
export const TOKEN_BANK_ABI = [
  // 读取接口
  'function totalDeposit() external view returns (uint256)', // 总存款
  'function userDeposit(address user) external view returns (uint256)', // 单个用户存款
  'function token() external view returns (address)', // 关联的 ERC20 地址
  // 写入接口
  'function deposit(uint256 amount) external', // 存款（需先授权）
  'function withdraw(uint256 amount) external', // 取款
] as const;