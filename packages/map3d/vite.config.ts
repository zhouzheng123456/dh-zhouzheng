import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import dts from 'vite-plugin-dts'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    vue(),
    dts({
      insertTypesEntry: true,
      tsconfigPath: './tsconfig.json'
    })
  ],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'DhMap3D',
      fileName: 'index'
    },
    rollupOptions: {
      // 将 vue 与 three（含 three/examples/jsm/*）设为外部依赖，避免业务项目重复打包
      external: ['vue', /^three(\/.*)?$/],
      output: {
        globals: {
          vue: 'Vue',
          three: 'THREE'
        }
      }
    }
  }
})
