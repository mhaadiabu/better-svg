import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { build, preview } from "vite";
import { svgPlugin } from "../svg/dist/vite/plugin.js";
import { buildPackedSvg } from "../svg/dist/vite/precompile.js";
const root = fileURLToPath(new URL(".cache/sprite/", import.meta.url));
await mkdir(root, { recursive: true });
const source = `<svg viewBox="0 0 100 100">${Array.from({ length: 100 }, (_, i) => `<path d="M${i} 0h1v10z"/>`).join("")}</svg>`;
await writeFile(join(root, "art.svg"), source);
await writeFile(
  join(root, "index.html"),
  '<div id="stage"></div><script type="module" src="/client.jsx"></script>',
);
const runtime = fileURLToPath(new URL("../svg/dist/react-static.js", import.meta.url));
await writeFile(
  join(root, "client.jsx"),
  `
import * as React from 'react';import {createRoot,hydrateRoot} from 'react-dom/client';import {flushSync} from 'react-dom';import {renderToString} from 'react-dom/server';import Sprite from './art.svg?better-svg';import {createStaticSvg} from ${JSON.stringify(runtime)};
const Inline=createStaticSvg(${JSON.stringify(buildPackedSvg(source, "workload", true))});const stage=document.getElementById('stage');
window.run=()=>{const results=[];for(const [variant,Icon]of [['inline',Inline],['sprite',Sprite]]){const samples=[];const errors=[];let ref;const tree=React.createElement(React.Fragment,null,...Array.from({length:24},(_,key)=>React.createElement(Icon,{key,title:'Artwork '+key,desc:'Description',width:24,height:24,ref:node=>{if(node)ref=node}})));for(let i=0;i<20;i++){const root=createRoot(stage);const start=performance.now();flushSync(()=>root.render(tree));const elapsed=performance.now()-start;if(!ref||stage.querySelectorAll('svg').length!==24)throw Error('Missing roots');for(const svg of stage.querySelectorAll('svg')){const id=svg.getAttribute('aria-labelledby');if(![...svg.querySelectorAll('[id]')].some(n=>n.id===id))throw Error('Broken label');}if(variant==='sprite'&&stage.querySelectorAll('use').length!==24)throw Error('No sprite');if(i>=5)samples.push(elapsed);flushSync(()=>root.unmount());}stage.innerHTML=renderToString(tree);let root;flushSync(()=>root=hydrateRoot(stage,tree,{onRecoverableError:e=>errors.push(String(e))}));const href=stage.querySelector('use')?.getAttribute('href');const bbox=stage.querySelector('use')?.getBBox();results.push({variant,samples,median:[...samples].sort((a,b)=>a-b)[7],errors,href,bbox:bbox?{width:bbox.width,height:bbox.height}:null});flushSync(()=>root.unmount());}return results;};
`,
);
await build({
  configFile: false,
  root,
  plugins: [svgPlugin({ dirs: [], catalog: false, svgo: false, staticSprite: true })],
  build: { outDir: "dist" },
});
const server = await preview({
  configFile: false,
  root,
  preview: { host: "127.0.0.1", port: 4180, strictPort: true },
});
server.printUrls();
