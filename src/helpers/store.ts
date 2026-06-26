import type { handlerContext } from '../../generated';
import {
  ADDRESSES,
  KNOWN_ACCOUNTS,
  STATIC_SURFACES,
  ZERO_HASH,
  getAclSurfaceDefinitions,
  getSurfaceDefinition,
  getSurfaceDefinitionForRoleHash,
  normalizeAddress,
  normalizeAddressList,
  normalizeHash,
  roleAdminKeyFromHash,
} from './surfaces';

export interface EventLike {
  block: {
    number: bigint | number;
    timestamp: bigint | number;
  };
  logIndex: number;
  srcAddress: string;
  transaction: {
    hash: string;
    from?: string;
  };
}

export interface EventMeta {
  blockNumber: bigint;
  timestamp: number;
  txHash: string;
  txFrom?: string;
  logIndex: number;
  srcAddress: string;
}

export const CURRENT_SYNC_STATE_ID = 'current';

export const buildEventMeta = (event: EventLike): EventMeta => ({
  blockNumber: BigInt(event.block.number),
  timestamp: Number(event.block.timestamp),
  txHash: event.transaction.hash,
  txFrom: event.transaction.from ? normalizeAddress(event.transaction.from) : undefined,
  logIndex: event.logIndex,
  srcAddress: normalizeAddress(event.srcAddress),
});

export async function ensureBootstrap(context: handlerContext, meta: EventMeta): Promise<void> {
  for (const surface of STATIC_SURFACES) {
    await ensureSurface(context, surface.key, meta);
  }

  for (const account of KNOWN_ACCOUNTS) {
    context.KnownAccount.set({
      id: account.address,
      address: account.address,
      label: account.label,
      description: account.description,
    });
  }

  const current = await context.SyncState.get(CURRENT_SYNC_STATE_ID);
  if (!current) {
    context.SyncState.set({
      id: CURRENT_SYNC_STATE_ID,
      chainId: 143,
      market: 'Neverland Monad Mainnet',
      addressesProvider: ADDRESSES.poolAddressesProvider,
      aclManager: ADDRESSES.aclManager,
      addressesProviderRegistry: ADDRESSES.poolAddressesProviderRegistry,
      reservesSetupHelper: ADDRESSES.reservesSetupHelper,
      wrappedTokenGateway: ADDRESSES.wrappedTokenGateway,
      lastProcessedContract: 'bootstrap',
      lastProcessedBlock: meta.blockNumber,
      lastProcessedTxHash: meta.txHash,
      lastProcessedTimestamp: meta.timestamp,
    });
  }
}

export async function markProcessed(
  context: handlerContext,
  contractName: string,
  meta: EventMeta
): Promise<void> {
  const state = await context.SyncState.get(CURRENT_SYNC_STATE_ID);

  context.SyncState.set({
    id: CURRENT_SYNC_STATE_ID,
    chainId: 143,
    market: state?.market || 'Neverland Monad Mainnet',
    addressesProvider: state?.addressesProvider || ADDRESSES.poolAddressesProvider,
    aclManager: state?.aclManager || ADDRESSES.aclManager,
    addressesProviderRegistry:
      state?.addressesProviderRegistry || ADDRESSES.poolAddressesProviderRegistry,
    reservesSetupHelper: state?.reservesSetupHelper || ADDRESSES.reservesSetupHelper,
    wrappedTokenGateway: state?.wrappedTokenGateway || ADDRESSES.wrappedTokenGateway,
    lastProcessedContract: contractName,
    lastProcessedBlock: meta.blockNumber,
    lastProcessedTxHash: meta.txHash,
    lastProcessedTimestamp: meta.timestamp,
  });
}

export async function recordRoleGranted(
  context: handlerContext,
  roleHash: string,
  account: string,
  sender: string,
  meta: EventMeta,
  surfaceKeyPrefix = ''
): Promise<void> {
  const definition = getSurfaceDefinitionForRoleHash(roleHash, {
    contractAddress: meta.srcAddress,
    keyPrefix: surfaceKeyPrefix || undefined,
  });
  const surface = await ensureSurface(context, definition.key, meta, {
    contractAddress: meta.srcAddress,
  });
  const nextHolders = normalizeAddressList([...surface.currentHolders, account]);

  context.AdminSurface.set({
    ...surface,
    contractAddress: meta.srcAddress,
    currentHolders: nextHolders,
    holderCount: nextHolders.length,
    lastUpdatedAt: meta.timestamp,
    lastUpdatedBlock: meta.blockNumber,
    lastUpdatedTxHash: meta.txHash,
  });

  recordChange(context, {
    surfaceKey: definition.key,
    changeType: 'RoleGranted',
    contractName: definition.contractName,
    contractAddress: meta.srcAddress,
    actor: normalizeAddress(sender),
    previousValue: undefined,
    newValue: normalizeAddress(account),
    meta,
  });
}

export async function recordRoleRevoked(
  context: handlerContext,
  roleHash: string,
  account: string,
  sender: string,
  meta: EventMeta,
  surfaceKeyPrefix = ''
): Promise<void> {
  const definition = getSurfaceDefinitionForRoleHash(roleHash, {
    contractAddress: meta.srcAddress,
    keyPrefix: surfaceKeyPrefix || undefined,
  });
  const surface = await ensureSurface(context, definition.key, meta, {
    contractAddress: meta.srcAddress,
  });
  const revokedAccount = normalizeAddress(account);
  const nextHolders = surface.currentHolders.filter(holder => holder !== revokedAccount);

  context.AdminSurface.set({
    ...surface,
    contractAddress: meta.srcAddress,
    currentHolders: nextHolders,
    holderCount: nextHolders.length,
    lastUpdatedAt: meta.timestamp,
    lastUpdatedBlock: meta.blockNumber,
    lastUpdatedTxHash: meta.txHash,
  });

  recordChange(context, {
    surfaceKey: definition.key,
    changeType: 'RoleRevoked',
    contractName: definition.contractName,
    contractAddress: meta.srcAddress,
    actor: normalizeAddress(sender),
    previousValue: revokedAccount,
    newValue: undefined,
    meta,
  });
}

export async function recordRoleAdminChanged(
  context: handlerContext,
  roleHash: string,
  previousAdminRole: string,
  newAdminRole: string,
  meta: EventMeta,
  surfaceKeyPrefix = ''
): Promise<void> {
  const definition = getSurfaceDefinitionForRoleHash(roleHash, {
    contractAddress: meta.srcAddress,
    keyPrefix: surfaceKeyPrefix || undefined,
  });
  const surface = await ensureSurface(context, definition.key, meta, {
    contractAddress: meta.srcAddress,
  });

  context.AdminSurface.set({
    ...surface,
    contractAddress: meta.srcAddress,
    roleAdminHash: normalizeHash(newAdminRole),
    roleAdminKey:
      roleAdminKeyFromHash(newAdminRole, {
        contractAddress: meta.srcAddress,
        keyPrefix: surfaceKeyPrefix || undefined,
      }) || `${surfaceKeyPrefix}UNKNOWN_ROLE:${normalizeHash(newAdminRole)}`,
    lastUpdatedAt: meta.timestamp,
    lastUpdatedBlock: meta.blockNumber,
    lastUpdatedTxHash: meta.txHash,
  });

  recordChange(context, {
    surfaceKey: definition.key,
    changeType: 'RoleAdminChanged',
    contractName: definition.contractName,
    contractAddress: meta.srcAddress,
    actor: meta.txFrom,
    previousValue: normalizeHash(previousAdminRole),
    newValue: normalizeHash(newAdminRole),
    meta,
  });
}

export async function recordOwnershipTransferred(
  context: handlerContext,
  surfaceKey: string,
  previousOwner: string,
  newOwner: string,
  meta: EventMeta
): Promise<void> {
  const surface = await ensureSurface(context, surfaceKey, meta, {
    contractAddress: meta.srcAddress,
  });
  const normalizedPrevious = normalizeAddress(previousOwner);
  const normalizedNew = normalizeAddress(newOwner);

  context.AdminSurface.set({
    ...surface,
    contractAddress: meta.srcAddress,
    currentHolders: [normalizedNew],
    holderCount: 1,
    lastUpdatedAt: meta.timestamp,
    lastUpdatedBlock: meta.blockNumber,
    lastUpdatedTxHash: meta.txHash,
  });

  recordChange(context, {
    surfaceKey,
    changeType: 'OwnershipTransferred',
    contractName: surface.contractName,
    contractAddress: meta.srcAddress,
    actor: meta.txFrom,
    previousValue: normalizedPrevious,
    newValue: normalizedNew,
    meta,
  });
}

export async function recordAclAdminUpdated(
  context: handlerContext,
  oldAddress: string,
  newAddress: string,
  meta: EventMeta,
  surfaceKey = 'PoolAddressesProvider.getACLAdmin()'
): Promise<void> {
  const surface = await ensureSurface(context, surfaceKey, meta, {
    contractAddress: meta.srcAddress,
  });
  const normalizedOld = normalizeAddress(oldAddress);
  const normalizedNew = normalizeAddress(newAddress);

  context.AdminSurface.set({
    ...surface,
    contractAddress: meta.srcAddress,
    currentHolders: [normalizedNew],
    holderCount: 1,
    lastUpdatedAt: meta.timestamp,
    lastUpdatedBlock: meta.blockNumber,
    lastUpdatedTxHash: meta.txHash,
  });

  recordChange(context, {
    surfaceKey,
    changeType: 'ACLAdminUpdated',
    contractName: surface.contractName,
    contractAddress: meta.srcAddress,
    actor: meta.txFrom,
    previousValue: normalizedOld,
    newValue: normalizedNew,
    meta,
  });
}

export async function recordAclManagerUpdated(
  context: handlerContext,
  oldAddress: string,
  newAddress: string,
  meta: EventMeta,
  surfaceKeyPrefix = '',
  providerOwnerSurfaceKey = `${surfaceKeyPrefix}PoolAddressesProvider.owner()`
): Promise<void> {
  const normalizedOld = normalizeAddress(oldAddress);
  const normalizedNew = normalizeAddress(newAddress);

  for (const definition of getAclSurfaceDefinitions({
    keyPrefix: surfaceKeyPrefix || undefined,
  })) {
    const surface = await ensureSurface(context, definition.key, meta, {
      contractAddress: normalizedNew,
    });

    context.AdminSurface.set({
      ...surface,
      contractAddress: normalizedNew,
      currentHolders: [],
      holderCount: 0,
      roleAdminHash: definition.roleAdminHash || ZERO_HASH,
      roleAdminKey: definition.roleAdminKey || 'DEFAULT_ADMIN',
      lastUpdatedAt: meta.timestamp,
      lastUpdatedBlock: meta.blockNumber,
      lastUpdatedTxHash: meta.txHash,
    });
  }

  if (!surfaceKeyPrefix) {
    const current = await context.SyncState.get(CURRENT_SYNC_STATE_ID);
    context.SyncState.set({
      id: CURRENT_SYNC_STATE_ID,
      chainId: 143,
      market: current?.market || 'Neverland Monad Mainnet',
      addressesProvider: current?.addressesProvider || ADDRESSES.poolAddressesProvider,
      aclManager: normalizedNew,
      addressesProviderRegistry:
        current?.addressesProviderRegistry || ADDRESSES.poolAddressesProviderRegistry,
      reservesSetupHelper: current?.reservesSetupHelper || ADDRESSES.reservesSetupHelper,
      wrappedTokenGateway: current?.wrappedTokenGateway || ADDRESSES.wrappedTokenGateway,
      lastProcessedContract: 'PoolAddressesProvider',
      lastProcessedBlock: meta.blockNumber,
      lastProcessedTxHash: meta.txHash,
      lastProcessedTimestamp: meta.timestamp,
    });
  }

  recordChange(context, {
    surfaceKey: providerOwnerSurfaceKey,
    changeType: 'ACLManagerUpdated',
    contractName: surfaceKeyPrefix ? 'PendleAUSD PoolAddressesProvider' : 'PoolAddressesProvider',
    contractAddress: meta.srcAddress,
    actor: meta.txFrom,
    previousValue: normalizedOld,
    newValue: normalizedNew,
    meta,
  });
}

async function ensureSurface(
  context: handlerContext,
  surfaceKey: string,
  meta: EventMeta,
  overrides?: {
    contractAddress?: string;
  }
) {
  const definition =
    getSurfaceDefinition(surfaceKey) ||
    (surfaceKey.includes('UNKNOWN_ROLE:')
      ? {
          key: surfaceKey,
          surfaceKind: 'ACLRole',
          bucket: 'Unclassified',
          contractName: 'ACLManager',
          contractAddress: overrides?.contractAddress || ADDRESSES.aclManager,
          roleHash: surfaceKey.slice(surfaceKey.indexOf('UNKNOWN_ROLE:') + 'UNKNOWN_ROLE:'.length),
          roleAdminHash: ZERO_HASH,
          roleAdminKey: 'DEFAULT_ADMIN',
          description: 'Unknown ACL role hash discovered in ACLManager event history.',
          note: 'Review this role hash manually if it appears in production data.',
          functions: [],
          repoSurfaceRefs: [],
          targetHolder: 'Unknown',
        }
      : getSurfaceDefinitionForRoleHash(surfaceKey));
  const contractAddress = overrides?.contractAddress || definition.contractAddress;
  let surface = await context.AdminSurface.get(surfaceKey);

  if (surface) {
    const refreshedSurface = {
      ...surface,
      surfaceKind: definition.surfaceKind,
      contractName: definition.contractName,
      contractAddress: overrides?.contractAddress || surface.contractAddress || contractAddress,
      roleHash: definition.roleHash,
      bucket: definition.bucket,
      description: definition.description,
      note: definition.note,
      functions: definition.functions,
      repoSurfaceRefs: definition.repoSurfaceRefs,
      targetHolder: definition.targetHolder,
    };

    context.AdminSurface.set(refreshedSurface);
    return refreshedSurface;
  }

  surface = {
    id: definition.key,
    key: definition.key,
    surfaceKind: definition.surfaceKind,
    contractName: definition.contractName,
    contractAddress,
    roleHash: definition.roleHash,
    roleAdminHash: definition.roleAdminHash,
    roleAdminKey: definition.roleAdminKey,
    bucket: definition.bucket,
    description: definition.description,
    note: definition.note,
    functions: definition.functions,
    repoSurfaceRefs: definition.repoSurfaceRefs,
    targetHolder: definition.targetHolder,
    currentHolders: [],
    holderCount: 0,
    createdAt: meta.timestamp,
    lastUpdatedAt: meta.timestamp,
    lastUpdatedBlock: meta.blockNumber,
    lastUpdatedTxHash: meta.txHash,
  };

  context.AdminSurface.set(surface);
  return surface;
}

function recordChange(
  context: handlerContext,
  input: {
    surfaceKey: string;
    changeType: string;
    contractName: string;
    contractAddress: string;
    actor?: string;
    previousValue?: string;
    newValue?: string;
    meta: EventMeta;
  }
): void {
  context.AdminChange.set({
    id: `${input.meta.txHash}-${input.meta.logIndex}-${input.surfaceKey}`,
    surface_id: input.surfaceKey,
    surfaceKey: input.surfaceKey,
    changeType: input.changeType,
    contractName: input.contractName,
    contractAddress: input.contractAddress,
    actor: input.actor,
    previousValue: input.previousValue,
    newValue: input.newValue,
    blockNumber: input.meta.blockNumber,
    timestamp: input.meta.timestamp,
    txHash: input.meta.txHash,
    logIndex: input.meta.logIndex,
  });
}
