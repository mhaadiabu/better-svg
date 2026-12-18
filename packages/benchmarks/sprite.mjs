import { mkdir, writeFile, readFile } from "node:fs/promises";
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
await writeFile(
  join(root, "delivery.js"),
  await readFile(new URL("sprite-delivery.js", import.meta.url), "utf8"),
);
const runtime = fileURLToPath(new URL("../svg/dist/react-static.js", import.meta.url));
await writeFile(
  join(root, "client.jsx"),
  `
import './delivery.js';import * as React from 'react';import {createRoot,hydrateRoot} from 'react-dom/client';import {flushSync} from 'react-dom';import {renderToString} from 'react-dom/server';import Sprite from './art.svg?better-svg';import {createStaticSvg} from ${JSON.stringify(runtime)};
const Inline=createStaticSvg(${JSON.stringify(buildPackedSvg(source, "workload", true))});const stage=document.getElementById('stage');
window.hydrateReal=()=>{const errors=[];let loads=0;let element;let root;flushSync(()=>{root=hydrateRoot(stage,React.createElement(Sprite,{title:'SSR',width:24,height:24,ref:node=>element=node,onSvgLoad:()=>loads++}),{onRecoverableError:error=>errors.push(String(error))});});return {root,errors,get element(){return element},get loads(){return loads}};};
window.fallbackProbe=()=>{const root=createRoot(stage);const loads=[];let element;const props={title:'Label',desc:'Description',width:24,height:24,ref:node=>element=node,onSvgLoad:value=>loads.push(value)};flushSync(()=>root.render(React.createElement(Sprite,props)));const sprite=!!element.querySelector('use');flushSync(()=>root.render(React.createElement(Sprite,{...props,fill:'red'})));const fallback=element.querySelectorAll('path').length===100&&!element.querySelector('use');flushSync(()=>root.render(React.createElement(Sprite,props)));const restored=!!element.querySelector('use');root.unmount();if(!sprite||!fallback||!restored||loads.length!==1||loads[0].includes('<use'))throw Error('Dynamic fallback failed');return {sprite,fallback,restored,loads:loads.length};};
window.run=()=>{const results=[];for(const [variant,Icon]of [['inline',Inline],['sprite',Sprite]]){const samples=[];const errors=[];let ref;const tree=React.createElement(React.Fragment,null,...Array.from({length:24},(_,key)=>React.createElement(Icon,{key,title:'Artwork '+key,desc:'Description',width:24,height:24,ref:node=>{if(node)ref=node}})));for(let i=0;i<20;i++){const root=createRoot(stage);const start=performance.now();flushSync(()=>root.render(tree));const elapsed=performance.now()-start;if(!ref||stage.querySelectorAll('svg').length!==24)throw Error('Missing roots');for(const svg of stage.querySelectorAll('svg')){const id=svg.getAttribute('aria-labelledby');if(![...svg.querySelectorAll('[id]')].some(n=>n.id===id))throw Error('Broken label');}if(variant==='sprite'&&stage.querySelectorAll('use').length!==24)throw Error('No sprite');if(i>=5)samples.push(elapsed);flushSync(()=>root.unmount());}stage.innerHTML=renderToString(tree);let root;flushSync(()=>root=hydrateRoot(stage,tree,{onRecoverableError:e=>errors.push(String(e))}));const href=stage.querySelector('use')?.getAttribute('href');const bbox=stage.querySelector('use')?.getBBox();results.push({variant,samples,median:[...samples].sort((a,b)=>a-b)[7],errors,href,bbox:bbox?{width:bbox.width,height:bbox.height}:null});flushSync(()=>root.unmount());}return results;};
`,
);
await build({
  configFile: false,
  root,
  plugins: [svgPlugin({ dirs: [], catalog: false, svgo: false, staticSprite: true })],
  build: { outDir: "dist" },
});
const { execFileSync } = await import("node:child_process");
const ssrCheck = execFileSync(
  process.execPath,
  [fileURLToPath(new URL("sprite-ssr.mjs", import.meta.url))],
  { encoding: "utf8" },
);
console.log(ssrCheck);
const realSSR = JSON.parse(
  await (await import("node:fs/promises")).readFile(join(root, "real-ssr.json"), "utf8"),
);
await writeFile(
  join(root, "dist", "ssr.html"),
  `<div id="stage">${realSSR}</div><script>window.realSSR=${JSON.stringify(realSSR)}</script><script type="module" src="/${(await (await import("node:fs/promises")).readdir(join(root, "dist", "assets"))).find((file) => file.endsWith(".js")).replace(/^/, "assets/")}"></script>`,
);
const server = await preview({
  configFile: false,
  root,
  preview: { host: "127.0.0.1", port: 4180, strictPort: true },
});
server.printUrls();
