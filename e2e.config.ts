import { claudeCode } from '@e2e-dev/acp';
import { web } from '@e2e-dev/web';
import type { E2EConfig } from 'e2e';

export default {
  tests: 'tests-e2e/**/*.e2e.ts',
  // One worker, so AI runs do not compete for the same model quota and timings stay comparable.
  workers: 1,
  retries: 0,
  timeout: 300_000,
  // Agent steps run on the local Claude Code login. Locator-only tests never start it.
  agents: { default: { executor: claudeCode({ model: 'sonnet' }) } },
  targets: [{
    engine: web(),
    app: {
      url: 'http://127.0.0.1:0',
      command: {
        executable: 'node',
        args: ['app/server.js'],
        env: {
          PORT: '{port}',
          APPROVAL_DB: ':memory:',
          // Set APPROVAL_LEGACY_BUG=1 to check whether a suite detects BUG-001.
          APPROVAL_LEGACY_BUG: process.env.APPROVAL_LEGACY_BUG ?? '0',
        },
      },
    },
  }],
} satisfies E2EConfig;
