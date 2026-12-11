import {defineConfig} from 'vite';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
 plugins:[tailwindcss()],
 optimizeDeps:{entries:['index.html']},
 server:{proxy:{'/api':{target:'http://127.0.0.1:4000',changeOrigin:true}}},
 preview:{proxy:{'/api':{target:'http://127.0.0.1:4000',changeOrigin:true}}},
 build:{rollupOptions:{
  onwarn(warning,warn){if(warning.code==='MODULE_LEVEL_DIRECTIVE'&&warning.message.includes('use client'))return;warn(warning)},
  output:{manualChunks(id){if(id.includes('/antd/')||id.includes('@ant-design/'))return 'ant-design';if(id.includes('/react-dom/')||id.includes('/react/'))return 'react-vendor'}}
 }}
});

