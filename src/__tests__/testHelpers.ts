import fs from 'node:fs';
import path from 'node:path';

process.env.ENVIO_DISABLE_EXTERNAL_CALLS = 'true';
process.env.ENVIO_DISABLE_ETH_CALLS = 'true';

export const ADDRESSES = {
  provider: '0x0000000000000000000000000000000000000101',
  aclManager: '0x0000000000000000000000000000000000000102',
  nextAclManager: '0x0000000000000000000000000000000000000103',
  registry: '0x0000000000000000000000000000000000000104',
  helper: '0x0000000000000000000000000000000000000105',
  gateway: '0x0000000000000000000000000000000000000106',
  coreProxyAdmin: '0x0000000000000000000000000000000000000107',
  leaderboardProxyAdmin: '0x0000000000000000000000000000000000000108',
  staticATokenProxyAdmin: '0x0000000000000000000000000000000000000109',
  userVaultBeacon: '0x0000000000000000000000000000000000000110',
  pendleProvider: '0x0000000000000000000000000000000000000111',
  pendleAclManager: '0x0000000000000000000000000000000000000112',
  pendleHelper: '0x0000000000000000000000000000000000000113',
  oldOwner: '0x0000000000000000000000000000000000000201',
  newOwner: '0x0000000000000000000000000000000000000202',
  oldAclAdmin: '0x0000000000000000000000000000000000000203',
  newAclAdmin: '0x0000000000000000000000000000000000000204',
  safe: '0x0000000000000000000000000000000000000205',
  sender: '0x0000000000000000000000000000000000000206',
};

let handlersLoaded = false;

function ensureGeneratedLink(generatedLink: string, generatedRoot: string): void {
  if (fs.existsSync(generatedLink)) {
    const stats = fs.lstatSync(generatedLink);

    if (stats.isSymbolicLink()) {
      return;
    }

    if (stats.isDirectory()) {
      fs.rmSync(generatedLink, { recursive: true, force: true });
    } else {
      fs.rmSync(generatedLink, { force: true });
    }
  }

  fs.symlinkSync(generatedRoot, generatedLink, 'dir');
}

export function loadTestHelpers() {
  const cwd = process.cwd();
  const distTestRoot = path.join(cwd, 'dist-test');
  const generatedRoot = path.join(cwd, 'generated');
  const generatedLink = path.join(distTestRoot, 'generated');

  ensureGeneratedLink(generatedLink, generatedRoot);

  if (!handlersLoaded) {
    require(path.join(distTestRoot, 'src', 'handlers', 'admin.js'));
    handlersLoaded = true;
  }

  return require(path.join(generatedRoot, 'src', 'TestHelpers.res.js'));
}

export function createEventDataFactory() {
  let counter = 1;

  return (blockNumber: number, timestamp: number, srcAddress: string) => {
    const txHash = `0x${counter.toString(16).padStart(64, '0')}`;
    const mockEventData = {
      block: { number: blockNumber, timestamp },
      logIndex: counter,
      srcAddress,
      transaction: {
        hash: txHash,
        from: ADDRESSES.sender,
        to: srcAddress,
      },
    };

    counter += 1;

    return { mockEventData };
  };
}
