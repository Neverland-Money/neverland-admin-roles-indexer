import {
  ACLManager,
  CoreProxyAdmin,
  LeaderboardProxyAdmin,
  PoolAddressesProvider,
  PoolAddressesProviderRegistry,
  ReservesSetupHelper,
  StaticATokenProxyAdmin,
  UserVaultBeacon,
  WrappedTokenGatewayV3,
} from '../../generated';
import { normalizeAddress } from '../helpers/surfaces';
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

PoolAddressesProvider.ACLAdminUpdated.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordAclAdminUpdated(context, event.params.oldAddress, event.params.newAddress, meta);
  await markProcessed(context, 'PoolAddressesProvider', meta);
});

PoolAddressesProvider.ACLManagerUpdated.handler(async ({ event, context }) => {
  const meta = buildEventMeta(event);
  await ensureBootstrap(context, meta);
  await recordAclManagerUpdated(context, event.params.oldAddress, event.params.newAddress, meta);
  await markProcessed(context, 'PoolAddressesProvider', meta);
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
