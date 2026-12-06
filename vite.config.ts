import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // 硬约束:必须是相对路径,否则打包成 file:// 后资源全部加载失败
  base: './',
  plugins: [react()],
  server: {
    watch: {
      // 编辑器的原子写会在源文件旁生成 .tmpdir,Windows 下监听它容易 EBUSY
      ignored: ['**/*.tmpdir/**', '**/.tmp-*/**', '**/.tmp-corpus/**'],
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // 绿色版直接双击打开,不生成 sourcemap,减小体积
    sourcemap: false,
  },
  test: {
    // core 层是纯函数,默认不开 DOM 环境;需要时在单个测试文件里自行声明
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
