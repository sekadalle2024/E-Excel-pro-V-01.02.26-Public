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
        output: {
          // Manual chunk splitting for better caching
          manualChunks: (id) => {
            // Vendor chunks
            if (id.includes('node_modules')) {
              // React and related libraries
              if (id.includes('react') || id.includes('react-dom') || id.includes('react-window')) {
                return 'vendor-react';
              }
              // Fluent UI components
              if (id.includes('@fluentui')) {
                return 'vendor-fluent';
              }
              // Chart libraries
              if (id.includes('recharts') || id.includes('prismjs')) {
                return 'vendor-viz';
              }
              // Socket.io and axios
              if (id.includes('socket.io-client') || id.includes('axios')) {
                return 'vendor-network';
              }
              // Other vendor code
              return 'vendor-other';
            }
            
            // Application chunks
            if (id.includes('src/taskpane/components/Chat')) {
              return 'app-chat';
            }
            if (id.includes('src/taskpane/components/Financial')) {
              return 'app-financial';
            }
            if (id.includes('src/taskpane/services')) {
              return 'app-services';
            }
          },
          // Optimize chunk size
          chunkFileNames: 'assets/[name]-[hash].js',
          entryFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash].[ext]',
        },
      },
      sourcemap: mode === 'development',
      // Optimize build
      minify: mode === 'production' ? 'terser' : false,
      terserOptions: mode === 'production' ? {
        compress: {
          drop_console: true, // Remove console.log in production
          drop_debugger: true,
        },
      } : undefined,
      // Set chunk size warning limit
      chunkSizeWarningLimit: 1000, // 1000 KB
      // Enable CSS code splitting
      cssCodeSplit: true,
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
