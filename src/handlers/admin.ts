import {
  ACLManager,
  CoreProxyAdmin,
  LeaderboardProxyAdmin,
  PendleACLManager,
  PendlePoolAddressesProvider,
  PendleReservesSetupHelper,
  PoolAddressesProvider,
  PoolAddressesProviderRegistry,
  ReservesSetupHelper,
  StaticATokenProxyAdmin,
  UserVaultBeacon,
  WrappedTokenGatewayV3,
} from '../../generated';
import { PENDLE_AUSD_SURFACE_PREFIX, normalizeAddress } from '../helpers/surfaces';
import {
  buildEventMeta,
  ensureBootstrap,
  markProcessed,
  recordAclAdminUpdated,
  recordAclManagerUpdated,
  recordOwnershipTransferred,
  recordRoleAdminChanged,
  recordRoleGranted,
  recordRoleRevoked,
} from '../helpers/store';

PoolAddressesProvider.ACLManagerUpdated.contractRegister(({ event, context }) => {
  context.addACLManager(normalizeAddress(event.params.newAddress));
});

PendlePoolAddressesProvider.ACLManagerUpdated.contractRegister(({ event, context }) => {
  context.addPendleACLManager(normalizeAddress(event.params.newAddress));
});

PoolAddressesProvider.ACLAdminUpdated.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordAclAdminUpdated(context, event.params.oldAddress, event.params.newAddress, meta);
  await markProcessed(context, 'PoolAddressesProvider', meta);
});

PendlePoolAddressesProvider.ACLAdminUpdated.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordAclAdminUpdated(
    context,
    event.params.oldAddress,
    event.params.newAddress,
    meta,
    `${PENDLE_AUSD_SURFACE_PREFIX}PoolAddressesProvider.getACLAdmin()`
  );
  await markProcessed(context, 'PendlePoolAddressesProvider', meta);
});

PoolAddressesProvider.ACLManagerUpdated.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordAclManagerUpdated(context, event.params.oldAddress, event.params.newAddress, meta);
  await markProcessed(context, 'PoolAddressesProvider', meta);
});

PendlePoolAddressesProvider.ACLManagerUpdated.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordAclManagerUpdated(
    context,
    event.params.oldAddress,
    event.params.newAddress,
    meta,
    PENDLE_AUSD_SURFACE_PREFIX,
    `${PENDLE_AUSD_SURFACE_PREFIX}PoolAddressesProvider.owner()`
  );
  await markProcessed(context, 'PendlePoolAddressesProvider', meta);
});

PoolAddressesProvider.OwnershipTransferred.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordOwnershipTransferred(
    context,
    'PoolAddressesProvider.owner()',
    event.params.previousOwner,
    event.params.newOwner,
    meta
  );
  await markProcessed(context, 'PoolAddressesProvider', meta);
});

PendlePoolAddressesProvider.OwnershipTransferred.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordOwnershipTransferred(
    context,
    `${PENDLE_AUSD_SURFACE_PREFIX}PoolAddressesProvider.owner()`,
    event.params.previousOwner,
    event.params.newOwner,
    meta
  );
  await markProcessed(context, 'PendlePoolAddressesProvider', meta);
});

PoolAddressesProviderRegistry.OwnershipTransferred.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordOwnershipTransferred(
    context,
    'PoolAddressesProviderRegistry.owner()',
    event.params.previousOwner,
    event.params.newOwner,
    meta
  );
  await markProcessed(context, 'PoolAddressesProviderRegistry', meta);
});

ReservesSetupHelper.OwnershipTransferred.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordOwnershipTransferred(
    context,
    'ReservesSetupHelper.owner()',
    event.params.previousOwner,
    event.params.newOwner,
    meta
  );
  await markProcessed(context, 'ReservesSetupHelper', meta);
});

PendleReservesSetupHelper.OwnershipTransferred.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordOwnershipTransferred(
    context,
    `${PENDLE_AUSD_SURFACE_PREFIX}ReservesSetupHelper.owner()`,
    event.params.previousOwner,
    event.params.newOwner,
    meta
  );
  await markProcessed(context, 'PendleReservesSetupHelper', meta);
});

WrappedTokenGatewayV3.OwnershipTransferred.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordOwnershipTransferred(
    context,
    'WrappedTokenGatewayV3.owner()',
    event.params.previousOwner,
    event.params.newOwner,
    meta
  );
  await markProcessed(context, 'WrappedTokenGatewayV3', meta);
});

CoreProxyAdmin.OwnershipTransferred.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordOwnershipTransferred(
    context,
    'Core ProxyAdmin.owner()',
    event.params.previousOwner,
    event.params.newOwner,
    meta
  );
  await markProcessed(context, 'CoreProxyAdmin', meta);
});

LeaderboardProxyAdmin.OwnershipTransferred.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordOwnershipTransferred(
    context,
    'Leaderboard ProxyAdmin.owner()',
    event.params.previousOwner,
    event.params.newOwner,
    meta
  );
  await markProcessed(context, 'LeaderboardProxyAdmin', meta);
});

StaticATokenProxyAdmin.OwnershipTransferred.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordOwnershipTransferred(
    context,
    'StaticAToken ProxyAdmin.owner()',
    event.params.previousOwner,
    event.params.newOwner,
    meta
  );
  await markProcessed(context, 'StaticATokenProxyAdmin', meta);
});

UserVaultBeacon.OwnershipTransferred.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordOwnershipTransferred(
    context,
    'UserVaultBeacon.owner()',
    event.params.previousOwner,
    event.params.newOwner,
    meta
  );
  await markProcessed(context, 'UserVaultBeacon', meta);
});

ACLManager.RoleGranted.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordRoleGranted(
    context,
    event.params.role,
    event.params.account,
    event.params.sender,
    meta
  );
  await markProcessed(context, 'ACLManager', meta);
});

PendleACLManager.RoleGranted.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordRoleGranted(
    context,
    event.params.role,
    event.params.account,
    event.params.sender,
    meta,
    PENDLE_AUSD_SURFACE_PREFIX
  );
  await markProcessed(context, 'PendleACLManager', meta);
});

ACLManager.RoleRevoked.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordRoleRevoked(
    context,
    event.params.role,
    event.params.account,
    event.params.sender,
    meta
  );
  await markProcessed(context, 'ACLManager', meta);
});

PendleACLManager.RoleRevoked.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordRoleRevoked(
    context,
    event.params.role,
    event.params.account,
    event.params.sender,
    meta,
    PENDLE_AUSD_SURFACE_PREFIX
  );
  await markProcessed(context, 'PendleACLManager', meta);
});

ACLManager.RoleAdminChanged.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordRoleAdminChanged(
    context,
    event.params.role,
    event.params.previousAdminRole,
    event.params.newAdminRole,
    meta
  );
  await markProcessed(context, 'ACLManager', meta);
});

PendleACLManager.RoleAdminChanged.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordRoleAdminChanged(
    context,
    event.params.role,
    event.params.previousAdminRole,
    event.params.newAdminRole,
    meta,
    PENDLE_AUSD_SURFACE_PREFIX
  );
  await markProcessed(context, 'PendleACLManager', meta);
});
