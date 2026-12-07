import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { environment: 'node', env: { LOOPSHORTS_DB: ':memory:' } } });
