import {defineConfig} from 'vite'
export default defineConfig({
 base:'/zerobook-flap/',build:{target:'esnext',chunkSizeWarningLimit:3000},
 worker:{format:'es'},
 optimizeDeps:{esbuildOptions:{target:'esnext'},exclude:['@aztec/bb.js','@noir-lang/noir_js','@noir-lang/acvm_js','@noir-lang/noirc_abi']}
})
