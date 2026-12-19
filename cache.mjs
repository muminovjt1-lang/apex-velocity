import { readdirSync, writeFileSync } from "node:fs";
const urls = [
  "/",
  ...readdirSync("dist", { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name !== "sw.js")
    .map((f) => f.parentPath.slice(4) + "/" + f.name),
];
writeFileSync(
  "dist/sw.js",
  `
const key="av-${Date.now()}", urls=${JSON.stringify(urls)}
self.oninstall=event=>event.waitUntil(caches.open(key).then(c=>c.addAll(urls)).then(()=>self.skipWaiting()))
self.onactivate=event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("av-")&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=event=>{
 const request=event.request
 if(request.method!=="GET"||new URL(request.url).origin!==location.origin)return
 event.respondWith((async()=>{
  const cache=await caches.open(key)
  const match=await cache.match(request,{ignoreVary:true})
  if(match)return match
  try{return await fetch(request)}
  catch(error){
   if(request.mode==="navigate")return cache.match("/",{ignoreVary:true})
   throw error
  }
 })())
}
`,
);
