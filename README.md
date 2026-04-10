# Neverland Admin Roles Indexer

Dedicated Envio HyperIndex repo for Neverland lending admin authority and delayed upgradeability surfaces.

This indexer exists to answer three questions cleanly and event-sourced:

- what each admin surface is
- who currently holds it
- how it changed over time

It does not index user activity, reserves, incentives, or analytics. It only tracks the lending admin, ownership, and delayed upgradeability surfaces relevant to governance and timelock design.

## Indexed Surfaces

ACL roles from `ACLManager`:

- `DEFAULT_ADMIN`
- `POOL_ADMIN`
- `RISK_ADMIN`
- `EMERGENCY_ADMIN`
- `ASSET_LISTING_ADMIN`
- `FLASH_BORROWER`
- `BRIDGE`

Owner and root-governance surfaces:

- `PoolAddressesProvider.owner()`
- `PoolAddressesProvider.getACLAdmin()`
- `PoolAddressesProviderRegistry.owner()`
- `ReservesSetupHelper.owner()`
- `WrappedTokenGatewayV3.owner()`

Delayed upgradeability surfaces:

- `Core ProxyAdmin.owner()`
- `Leaderboard ProxyAdmin.owner()`
- `StaticAToken ProxyAdmin.owner()`
- `UserVaultBeacon.owner()`

## Why This Exists

The existing repo tooling can classify powers and inspect known holders, but the Lending `ACLManager` does not expose enumerable role members onchain. This repo removes that ambiguity by building the holder set from the actual `RoleGranted` and `RoleRevoked` event history, plus ownership transfer events.

That makes it the canonical off-chain source for:

- current holder sets per admin surface
- exact function-level power documentation per surface
- append-only history of grants, revokes, role-admin changes, ownership transfers, and ACL-admin rotation
- current ACL manager address if `PoolAddressesProvider` rotates it

## Data Model

Current-state entities:

- `AdminSurface`
- `KnownAccount`
- `SyncState`

Append-only entities:

- `AdminChange`

`AdminSurface` is the main query surface. Each row includes:

- the surface key, for example `RISK_ADMIN` or `PoolAddressesProvider.owner()`
- its bucket, such as `Immediate risk ops` or `Delayed governance`
- the exact privileged functions attached to that surface
- the current holder set reconstructed from events
- the target-holder recommendation from the timelock split plan

## Contracts

Monad mainnet (`chainId = 143`):

- `PoolAddressesProvider`: `0x49D75170F55C964dfdd6726c74fdEDEe75553A0f`
- `ACLManager`: `0x73A78AFa04b629e22db3BEC357bfc4a8B4f149DF`
- `PoolAddressesProviderRegistry`: `0xD0CCDe10CAcd12f1c839Db6400B82a82ab90fa9B`
- `ReservesSetupHelper`: `0xE7D17A88C66b4ED0b73872937cdC5e081C118DcD`
- `WrappedTokenGatewayV3`: `0x800409dBd7157813BB76501c30e04596Cc478f25`
- `CoreProxyAdmin`: `0x6400650cED1eD7179143D40b4431c3cC8c068D90`
- `LeaderboardProxyAdmin`: `0x400916532d9298acfFD49B826258738115CF23f1`
- `StaticATokenProxyAdmin`: `0x0cBe49645BCC84eD90A6aA4D93dfEb2Cc836F721`
- `UserVaultBeacon`: `0xc9Fe3Db9b14A538FaB2eeBa33a8FeaB6ED7DdCeb`

The indexer starts from block `32587107` on Monad mainnet. That start block is
chosen to cover the authoritative governance and delayed-upgrade surfaces this
repo tracks while keeping sync time practical for local verification.

## Current Mainnet Holder Report

Snapshot captured on `2026-04-05` from a local sync plus live `cast call` cross-checks.

### Lending / Governance Surfaces

| Surface                                 | Current holder(s)                            | Notes                                                             |
| --------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------- |
| `DEFAULT_ADMIN`                         | `0x57976e192C45461F5958045a0bC57102e90440eD` | Governance Safe is the only live holder.                          |
| `POOL_ADMIN`                            | `0x57976e192C45461F5958045a0bC57102e90440eD` | Governance Safe is the only live holder.                          |
| `RISK_ADMIN`                            | `0x57976e192C45461F5958045a0bC57102e90440eD` | Governance Safe is the only live holder.                          |
| `EMERGENCY_ADMIN`                       | `0x06Fe1d4F4B7cA7D3d1fB3164968F0F7383D02e0E` | Sentinel Safe is the only live holder.                            |
| `ASSET_LISTING_ADMIN`                   | none                                         | Currently unset.                                                  |
| `FLASH_BORROWER`                        | none                                         | Currently unset.                                                  |
| `BRIDGE`                                | none                                         | Currently unset.                                                  |
| `PoolAddressesProvider.getACLAdmin()`   | `0x57976e192C45461F5958045a0bC57102e90440eD` | Governance Safe still controls ACL seeding.                       |
| `PoolAddressesProvider.owner()`         | `0x57976e192C45461F5958045a0bC57102e90440eD` | Governance Safe still controls provider upgrades and root wiring. |
| `PoolAddressesProviderRegistry.owner()` | `0x57976e192C45461F5958045a0bC57102e90440eD` | Governance Safe still owns the registry.                          |
| `ReservesSetupHelper.owner()`           | `0x57976e192C45461F5958045a0bC57102e90440eD` | Governance Safe still owns the onboarding helper.                 |
| `WrappedTokenGatewayV3.owner()`         | `0x57976e192C45461F5958045a0bC57102e90440eD` | Governance Safe still owns the wrapped-native gateway.            |

### Delayed Upgradeability Surfaces

| Surface                           | Current holder(s)                            | Notes                                                                                                                                    |
| --------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `Core ProxyAdmin.owner()`         | `0x8D3e4D6188D207641E3d8f9c08e43956D4Daa66A` | Core tokenomics upgradeability is still direct today and is the surface intended to migrate to delayed governance.                       |
| `Leaderboard ProxyAdmin.owner()`  | `0x57976e192C45461F5958045a0bC57102e90440eD` | Governance Safe directly holds leaderboard upgradeability in phase 1.                                                                    |
| `StaticAToken ProxyAdmin.owner()` | `0x57976e192C45461F5958045a0bC57102e90440eD` | Static wrapper upgradeability is still direct today and should migrate to GovernanceTimelock with the other delayed ProxyAdmin surfaces. |
| `UserVaultBeacon.owner()`         | `0x8D3e4D6188D207641E3d8f9c08e43956D4Daa66A` | Beacon upgradeability is paired with the core tokenomics migration path.                                                                 |

## Queries

Example GraphQL query for current holders and powers:

```graphql
query AdminSurfaces {
  AdminSurface(order_by: { bucket: asc, key: asc }) {
    key
    bucket
    surfaceKind
    contractName
    contractAddress
    currentHolders
    roleAdminKey
    functions
    targetHolder
  }
}
```

Example GraphQL query for the full history of one surface:

```graphql
query RiskAdminHistory {
  AdminChange(
    where: { surfaceKey: { _eq: "RISK_ADMIN" } }
    order_by: [{ blockNumber: asc }, { logIndex: asc }]
  ) {
    changeType
    previousValue
    newValue
    actor
    txHash
    blockNumber
    timestamp
  }
}
```

## Local Development

```bash
pnpm install
pnpm run codegen
pnpm run local:docker:up
pnpm run dev
```

Common commands:

- `pnpm run codegen`
- `pnpm run build`
- `pnpm run dev`
- `pnpm run start`
- `pnpm run test`
- `pnpm run type-check`
- `pnpm run local:docker:up`
- `pnpm run local:docker:down`

## Design Rules

- Index only authority surfaces, not general protocol activity.
- Build current role holders strictly from event history, not address heuristics.
- Keep the role and power classification explicit in indexed data.
- Treat `PoolAddressesProvider.ACLManagerUpdated` as a state reset for ACL-role holders, because authority moves to a new manager contract.
- Keep the repo small enough to audit quickly.
