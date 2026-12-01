import path from 'node:path';
import { defineConfig } from 'vitest/config';

// تست‌ها فقط لایه داده و منطق نمایش را پوشش می‌دهند (بدون نیاز به مرورگر).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    restoreMocks: true,
  },
  resolve: {
    alias: { '@': path.resolve(process.cwd(), 'src') },
  },
});
