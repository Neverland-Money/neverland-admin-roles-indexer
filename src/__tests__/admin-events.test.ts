import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ROLE_HASHES, TARGET_HOLDERS, ZERO_HASH } from '../helpers/surfaces';
import { ADDRESSES, createEventDataFactory, loadTestHelpers } from './testHelpers';

test('role grants, revokes, and role-admin changes update admin surfaces', async () => {
  const TestHelpers = loadTestHelpers();
  let mockDb = TestHelpers.MockDb.createMockDb();
  const eventData = createEventDataFactory();

  const granted = TestHelpers.ACLManager.RoleGranted.createMockEvent({
    role: ROLE_HASHES.RISK_ADMIN,
    account: ADDRESSES.safe,
    sender: ADDRESSES.sender,
    ...eventData(100, 1000, ADDRESSES.aclManager),
  });

  mockDb = await TestHelpers.ACLManager.RoleGranted.processEvent({
    event: granted,
    mockDb,
  });

  const riskSurface = mockDb.entities.AdminSurface.get('RISK_ADMIN');
  assert.ok(riskSurface);
  assert.deepEqual(riskSurface.currentHolders, [ADDRESSES.safe]);
  assert.equal(riskSurface.contractAddress, ADDRESSES.aclManager);
  assert.equal(riskSurface.bucket, 'Delayed risk governance');
  assert.equal(riskSurface.targetHolder, TARGET_HOLDERS.delayedRiskGovernance);

  const roleAdminChanged = TestHelpers.ACLManager.RoleAdminChanged.createMockEvent({
    role: ROLE_HASHES.RISK_ADMIN,
    previousAdminRole: ZERO_HASH,
    newAdminRole: ROLE_HASHES.POOL_ADMIN,
    ...eventData(101, 1010, ADDRESSES.aclManager),
  });

  mockDb = await TestHelpers.ACLManager.RoleAdminChanged.processEvent({
    event: roleAdminChanged,
    mockDb,
  });

  const updatedSurface = mockDb.entities.AdminSurface.get('RISK_ADMIN');
  assert.equal(updatedSurface?.roleAdminHash, ROLE_HASHES.POOL_ADMIN.toLowerCase());
  assert.equal(updatedSurface?.roleAdminKey, 'POOL_ADMIN');

  const revoked = TestHelpers.ACLManager.RoleRevoked.createMockEvent({
    role: ROLE_HASHES.RISK_ADMIN,
    account: ADDRESSES.safe,
    sender: ADDRESSES.sender,
    ...eventData(102, 1020, ADDRESSES.aclManager),
  });

  mockDb = await TestHelpers.ACLManager.RoleRevoked.processEvent({
    event: revoked,
    mockDb,
  });

  assert.deepEqual(mockDb.entities.AdminSurface.get('RISK_ADMIN')?.currentHolders, []);
  assert.ok(
    mockDb.entities.AdminChange.get(`${revoked.transaction.hash}-${revoked.logIndex}-RISK_ADMIN`)
  );
});

test('ownership and acl-admin updates set the current holder on owner surfaces', async () => {
  const TestHelpers = loadTestHelpers();
  let mockDb = TestHelpers.MockDb.createMockDb();
  const eventData = createEventDataFactory();

  const ownership = TestHelpers.PoolAddressesProvider.OwnershipTransferred.createMockEvent({
    previousOwner: ADDRESSES.oldOwner,
    newOwner: ADDRESSES.newOwner,
    ...eventData(110, 1100, ADDRESSES.provider),
  });

  mockDb = await TestHelpers.PoolAddressesProvider.OwnershipTransferred.processEvent({
    event: ownership,
    mockDb,
  });

  assert.deepEqual(
    mockDb.entities.AdminSurface.get('PoolAddressesProvider.owner()')?.currentHolders,
    [ADDRESSES.newOwner]
  );

  const aclAdmin = TestHelpers.PoolAddressesProvider.ACLAdminUpdated.createMockEvent({
    oldAddress: ADDRESSES.oldAclAdmin,
    newAddress: ADDRESSES.newAclAdmin,
    ...eventData(111, 1110, ADDRESSES.provider),
  });

  mockDb = await TestHelpers.PoolAddressesProvider.ACLAdminUpdated.processEvent({
    event: aclAdmin,
    mockDb,
  });

  assert.deepEqual(
    mockDb.entities.AdminSurface.get('PoolAddressesProvider.getACLAdmin()')?.currentHolders,
    [ADDRESSES.newAclAdmin]
  );
});

test('isolated Pendle AUSD events update pool-keyed admin surfaces', async () => {
  const TestHelpers = loadTestHelpers();
  let mockDb = TestHelpers.MockDb.createMockDb();
  const eventData = createEventDataFactory();

  const roleGranted = TestHelpers.PendleACLManager.RoleGranted.createMockEvent({
    role: ROLE_HASHES.POOL_ADMIN,
    account: ADDRESSES.safe,
    sender: ADDRESSES.sender,
    ...eventData(130, 1300, ADDRESSES.pendleAclManager),
  });

  mockDb = await TestHelpers.PendleACLManager.RoleGranted.processEvent({
    event: roleGranted,
    mockDb,
  });

  const isolatedPoolAdmin = mockDb.entities.AdminSurface.get('neverland-pendle-ausd:POOL_ADMIN');
  assert.ok(isolatedPoolAdmin);
  assert.deepEqual(isolatedPoolAdmin.currentHolders, [ADDRESSES.safe]);
  assert.equal(isolatedPoolAdmin.contractAddress, ADDRESSES.pendleAclManager);
  assert.deepEqual(mockDb.entities.AdminSurface.get('POOL_ADMIN')?.currentHolders, []);

  const ownership = TestHelpers.PendlePoolAddressesProvider.OwnershipTransferred.createMockEvent({
    previousOwner: ADDRESSES.oldOwner,
    newOwner: ADDRESSES.safe,
    ...eventData(131, 1310, ADDRESSES.pendleProvider),
  });

  mockDb = await TestHelpers.PendlePoolAddressesProvider.OwnershipTransferred.processEvent({
    event: ownership,
    mockDb,
  });

  assert.deepEqual(
    mockDb.entities.AdminSurface.get('neverland-pendle-ausd:PoolAddressesProvider.owner()')
      ?.currentHolders,
    [ADDRESSES.safe]
  );
});

test('tokenomics upgradeability owner surfaces are tracked from ownership transfer events', async () => {
  const TestHelpers = loadTestHelpers();
  let mockDb = TestHelpers.MockDb.createMockDb();
  const eventData = createEventDataFactory();

  const coreProxyAdminTransfer = TestHelpers.CoreProxyAdmin.OwnershipTransferred.createMockEvent({
    previousOwner: ADDRESSES.oldOwner,
    newOwner: ADDRESSES.newOwner,
    ...eventData(112, 1120, ADDRESSES.coreProxyAdmin),
  });

  mockDb = await TestHelpers.CoreProxyAdmin.OwnershipTransferred.processEvent({
    event: coreProxyAdminTransfer,
    mockDb,
  });

  assert.deepEqual(mockDb.entities.AdminSurface.get('Core ProxyAdmin.owner()')?.currentHolders, [
    ADDRESSES.newOwner,
  ]);

  const leaderboardProxyAdminTransfer =
    TestHelpers.LeaderboardProxyAdmin.OwnershipTransferred.createMockEvent({
      previousOwner: ADDRESSES.oldOwner,
      newOwner: ADDRESSES.safe,
      ...eventData(113, 1130, ADDRESSES.leaderboardProxyAdmin),
    });

  mockDb = await TestHelpers.LeaderboardProxyAdmin.OwnershipTransferred.processEvent({
    event: leaderboardProxyAdminTransfer,
    mockDb,
  });

  assert.deepEqual(
    mockDb.entities.AdminSurface.get('Leaderboard ProxyAdmin.owner()')?.currentHolders,
    [ADDRESSES.safe]
  );

  const staticATokenProxyAdminTransfer =
    TestHelpers.StaticATokenProxyAdmin.OwnershipTransferred.createMockEvent({
      previousOwner: ADDRESSES.oldOwner,
      newOwner: ADDRESSES.safe,
      ...eventData(114, 1140, ADDRESSES.staticATokenProxyAdmin),
    });

  mockDb = await TestHelpers.StaticATokenProxyAdmin.OwnershipTransferred.processEvent({
    event: staticATokenProxyAdminTransfer,
    mockDb,
  });

  assert.deepEqual(
    mockDb.entities.AdminSurface.get('StaticAToken ProxyAdmin.owner()')?.currentHolders,
    [ADDRESSES.safe]
  );

  const userVaultBeaconTransfer = TestHelpers.UserVaultBeacon.OwnershipTransferred.createMockEvent({
    previousOwner: ADDRESSES.oldOwner,
    newOwner: ADDRESSES.newAclAdmin,
    ...eventData(115, 1150, ADDRESSES.userVaultBeacon),
  });

  mockDb = await TestHelpers.UserVaultBeacon.OwnershipTransferred.processEvent({
    event: userVaultBeaconTransfer,
    mockDb,
  });

  assert.deepEqual(mockDb.entities.AdminSurface.get('UserVaultBeacon.owner()')?.currentHolders, [
    ADDRESSES.newAclAdmin,
  ]);
});

test('existing admin surfaces refresh static metadata on subsequent events', async () => {
  const TestHelpers = loadTestHelpers();
  let mockDb = TestHelpers.MockDb.createMockDb();
  const eventData = createEventDataFactory();

  const firstTransfer = TestHelpers.LeaderboardProxyAdmin.OwnershipTransferred.createMockEvent({
    previousOwner: ADDRESSES.oldOwner,
    newOwner: ADDRESSES.safe,
    ...eventData(116, 1160, ADDRESSES.leaderboardProxyAdmin),
  });

  mockDb = await TestHelpers.LeaderboardProxyAdmin.OwnershipTransferred.processEvent({
    event: firstTransfer,
    mockDb,
  });

  const staleSurface = mockDb.entities.AdminSurface.get('Leaderboard ProxyAdmin.owner()');
  assert.ok(staleSurface);
  mockDb.entities.AdminSurface.set({
    ...staleSurface,
    bucket: 'Direct phase-1 tokenomics',
    note: 'Stale local metadata',
    targetHolder: 'Remain direct and immediate in phase 1',
  });

  const secondTransfer = TestHelpers.LeaderboardProxyAdmin.OwnershipTransferred.createMockEvent({
    previousOwner: ADDRESSES.safe,
    newOwner: ADDRESSES.newOwner,
    ...eventData(117, 1170, ADDRESSES.leaderboardProxyAdmin),
  });

  mockDb = await TestHelpers.LeaderboardProxyAdmin.OwnershipTransferred.processEvent({
    event: secondTransfer,
    mockDb,
  });

  const refreshedSurface = mockDb.entities.AdminSurface.get('Leaderboard ProxyAdmin.owner()');
  assert.equal(refreshedSurface?.bucket, 'Delayed governance');
  assert.equal(refreshedSurface?.targetHolder, TARGET_HOLDERS.delayedGovernance);
  assert.match(refreshedSurface?.note || '', /GovernanceTimelock/i);
  assert.deepEqual(refreshedSurface?.currentHolders, [ADDRESSES.newOwner]);
});

test('acl manager rotation clears current acl-role holders and updates sync state', async () => {
  const TestHelpers = loadTestHelpers();
  let mockDb = TestHelpers.MockDb.createMockDb();
  const eventData = createEventDataFactory();

  const granted = TestHelpers.ACLManager.RoleGranted.createMockEvent({
    role: ROLE_HASHES.POOL_ADMIN,
    account: ADDRESSES.safe,
    sender: ADDRESSES.sender,
    ...eventData(120, 1200, ADDRESSES.aclManager),
  });

  mockDb = await TestHelpers.ACLManager.RoleGranted.processEvent({
    event: granted,
    mockDb,
  });

  const rotated = TestHelpers.PoolAddressesProvider.ACLManagerUpdated.createMockEvent({
    oldAddress: ADDRESSES.aclManager,
    newAddress: ADDRESSES.nextAclManager,
    ...eventData(121, 1210, ADDRESSES.provider),
  });

  mockDb = await TestHelpers.PoolAddressesProvider.ACLManagerUpdated.processEvent({
    event: rotated,
    mockDb,
  });

  const poolAdminSurface = mockDb.entities.AdminSurface.get('POOL_ADMIN');
  assert.deepEqual(poolAdminSurface?.currentHolders, []);
  assert.equal(poolAdminSurface?.contractAddress, ADDRESSES.nextAclManager);
  assert.equal(mockDb.entities.SyncState.get('current')?.aclManager, ADDRESSES.nextAclManager);
  assert.ok(
    mockDb.entities.AdminChange.get(
      `${rotated.transaction.hash}-${rotated.logIndex}-PoolAddressesProvider.owner()`
    )
  );
});
