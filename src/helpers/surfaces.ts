import { getAddress, keccak256, stringToHex } from 'viem';

export const ZERO_HASH = `0x${'0'.repeat(64)}`;

export const ADDRESSES = {
  poolAddressesProvider: '0x49D75170F55C964dfdd6726c74fdEDEe75553A0f',
  aclManager: '0x73A78AFa04b629e22db3BEC357bfc4a8B4f149DF',
  poolAddressesProviderRegistry: '0xD0CCDe10CAcd12f1c839Db6400B82a82ab90fa9B',
  reservesSetupHelper: '0xE7D17A88C66b4ED0b73872937cdC5e081C118DcD',
  wrappedTokenGateway: '0x800409dBd7157813BB76501c30e04596Cc478f25',
  pendleAusdPoolAddressesProvider: '0xb80397A931FcFdA3aC999a3a5639C328Dc72A58F',
  pendleAusdAclManager: '0x589Fa97F64C1241B846AA44A6fee479f975b17a8',
  pendleAusdReservesSetupHelper: '0xAF1B0C0eD94eCD6e7998a8F0f36d414d9C0113EC',
  coreProxyAdmin: '0x6400650cED1eD7179143D40b4431c3cC8c068D90',
  leaderboardProxyAdmin: '0x400916532d9298acfFD49B826258738115CF23f1',
  staticATokenProxyAdmin: '0x0cBe49645BCC84eD90A6aA4D93dfEb2Cc836F721',
  userVaultBeacon: '0xc9Fe3Db9b14A538FaB2eeBa33a8FeaB6ED7DdCeb',
  governanceTimelock: '0x3e4749D9Df7EC5ecd9184c301592bAc058a6F82f',
  riskTimelock: '0x7fa9e0E4dA21d5e92c70815B1B25F39726fD963b',
  currentSafe: '0x57976e192C45461F5958045a0bC57102e90440eD',
  sentinelSafe: '0x06Fe1d4F4B7cA7D3d1fB3164968F0F7383D02e0E',
  generalAdmin: '0x8D3e4D6188D207641E3d8f9c08e43956D4Daa66A',
  legacyEmergencyAdmin: '0x0000B06460777398083CB501793a4d6393900000',
} as const;

export const TARGET_HOLDERS = {
  delayedGovernance: `GovernanceTimelock (${ADDRESSES.governanceTimelock}, 24h delayed governance)`,
  delayedRiskGovernance: `RiskTimelock (${ADDRESSES.riskTimelock}, 1h delayed risk governance)`,
  incidentResponse: `Sentinel Safe (${ADDRESSES.sentinelSafe}, Emergency Admin)`,
  isolatedPendlePhaseTwoGovernance: `Governance Safe (${ADDRESSES.currentSafe}, phase-2 isolated Pendle AUSD holder before timelock handoff)`,
  directPhaseOne: 'Remain direct and immediate in phase 1',
  unset: 'Unset by default',
} as const;

export const PENDLE_AUSD_SURFACE_PREFIX = 'neverland-pendle-ausd:';

export interface SurfaceDefinition {
  key: string;
  surfaceKind: string;
  bucket: string;
  contractName: string;
  contractAddress: string;
  roleHash?: string;
  roleAdminHash?: string;
  roleAdminKey?: string;
  description: string;
  note?: string;
  functions: string[];
  repoSurfaceRefs: string[];
  targetHolder: string;
}

export interface KnownAccountDefinition {
  address: string;
  label: string;
  description?: string;
}

const aclRoleHash = (roleName: string) => keccak256(stringToHex(roleName));

export const ROLE_HASHES = {
  DEFAULT_ADMIN: ZERO_HASH,
  POOL_ADMIN: aclRoleHash('POOL_ADMIN'),
  EMERGENCY_ADMIN: aclRoleHash('EMERGENCY_ADMIN'),
  RISK_ADMIN: aclRoleHash('RISK_ADMIN'),
  ASSET_LISTING_ADMIN: aclRoleHash('ASSET_LISTING_ADMIN'),
  FLASH_BORROWER: aclRoleHash('FLASH_BORROWER'),
  BRIDGE: aclRoleHash('BRIDGE'),
} as const;

export const KNOWN_ACCOUNTS: KnownAccountDefinition[] = [
  {
    address: ADDRESSES.currentSafe,
    label: 'Governance Safe',
    description:
      'Holds proposer / executor / canceller on GovernanceTimelock and RiskTimelock, but no longer holds the direct lending ACL roles or delayed-upgrade owner surfaces after the timelock cutover.',
  },
  {
    address: ADDRESSES.sentinelSafe,
    label: 'Sentinel Safe',
    description: 'Dedicated direct EMERGENCY_ADMIN holder for sub-minute incident response.',
  },
  {
    address: ADDRESSES.generalAdmin,
    label: 'Core tokenomics upgrade owner',
    description:
      'Former direct owner of the core tokenomics upgradeability surfaces before GovernanceTimelock took ownership.',
  },
  {
    address: ADDRESSES.legacyEmergencyAdmin,
    label: 'Legacy emergency admin',
    description:
      'Legacy emergency authority retained during transition and expected to disappear from the final steady-state holder set.',
  },
];

export const STATIC_SURFACES: SurfaceDefinition[] = [
  {
    key: 'DEFAULT_ADMIN',
    surfaceKind: 'ACLRole',
    bucket: 'Delayed governance',
    contractName: 'ACLManager',
    contractAddress: ADDRESSES.aclManager,
    roleHash: ROLE_HASHES.DEFAULT_ADMIN,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: 'DEFAULT_ADMIN',
    description:
      'Root ACL authority. Controls who can grant and revoke protocol roles and who administers those roles.',
    functions: [
      'ACLManager.grantRole(bytes32,address)',
      'ACLManager.revokeRole(bytes32,address)',
      'ACLManager.setRoleAdmin(bytes32,bytes32)',
    ],
    repoSurfaceRefs: ['tasks/admin/grant-roles.ts', 'tasks/admin/revoke-roles.ts'],
    targetHolder: TARGET_HOLDERS.delayedGovernance,
  },
  {
    key: 'POOL_ADMIN',
    surfaceKind: 'ACLRole',
    bucket: 'Delayed governance',
    contractName: 'ACLManager',
    contractAddress: ADDRESSES.aclManager,
    roleHash: ROLE_HASHES.POOL_ADMIN,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: 'DEFAULT_ADMIN',
    description:
      'High-blast-radius protocol admin. Can upgrade implementations, change reserve lifecycle, and perform every risk or listing action that accepts lower admins.',
    functions: [
      'PoolConfigurator.dropReserve(address)',
      'PoolConfigurator.updateAToken((...))',
      'PoolConfigurator.updateStableDebtToken((...))',
      'PoolConfigurator.updateVariableDebtToken((...))',
      'PoolConfigurator.setReserveActive(address,bool)',
      'PoolConfigurator.updateBridgeProtocolFee(uint256)',
      'PoolConfigurator.updateFlashloanPremiumTotal(uint128)',
      'PoolConfigurator.updateFlashloanPremiumToProtocol(uint128)',
      'PriceOracleSentinel.setSequencerOracle(address)',
      'Pool.rescueTokens(address,address,uint256)',
      'AToken.setIncentivesController(address)',
      'AToken.rescueTokens(address,address,uint256)',
      'DelegationAwareAToken.delegateUnderlyingTo(address)',
    ],
    repoSurfaceRefs: [
      'tasks/ops/drop-reserve.ts',
      'tasks/ops/upgrade-atokens.ts',
      'tasks/ops/upgrade-tokens.ts',
    ],
    targetHolder: TARGET_HOLDERS.delayedGovernance,
  },
  {
    key: 'RISK_ADMIN',
    surfaceKind: 'ACLRole',
    bucket: 'Delayed risk governance',
    contractName: 'ACLManager',
    contractAddress: ADDRESSES.aclManager,
    roleHash: ROLE_HASHES.RISK_ADMIN,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: 'DEFAULT_ADMIN',
    description:
      'Day-to-day reserve tuning authority. Intended fast path for market parameter updates that do not confer root governance control.',
    functions: [
      'PoolConfigurator.setBorrowCap(address,uint256)',
      'PoolConfigurator.setSupplyCap(address,uint256)',
      'PoolConfigurator.setReserveFactor(address,uint256)',
      'PoolConfigurator.configureReserveAsCollateral(address,uint256,uint256,uint256)',
      'PoolConfigurator.setDebtCeiling(address,uint256)',
      'PoolConfigurator.setReserveBorrowing(address,bool)',
      'PoolConfigurator.setReserveStableRateBorrowing(address,bool)',
      'PoolConfigurator.setReserveFreeze(address,bool)',
      'PoolConfigurator.setReserveFlashLoaning(address,bool)',
      'PoolConfigurator.setBorrowableInIsolation(address,bool)',
      'PoolConfigurator.setSiloedBorrowing(address,bool)',
      'PoolConfigurator.setUnbackedMintCap(address,uint256)',
      'PoolConfigurator.setLiquidationProtocolFee(address,uint256)',
      'PoolConfigurator.setReserveInterestRateStrategyAddress(address,address)',
      'PoolConfigurator.setEModeCategory(uint8,uint16,uint16,uint16,address,string)',
      'PoolConfigurator.setAssetEModeCategory(address,uint8)',
      'PriceOracleSentinel.setGracePeriod(uint256)',
    ],
    repoSurfaceRefs: [
      'tasks/config/configure-reserve.ts',
      'tasks/config/update-reserve-config.ts',
      'tasks/config/update-collateral-config.ts',
      'tasks/config/update-reserve-factor.ts',
      'tasks/config/toggle-borrowing.ts',
      'tasks/config/freeze-reserve.ts',
      'tasks/config/setup-debt-ceiling.ts',
      'tasks/config/setup-e-modes.ts',
      'tasks/config/set-interest-rate-strategy.ts',
      'tasks/config/setup-liquidation-protocol-fee.ts',
    ],
    targetHolder: TARGET_HOLDERS.delayedRiskGovernance,
  },
  {
    key: 'EMERGENCY_ADMIN',
    surfaceKind: 'ACLRole',
    bucket: 'Immediate emergency',
    contractName: 'ACLManager',
    contractAddress: ADDRESSES.aclManager,
    roleHash: ROLE_HASHES.EMERGENCY_ADMIN,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: 'DEFAULT_ADMIN',
    description:
      'Emergency-only operator. Intended for immediate incident response rather than day-to-day tuning.',
    functions: [
      'PoolConfigurator.setPoolPause(bool)',
      'PoolConfigurator.setReservePause(address,bool)',
    ],
    repoSurfaceRefs: ['tasks/config/emergency-pause.ts'],
    targetHolder: TARGET_HOLDERS.incidentResponse,
    note: `Current live state is transitional. EMERGENCY_ADMIN should be collapsed to Sentinel Safe ${ADDRESSES.sentinelSafe} for immediate pause authority.`,
  },
  {
    key: 'ASSET_LISTING_ADMIN',
    surfaceKind: 'ACLRole',
    bucket: 'Delayed governance',
    contractName: 'ACLManager',
    contractAddress: ADDRESSES.aclManager,
    roleHash: ROLE_HASHES.ASSET_LISTING_ADMIN,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: 'DEFAULT_ADMIN',
    description:
      'Listing and oracle admin. Kept off the fast path so reserve listings and oracle rewires remain delayed-governance actions.',
    functions: [
      'PoolConfigurator.initReserves((...)[])',
      'AaveOracle.setAssetSources(address[],address[])',
      'AaveOracle.setFallbackOracle(address)',
    ],
    repoSurfaceRefs: [
      'tasks/ops/add-reserve-multisig.ts',
      'tasks/config/set-asset-oracle.ts',
      'tasks/config/set-fallback-oracle.ts',
    ],
    targetHolder: 'Remain unset unless reserve listing or oracle delegation is explicitly required',
  },
  {
    key: 'FLASH_BORROWER',
    surfaceKind: 'ACLRole',
    bucket: 'Unused integration roles',
    contractName: 'ACLManager',
    contractAddress: ADDRESSES.aclManager,
    roleHash: ROLE_HASHES.FLASH_BORROWER,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: 'DEFAULT_ADMIN',
    description:
      'Integration-only role. Grants fee-waived flash borrowing rather than governance authority.',
    functions: ['Pool.flashLoan(...) fee waiver path', 'Pool.flashLoanSimple(...) fee waiver path'],
    repoSurfaceRefs: [],
    targetHolder:
      'Remain unset unless a fee-waived flash borrower integration is explicitly required',
  },
  {
    key: 'BRIDGE',
    surfaceKind: 'ACLRole',
    bucket: 'Unused integration roles',
    contractName: 'ACLManager',
    contractAddress: ADDRESSES.aclManager,
    roleHash: ROLE_HASHES.BRIDGE,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: 'DEFAULT_ADMIN',
    description: 'Integration-only bridge role. Does not belong on the governance fast path.',
    functions: [
      'Pool.mintUnbacked(address,uint256,address,uint16)',
      'Pool.backUnbacked(address,uint256,uint256)',
    ],
    repoSurfaceRefs: [],
    targetHolder: 'Remain unset unless a bridge integration is explicitly required',
  },
  {
    key: 'PoolAddressesProvider.owner()',
    surfaceKind: 'OwnerSurface',
    bucket: 'Delayed governance',
    contractName: 'PoolAddressesProvider',
    contractAddress: ADDRESSES.poolAddressesProvider,
    description:
      'Root upgrade and address-registry control for the market. Highest-blast-radius ownership surface.',
    functions: [
      'PoolAddressesProvider.transferOwnership(address)',
      'PoolAddressesProvider.setACLAdmin(address)',
      'PoolAddressesProvider.setACLManager(address)',
      'PoolAddressesProvider.setPoolImpl(address)',
      'PoolAddressesProvider.setPoolConfiguratorImpl(address)',
      'PoolAddressesProvider.setPriceOracle(address)',
      'PoolAddressesProvider.setPriceOracleSentinel(address)',
      'PoolAddressesProvider.setPoolDataProvider(address)',
      'PoolAddressesProvider.setAddress(bytes32,address)',
      'PoolAddressesProvider.setAddressAsProxy(bytes32,address)',
    ],
    repoSurfaceRefs: [
      'tasks/misc/transfer-protocol-ownership.ts',
      'tasks/config/set-incentives-controller.ts',
    ],
    targetHolder: TARGET_HOLDERS.delayedGovernance,
  },
  {
    key: 'PoolAddressesProvider.getACLAdmin()',
    surfaceKind: 'OwnerSurface',
    bucket: 'Delayed governance',
    contractName: 'PoolAddressesProvider',
    contractAddress: ADDRESSES.poolAddressesProvider,
    description: 'The address seeded with DEFAULT_ADMIN when ACLManager is deployed or replaced.',
    note: 'Changing ACL admin changes who becomes DEFAULT_ADMIN on a new ACLManager deployment.',
    functions: [
      'PoolAddressesProvider.getACLAdmin()',
      'PoolAddressesProvider.setACLAdmin(address)',
    ],
    repoSurfaceRefs: [],
    targetHolder: TARGET_HOLDERS.delayedGovernance,
  },
  {
    key: 'PoolAddressesProviderRegistry.owner()',
    surfaceKind: 'OwnerSurface',
    bucket: 'Delayed governance',
    contractName: 'PoolAddressesProviderRegistry',
    contractAddress: ADDRESSES.poolAddressesProviderRegistry,
    description:
      'Registry-level ownership. Lower-frequency governance surface, still not appropriate for the fast path.',
    functions: [
      'PoolAddressesProviderRegistry.transferOwnership(address)',
      'PoolAddressesProviderRegistry.registerAddressesProvider(address,uint256)',
      'PoolAddressesProviderRegistry.unregisterAddressesProvider(address)',
    ],
    repoSurfaceRefs: [],
    targetHolder: TARGET_HOLDERS.delayedGovernance,
  },
  {
    key: 'ReservesSetupHelper.owner()',
    surfaceKind: 'OwnerSurface',
    bucket: 'Delayed governance',
    contractName: 'ReservesSetupHelper',
    contractAddress: ADDRESSES.reservesSetupHelper,
    description:
      'Owns the batching helper used during reserve onboarding and delegated setup flows.',
    note: 'Keep delayed by default and grant temporary access only when a reserve onboarding workflow needs it.',
    functions: [
      'ReservesSetupHelper.transferOwnership(address)',
      'ReservesSetupHelper.configureReserves(address,(...)[])',
    ],
    repoSurfaceRefs: ['tasks/ops/add-reserve-multisig.ts'],
    targetHolder: TARGET_HOLDERS.delayedGovernance,
  },
  {
    key: 'WrappedTokenGatewayV3.owner()',
    surfaceKind: 'OwnerSurface',
    bucket: 'Delayed governance',
    contractName: 'WrappedTokenGatewayV3',
    contractAddress: ADDRESSES.wrappedTokenGateway,
    description: 'Owns the wrapped-native gateway administrative surface.',
    functions: [
      'WrappedTokenGatewayV3.transferOwnership(address)',
      'WrappedTokenGatewayV3.authorizeProtocol(address)',
    ],
    repoSurfaceRefs: [],
    targetHolder: TARGET_HOLDERS.delayedGovernance,
  },
  {
    key: `${PENDLE_AUSD_SURFACE_PREFIX}DEFAULT_ADMIN`,
    surfaceKind: 'ACLRole',
    bucket: 'Isolated Pendle AUSD governance',
    contractName: 'PendleAUSD ACLManager',
    contractAddress: ADDRESSES.pendleAusdAclManager,
    roleHash: ROLE_HASHES.DEFAULT_ADMIN,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: `${PENDLE_AUSD_SURFACE_PREFIX}DEFAULT_ADMIN`,
    description:
      'Root ACL authority for the isolated Pendle AUSD pool. Controls isolated-pool role grants and revokes.',
    functions: [
      'ACLManager.grantRole(bytes32,address)',
      'ACLManager.revokeRole(bytes32,address)',
      'ACLManager.setRoleAdmin(bytes32,bytes32)',
    ],
    repoSurfaceRefs: ['tasks/misc/transfer-protocol-ownership.ts'],
    targetHolder: TARGET_HOLDERS.isolatedPendlePhaseTwoGovernance,
  },
  {
    key: `${PENDLE_AUSD_SURFACE_PREFIX}POOL_ADMIN`,
    surfaceKind: 'ACLRole',
    bucket: 'Isolated Pendle AUSD governance',
    contractName: 'PendleAUSD ACLManager',
    contractAddress: ADDRESSES.pendleAusdAclManager,
    roleHash: ROLE_HASHES.POOL_ADMIN,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: `${PENDLE_AUSD_SURFACE_PREFIX}DEFAULT_ADMIN`,
    description:
      'Pool-admin authority for the isolated Pendle AUSD pool only. It controls isolated reserve and implementation actions.',
    functions: [
      'PoolConfigurator.updateAToken((...))',
      'PoolConfigurator.updateStableDebtToken((...))',
      'PoolConfigurator.updateVariableDebtToken((...))',
      'PoolConfigurator.setReserveActive(address,bool)',
      'PoolConfigurator.updateFlashloanPremiumTotal(uint128)',
      'PoolConfigurator.updateFlashloanPremiumToProtocol(uint128)',
    ],
    repoSurfaceRefs: ['tasks/misc/transfer-protocol-ownership.ts'],
    targetHolder: TARGET_HOLDERS.isolatedPendlePhaseTwoGovernance,
  },
  {
    key: `${PENDLE_AUSD_SURFACE_PREFIX}RISK_ADMIN`,
    surfaceKind: 'ACLRole',
    bucket: 'Isolated Pendle AUSD risk governance',
    contractName: 'PendleAUSD ACLManager',
    contractAddress: ADDRESSES.pendleAusdAclManager,
    roleHash: ROLE_HASHES.RISK_ADMIN,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: `${PENDLE_AUSD_SURFACE_PREFIX}DEFAULT_ADMIN`,
    description:
      'Risk-admin authority for the isolated Pendle AUSD pool. Used for reserve parameter tuning inside this market only.',
    functions: [
      'PoolConfigurator.setBorrowCap(address,uint256)',
      'PoolConfigurator.setSupplyCap(address,uint256)',
      'PoolConfigurator.setReserveFactor(address,uint256)',
      'PoolConfigurator.configureReserveAsCollateral(address,uint256,uint256,uint256)',
      'PoolConfigurator.setReserveBorrowing(address,bool)',
      'PoolConfigurator.setReserveStableRateBorrowing(address,bool)',
      'PoolConfigurator.setReserveFreeze(address,bool)',
      'PoolConfigurator.setReserveFlashLoaning(address,bool)',
      'PoolConfigurator.setLiquidationProtocolFee(address,uint256)',
    ],
    repoSurfaceRefs: ['tasks/misc/transfer-protocol-ownership.ts'],
    targetHolder: TARGET_HOLDERS.isolatedPendlePhaseTwoGovernance,
  },
  {
    key: `${PENDLE_AUSD_SURFACE_PREFIX}EMERGENCY_ADMIN`,
    surfaceKind: 'ACLRole',
    bucket: 'Isolated Pendle AUSD emergency',
    contractName: 'PendleAUSD ACLManager',
    contractAddress: ADDRESSES.pendleAusdAclManager,
    roleHash: ROLE_HASHES.EMERGENCY_ADMIN,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: `${PENDLE_AUSD_SURFACE_PREFIX}DEFAULT_ADMIN`,
    description:
      'Emergency pause authority for the isolated Pendle AUSD pool during phase-2 Safe ownership.',
    functions: [
      'PoolConfigurator.setPoolPause(bool)',
      'PoolConfigurator.setReservePause(address,bool)',
    ],
    repoSurfaceRefs: ['tasks/misc/transfer-protocol-ownership.ts'],
    targetHolder: TARGET_HOLDERS.isolatedPendlePhaseTwoGovernance,
  },
  {
    key: `${PENDLE_AUSD_SURFACE_PREFIX}ASSET_LISTING_ADMIN`,
    surfaceKind: 'ACLRole',
    bucket: 'Isolated Pendle AUSD governance',
    contractName: 'PendleAUSD ACLManager',
    contractAddress: ADDRESSES.pendleAusdAclManager,
    roleHash: ROLE_HASHES.ASSET_LISTING_ADMIN,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: `${PENDLE_AUSD_SURFACE_PREFIX}DEFAULT_ADMIN`,
    description:
      'Listing and oracle admin for the isolated Pendle AUSD pool. Used for market-scoped reserve listing and oracle source wiring.',
    functions: [
      'PoolConfigurator.initReserves((...)[])',
      'AaveOracle.setAssetSources(address[],address[])',
      'AaveOracle.setFallbackOracle(address)',
    ],
    repoSurfaceRefs: ['tasks/misc/transfer-protocol-ownership.ts'],
    targetHolder: TARGET_HOLDERS.isolatedPendlePhaseTwoGovernance,
  },
  {
    key: `${PENDLE_AUSD_SURFACE_PREFIX}FLASH_BORROWER`,
    surfaceKind: 'ACLRole',
    bucket: 'Isolated Pendle AUSD unused integration roles',
    contractName: 'PendleAUSD ACLManager',
    contractAddress: ADDRESSES.pendleAusdAclManager,
    roleHash: ROLE_HASHES.FLASH_BORROWER,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: `${PENDLE_AUSD_SURFACE_PREFIX}DEFAULT_ADMIN`,
    description: 'Fee-waived flash borrower role for isolated Pendle AUSD integrations.',
    functions: ['Pool.flashLoan(...) fee waiver path', 'Pool.flashLoanSimple(...) fee waiver path'],
    repoSurfaceRefs: [],
    targetHolder: TARGET_HOLDERS.unset,
  },
  {
    key: `${PENDLE_AUSD_SURFACE_PREFIX}BRIDGE`,
    surfaceKind: 'ACLRole',
    bucket: 'Isolated Pendle AUSD unused integration roles',
    contractName: 'PendleAUSD ACLManager',
    contractAddress: ADDRESSES.pendleAusdAclManager,
    roleHash: ROLE_HASHES.BRIDGE,
    roleAdminHash: ZERO_HASH,
    roleAdminKey: `${PENDLE_AUSD_SURFACE_PREFIX}DEFAULT_ADMIN`,
    description: 'Bridge role for isolated Pendle AUSD integrations.',
    functions: [
      'Pool.mintUnbacked(address,uint256,address,uint16)',
      'Pool.backUnbacked(address,uint256,uint256)',
    ],
    repoSurfaceRefs: [],
    targetHolder: TARGET_HOLDERS.unset,
  },
  {
    key: `${PENDLE_AUSD_SURFACE_PREFIX}PoolAddressesProvider.owner()`,
    surfaceKind: 'OwnerSurface',
    bucket: 'Isolated Pendle AUSD governance',
    contractName: 'PendleAUSD PoolAddressesProvider',
    contractAddress: ADDRESSES.pendleAusdPoolAddressesProvider,
    description: 'Root upgrade and address-registry control for the isolated Pendle AUSD market.',
    functions: [
      'PoolAddressesProvider.transferOwnership(address)',
      'PoolAddressesProvider.setACLAdmin(address)',
      'PoolAddressesProvider.setACLManager(address)',
      'PoolAddressesProvider.setPoolImpl(address)',
      'PoolAddressesProvider.setPoolConfiguratorImpl(address)',
      'PoolAddressesProvider.setPriceOracle(address)',
      'PoolAddressesProvider.setPoolDataProvider(address)',
      'PoolAddressesProvider.setAddress(bytes32,address)',
      'PoolAddressesProvider.setAddressAsProxy(bytes32,address)',
    ],
    repoSurfaceRefs: ['tasks/misc/transfer-protocol-ownership.ts'],
    targetHolder: TARGET_HOLDERS.isolatedPendlePhaseTwoGovernance,
  },
  {
    key: `${PENDLE_AUSD_SURFACE_PREFIX}PoolAddressesProvider.getACLAdmin()`,
    surfaceKind: 'OwnerSurface',
    bucket: 'Isolated Pendle AUSD governance',
    contractName: 'PendleAUSD PoolAddressesProvider',
    contractAddress: ADDRESSES.pendleAusdPoolAddressesProvider,
    description: 'The isolated Pendle AUSD address seeded with DEFAULT_ADMIN on ACL replacement.',
    functions: [
      'PoolAddressesProvider.getACLAdmin()',
      'PoolAddressesProvider.setACLAdmin(address)',
    ],
    repoSurfaceRefs: ['tasks/misc/transfer-protocol-ownership.ts'],
    targetHolder: TARGET_HOLDERS.isolatedPendlePhaseTwoGovernance,
  },
  {
    key: `${PENDLE_AUSD_SURFACE_PREFIX}ReservesSetupHelper.owner()`,
    surfaceKind: 'OwnerSurface',
    bucket: 'Isolated Pendle AUSD governance',
    contractName: 'PendleAUSD ReservesSetupHelper',
    contractAddress: ADDRESSES.pendleAusdReservesSetupHelper,
    description: 'Owns the market-scoped helper used for isolated Pendle AUSD reserve setup flows.',
    functions: [
      'ReservesSetupHelper.transferOwnership(address)',
      'ReservesSetupHelper.configureReserves(address,(...)[])',
    ],
    repoSurfaceRefs: ['tasks/misc/transfer-protocol-ownership.ts'],
    targetHolder: TARGET_HOLDERS.isolatedPendlePhaseTwoGovernance,
  },
  {
    key: 'Core ProxyAdmin.owner()',
    surfaceKind: 'OwnerSurface',
    bucket: 'Delayed governance',
    contractName: 'CoreProxyAdmin',
    contractAddress: ADDRESSES.coreProxyAdmin,
    description:
      'Upgrade authority for the core tokenomics proxy set, including Dust and DustLock.',
    note: 'This is intended to move to delayed governance / GovernanceTimelock in the migration plan.',
    functions: [
      'ProxyAdmin.transferOwnership(address)',
      'ProxyAdmin.upgrade(address,address)',
      'ProxyAdmin.upgradeAndCall(address,address,bytes)',
    ],
    repoSurfaceRefs: [
      'script/hardhat/governance/export-tokenomics-upgrade-migration.tasks.ts',
      'script/hardhat/governance/helpers/tokenomics-admin-matrix.ts',
    ],
    targetHolder: TARGET_HOLDERS.delayedGovernance,
  },
  {
    key: 'Leaderboard ProxyAdmin.owner()',
    surfaceKind: 'OwnerSurface',
    bucket: 'Delayed governance',
    contractName: 'LeaderboardProxyAdmin',
    contractAddress: ADDRESSES.leaderboardProxyAdmin,
    description: 'Upgrade authority for the leaderboard proxy set.',
    note: 'This is intended to move to delayed governance / GovernanceTimelock alongside the other delayed ProxyAdmin migration surfaces.',
    functions: [
      'ProxyAdmin.transferOwnership(address)',
      'ProxyAdmin.upgrade(address,address)',
      'ProxyAdmin.upgradeAndCall(address,address,bytes)',
    ],
    repoSurfaceRefs: [
      'script/hardhat/governance/export-tokenomics-upgrade-migration.tasks.ts',
      'script/hardhat/governance/helpers/tokenomics-admin-matrix.ts',
      'docs/governance/MIGRATION-STEPS.md',
    ],
    targetHolder: TARGET_HOLDERS.delayedGovernance,
  },
  {
    key: 'StaticAToken ProxyAdmin.owner()',
    surfaceKind: 'OwnerSurface',
    bucket: 'Delayed governance',
    contractName: 'StaticATokenProxyAdmin',
    contractAddress: ADDRESSES.staticATokenProxyAdmin,
    description:
      'Upgrade authority for the static wrapper proxy set, including StaticATokenFactory and every wrapped static aToken proxy it administers.',
    note: 'This is intended to move to delayed governance / GovernanceTimelock alongside the rest of the delayed ProxyAdmin migration surfaces.',
    functions: [
      'ProxyAdmin.transferOwnership(address)',
      'ProxyAdmin.upgrade(address,address)',
      'ProxyAdmin.upgradeAndCall(address,address,bytes)',
    ],
    repoSurfaceRefs: [
      'script/hardhat/governance/export-tokenomics-upgrade-migration.tasks.ts',
      'script/hardhat/governance/helpers/tokenomics-admin-matrix.ts',
      'docs/governance/MIGRATION-STEPS.md',
    ],
    targetHolder: TARGET_HOLDERS.delayedGovernance,
  },
  {
    key: 'UserVaultBeacon.owner()',
    surfaceKind: 'OwnerSurface',
    bucket: 'Delayed governance',
    contractName: 'UserVaultBeacon',
    contractAddress: ADDRESSES.userVaultBeacon,
    description: 'Upgrade authority for the UserVault beacon implementation set.',
    note: 'This is intended to move to delayed governance / GovernanceTimelock in the migration plan.',
    functions: [
      'UpgradeableBeacon.transferOwnership(address)',
      'UpgradeableBeacon.upgradeTo(address)',
    ],
    repoSurfaceRefs: [
      'script/hardhat/governance/export-tokenomics-upgrade-migration.tasks.ts',
      'script/hardhat/governance/helpers/tokenomics-admin-matrix.ts',
    ],
    targetHolder: TARGET_HOLDERS.delayedGovernance,
  },
];

const keyToDefinition = new Map<string, SurfaceDefinition>(
  STATIC_SURFACES.map(surface => [surface.key, surface])
);

const knownAccountMap = new Map<string, KnownAccountDefinition>(
  KNOWN_ACCOUNTS.map(account => [getAddress(account.address), account])
);

export const normalizeAddress = (address: string) => getAddress(address);

export const normalizeHash = (hash: string) => hash.toLowerCase();

export const normalizeAddressList = (addresses: string[]) =>
  [...new Set(addresses.map(address => normalizeAddress(address)))].sort((left, right) =>
    left.toLowerCase().localeCompare(right.toLowerCase())
  );

export const getSurfaceDefinition = (key: string): SurfaceDefinition | undefined =>
  keyToDefinition.get(key);

export const getAclSurfaceDefinitions = (options?: {
  contractAddress?: string;
  keyPrefix?: string;
}): SurfaceDefinition[] => {
  const normalizedContractAddress = options?.contractAddress
    ? normalizeAddress(options.contractAddress)
    : undefined;

  return STATIC_SURFACES.filter(surface => {
    if (surface.surfaceKind !== 'ACLRole') {
      return false;
    }

    if (options?.keyPrefix && !surface.key.startsWith(options.keyPrefix)) {
      return false;
    }

    if (
      normalizedContractAddress &&
      normalizeAddress(surface.contractAddress) !== normalizedContractAddress
    ) {
      return false;
    }

    return true;
  });
};

export const getSurfaceDefinitionForRoleHash = (
  roleHash: string,
  options?: {
    contractAddress?: string;
    keyPrefix?: string;
  }
): SurfaceDefinition => {
  const normalizedRoleHash = normalizeHash(roleHash);
  const matchingDefinition = getAclSurfaceDefinitions(options).find(
    surface => normalizeHash(surface.roleHash || ZERO_HASH) === normalizedRoleHash
  );

  if (matchingDefinition) {
    return matchingDefinition;
  }

  const matchingPrefixedDefinition = options?.keyPrefix
    ? getAclSurfaceDefinitions({ keyPrefix: options.keyPrefix }).find(
        surface => normalizeHash(surface.roleHash || ZERO_HASH) === normalizedRoleHash
      )
    : undefined;

  if (matchingPrefixedDefinition) {
    return matchingPrefixedDefinition;
  }

  const fallbackDefinition = getAclSurfaceDefinitions().find(
    surface => normalizeHash(surface.roleHash || ZERO_HASH) === normalizedRoleHash
  );

  return (
    fallbackDefinition ??
    createUnknownAclSurface(roleHash, options?.contractAddress, options?.keyPrefix)
  );
};

export const getKnownAccount = (address: string): KnownAccountDefinition | undefined =>
  knownAccountMap.get(normalizeAddress(address));

export const roleAdminKeyFromHash = (
  roleHash: string,
  options?: {
    contractAddress?: string;
    keyPrefix?: string;
  }
): string | undefined => {
  const normalizedHash = normalizeHash(roleHash);

  for (const surface of getAclSurfaceDefinitions(options)) {
    if (normalizeHash(surface.roleHash || ZERO_HASH) === normalizedHash) {
      return surface.key;
    }
  }

  if (options?.keyPrefix) {
    for (const surface of getAclSurfaceDefinitions({ keyPrefix: options.keyPrefix })) {
      if (normalizeHash(surface.roleHash || ZERO_HASH) === normalizedHash) {
        return surface.key;
      }
    }
  }

  for (const surface of getAclSurfaceDefinitions()) {
    if (normalizeHash(surface.roleHash || ZERO_HASH) === normalizedHash) {
      return surface.key;
    }
  }

  if (normalizedHash === normalizeHash(ZERO_HASH)) {
    return options?.keyPrefix ? `${options.keyPrefix}DEFAULT_ADMIN` : 'DEFAULT_ADMIN';
  }

  return undefined;
};

function createUnknownAclSurface(
  roleHash: string,
  contractAddress?: string,
  keyPrefix = ''
): SurfaceDefinition {
  return {
    key: `${keyPrefix}UNKNOWN_ROLE:${normalizeHash(roleHash)}`,
    surfaceKind: 'ACLRole',
    bucket: 'Unclassified',
    contractName: 'ACLManager',
    contractAddress: contractAddress ? normalizeAddress(contractAddress) : ADDRESSES.aclManager,
    roleHash: normalizeHash(roleHash),
    roleAdminHash: ZERO_HASH,
    roleAdminKey: 'DEFAULT_ADMIN',
    description: 'Unknown ACL role hash discovered in ACLManager event history.',
    note: 'Review this role hash manually if it appears in production data.',
    functions: [],
    repoSurfaceRefs: [],
    targetHolder: 'Unknown',
  };
}
