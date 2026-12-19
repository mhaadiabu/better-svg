import { mkdir, writeFile, readFile, symlink } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { build, preview } from "vite";
const require = createRequire(new URL("../svg/package.json", import.meta.url));
const { compile } = require("svelte/compiler");
const root = fileURLToPath(new URL(".cache/adapters/", import.meta.url));
await mkdir(root, { recursive: true });
try {
  await symlink(
    fileURLToPath(new URL("../svg/node_modules", import.meta.url)),
    root + "node_modules",
    "dir",
  );
} catch (error) {
  if (error.code !== "EEXIST") throw error;
}
const svelte = fileURLToPath(new URL("../svg/src/svelte/SVG.svelte", import.meta.url));
const vue = fileURLToPath(new URL("../svg/src/vue/SVG.ts", import.meta.url));
await writeFile(
  root + "Wrapper.svelte",
  `<script>import SVG from ${JSON.stringify(svelte)};let props=$state({src:'<svg viewBox="0 0 24 24"><path fill="red" d="M0 0h10v10z"/></svg>',title:'First',fill:'blue',onSvgLoad:()=>window.svelteLoads++});window.svelteLoads=0;window.updateSvelte=()=>{props.title='Updated';props.fill='green';props.width=32;};</script><SVG {...props}/>`,
);
await writeFile(
  root + "index.html",
  '<div id="svelte"></div><div id="vue"></div><script type="module" src="/client.js"></script>',
);
await writeFile(
  root + "client.js",
  `import {mount,unmount,tick}from'svelte';import Wrapper from './Wrapper.svelte';import {createApp,h,reactive,nextTick}from'vue';import {SVG}from${JSON.stringify(vue)};
window.runAdapters=async()=>{const svelte=document.getElementById('svelte');const vue=document.getElementById('vue');const instance=mount(Wrapper,{target:svelte});let vueLoads=0;const props=reactive({src:'<svg viewBox="0 0 24 24"><path fill="red" d="M0 0h10v10z"/></svg>',title:'First',fill:'blue',onSvgLoad:()=>vueLoads++});const app=createApp({render:()=>h(SVG,props)});app.mount(vue);for(let i=0;i<20&&(!svelte.querySelector('svg')||!vue.querySelector('svg'));i++)await new Promise(r=>setTimeout(r,5));window.updateSvelte();props.title='Updated';props.fill='green';props.width=32;await tick();await nextTick();for(const container of [svelte,vue]){if(container.querySelector('title')?.textContent!=='Updated'||container.querySelector('path')?.getAttribute('fill')!=='green'||container.querySelector('svg')?.getAttribute('width')!=='32')throw Error('Adapter presentation mismatch');}if(window.svelteLoads!==1||vueLoads!==1)throw Error('Presentation change reloaded source');await unmount(instance);app.unmount();if(svelte.children.length||vue.children.length)throw Error('Cleanup failed');return {svelte:true,vue:true,presentationUpdates:true,loadCallbacks:1,cleanup:true};};`,
);
await build({
  configFile: false,
  root,
  plugins: [
    {
      name: "compile-svelte-probe",
      async transform(_code, id) {
        if (id.endsWith(".svelte"))
          return {
            code: compile(await readFile(id, "utf8"), {
              filename: id,
              generate: "client",
              dev: false,
            }).js.code,
            map: null,
          };
      },
    },
  ],
  build: { outDir: "dist" },
});
const server = await preview({
  configFile: false,
  root,
  preview: { host: "127.0.0.1", port: 4181, strictPort: true },
});
server.printUrls();
