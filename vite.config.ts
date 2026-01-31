import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  
  return {
    plugins: [react()],
    
    root: 'src/taskpane',
    
    build: {
      outDir: '../../dist/taskpane',
      emptyOutDir: true,
      rollupOptions: {
        input: {
          taskpane: path.resolve(__dirname, 'src/taskpane/taskpane.html'),
        },
      },
      sourcemap: mode === 'development',
    },
    
    server: {
      port: 3000,
      https: mode === 'development' ? {
        key: fs.existsSync('./certs/localhost-key.pem') 
          ? fs.readFileSync('./certs/localhost-key.pem')
          : undefined,
        cert: fs.existsSync('./certs/localhost.pem')
          ? fs.readFileSync('./certs/localhost.pem')
          : undefined,
      } : undefined,
      proxy: {
        '/api': {
          target: env.VITE_API_URL || 'http://localhost:3001',
          changeOrigin: true,
          secure: false,
        },
        '/socket.io': {
          target: env.VITE_API_URL || 'http://localhost:3001',
          changeOrigin: true,
          ws: true,
          secure: false,
        },
      },
    },
    
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@/components': path.resolve(__dirname, './src/taskpane/components'),
        '@/services': path.resolve(__dirname, './src/taskpane/services'),
        '@/hooks': path.resolve(__dirname, './src/taskpane/hooks'),
        '@/types': path.resolve(__dirname, './src/shared/types'),
        '@/utils': path.resolve(__dirname, './src/shared/utils'),
      },
    },
    
    define: {
      'process.env.VITE_API_URL': JSON.stringify(env.VITE_API_URL),
      'process.env.VITE_WS_URL': JSON.stringify(env.VITE_WS_URL),
    },
  };
});
