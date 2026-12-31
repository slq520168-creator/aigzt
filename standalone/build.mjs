import {readFile,writeFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {mandarinAssets} from "./local-models/asr-assets.mjs";
const here=dirname(fileURLToPath(import.meta.url));
const output=resolve(process.argv[2]||resolve(here,"dist/worker.mjs"));
let source=await readFile(resolve(here,"worker.js"),"utf8");
const values=Object.fromEntries(await Promise.all(["index.html","style.css","client.js","admin/index.html","admin/style.css","admin/app.js"].map(async file=>[file,await readFile(resolve(here,file),"utf8")])));

// Bundle speech normalization into the current client script so the click
// that unlocks browser audio is not lost waiting for a second request.
const speechNormalizer=await readFile(resolve(here,"speech-normalize.mjs"),"utf8");
const speechExport="export function normalizeMandarinSpeech(";
if(speechNormalizer.split(speechExport).length!==2)throw Error("Missing speech normalizer export");
const clientMarker="/* BUILD_SPEECH_NORMALIZER */";
if(values["client.js"].split(clientMarker).length!==2)throw Error("Missing speech normalizer marker");
values["client.js"]=values["client.js"].replace(clientMarker,()=> "const normalizeMandarinSpeech=(()=>{"+speechNormalizer.replace(speechExport,"function normalizeMandarinSpeech(")+"\nreturn normalizeMandarinSpeech;})();");

// These URLs are immutable in the browser. Tie both to the exact built JS and
// CSS so a deployed UI fix never needs a hard refresh or a storage reset.
const assetDecl=/const ASSET_VERSION="([A-Za-z0-9.-]+)";/;
const baseAssetVersion=source.match(assetDecl)?.[1];
if(!baseAssetVersion)throw Error("Missing static asset version");
const assetFingerprint=createHash("sha256").update(values["client.js"]).update("\0").update(values["style.css"]).digest("hex").slice(0,16);
const builtAssetsVersion=baseAssetVersion+"-"+assetFingerprint;
for(const file of ["app.js","style.css"]){
 const previous="/"+file+"?v="+baseAssetVersion;
 if(values["index.html"].split(previous).length!==2)throw Error("Missing page asset version: "+file);
 values["index.html"]=values["index.html"].replace(previous,"/"+file+"?v="+builtAssetsVersion);
}
source=source.replace(assetDecl,'const ASSET_VERSION="'+builtAssetsVersion+'";');

const evidenceMarker="/* BUILD VIDEO EVIDENCE */";
if(source.split(evidenceMarker).length!==2)throw Error("Missing video evidence marker");
const evidenceSource=await readFile(resolve(here,"local-models/video-evidence.mjs"),"utf8");
source=source.replace(evidenceMarker,()=> "const {validateVideoEvidence,videoEvidenceContext}=(()=>{"+evidenceSource.replace(/^export /gm,"")+"\nreturn {validateVideoEvidence,videoEvidenceContext};})();");

const desktopMarker="/* BUILD DESKTOP DOWNLOAD */";
if(source.split(desktopMarker).length!==2)throw Error("Missing desktop download component");
const desktopModule=await readFile(resolve(here,"desktop-download.mjs"),"utf8");
const desktopExport="export async function desktopDownloadRoute(";
if(desktopModule.split(desktopExport).length!==2)throw Error("Missing desktop download route");
source=source.replace(desktopMarker,()=> "const desktopDownloadRoute=(()=>{"+desktopModule.replace(desktopExport,"async function desktopDownloadRoute(")+"\nreturn desktopDownloadRoute;})();");
const version=source.match(/const VERSION="aigzt-cf-(\d+(?:\.\d+)+)(?:-|")/)?.[1];
const releaseLabel="__AIGZT_RELEASE_LABEL__";
if(!version||values["index.html"].split(releaseLabel).length!==2)throw Error("Missing standalone release label");
values["index.html"]=values["index.html"].replace(releaseLabel,version);

for(const [marker,file] of [["__HTML__","index.html"],["__CSS__","style.css"],["__CLIENT__","client.js"],["__ADMIN_HTML__","admin/index.html"],["__ADMIN_CSS__","admin/style.css"],["__ADMIN_JS__","admin/app.js"]]){
 if(source.split(marker).length!==2)throw new Error("Unexpected build placeholder: "+marker);
 source=source.replace(marker,()=>JSON.stringify(values[file]));
}
for(const [marker,path] of [["/* BUILD_ADMIN_VISITS */","admin/visit-metrics.js"],["/* BUILD_WORK_PROVIDER_EVIDENCE */","work/work-provider-evidence.js"],["/* BUILD_ADMIN_TOOL_OVERRIDES */","admin/tool-overrides.js"],["/* BUILD_MCP_CONNECTORS */","work/mcp-connectors.js"],["/* BUILD_MCP_OAUTH */","work/mcp-oauth.js"],["/* BUILD_GITHUB_BUILD_JOBS */","work/github-build-jobs.js"],["/* BUILD_WORK_DISPATCH_POLICY */","work/work-dispatch-policy.js"]]){
 if(source.split(marker).length!==2)throw Error("Missing Worker component marker: "+path);
 const fragment=await readFile(resolve(here,path),"utf8");source=source.replace(marker,()=>fragment);
}
const localModelPaths=["local-media.mjs","local-media.css","image-browser.mjs","local-text-diff.mjs","local-text-diff.css","pdf-browser.mjs","pdf-worker.mjs","pdf-page-ranges.mjs","pdf-lib-1.17.1.min.js","PDF-LIB-NOTICE.txt","public.html","public.css","public.mjs","runner.mjs","runtime.mjs","worker.mjs","wave.mjs","remote.mjs","media.mjs","video-browser.mjs","video-evidence.mjs","model-cache.mjs","chat-model-cache.mjs","large-model-file.mjs","chat-inference.mjs","chat-files.mjs","gguf-inference.mjs","gguf-worker.mjs","hash-wasm-4.12.0.mjs","HASH-WASM-LICENSE.txt","LLAMA-3.2-LICENSE.txt","LOCAL-MODEL-NOTICES.txt","chat-session.mjs","offline-policy.mjs","local-offline-sw.mjs","ocr.mjs","ASR-NOTICES.txt","asr.mjs","asr-assets.mjs","asr-vendor.mjs"];
const diskManifest=JSON.parse(await readFile(resolve(here,"local-models/assets.json"),"utf8"));
const localModels=["swin2sr","bge","qwen3_06b","smolvlm256","kokoro"];
const ocrManifest=JSON.parse(await readFile(resolve(here,"local-models/ocr-assets.json"),"utf8"));
const localModelAssets=Object.fromEntries(await Promise.all(localModelPaths.map(async path=>{
 let value=await readFile(resolve(here,"local-models",path),"utf8");
 if(path==="hash-wasm-4.12.0.mjs"&&createHash("sha256").update(value).digest("hex")!==diskManifest.gguf.runtime.find(a=>a.path==="hash-wasm.mjs")?.sha256)throw Error("Pinned hash runtime checksum mismatch");
 if(path==="local-offline-sw.mjs"){
  const policy=await readFile(resolve(here,"local-models/offline-policy.mjs"),"utf8");
  if(!policy.includes("export function isOfflineShellAsset(")||!value.includes("/* BUILD OFFLINE POLICY */"))throw Error("Missing offline policy build marker");
  value=value.replace("/* BUILD OFFLINE POLICY */",()=>policy.replace("export function isOfflineShellAsset(","function isOfflineShellAsset(")).replaceAll("__LOCAL_OFFLINE_ASSET_VERSION__",builtAssetsVersion);
 }
 if(path==="worker.mjs"){
  if(value.split("const DEPLOYED=false;").length!==2)throw Error("Local model build marker missing");
  value=value.replace("const DEPLOYED=false;","const DEPLOYED=true;");
 }
 return [path,value];
})));
localModelAssets["manifest.json"]=JSON.stringify({runtime:diskManifest.runtime,qwenMobileRuntime:diskManifest.qwenMobileRuntime,gguf:diskManifest.gguf,models:{...Object.fromEntries(localModels.map(key=>[key,diskManifest.models[key]])),mandarin:{files:mandarinAssets},ocr:ocrManifest}});
if(source.split("__LOCAL_MODEL_ASSETS__").length!==2)throw Error("Local model asset build marker missing");

const begin=values["client.js"].indexOf("const CURATED_FREE_TOOLS="),end=values["client.js"].indexOf("// Favorites are independent",begin);
if(begin<0||end<=begin)throw Error("Missing canonical free-tool catalog");
const extract=new Function(values["client.js"].slice(begin,end)+";return [...EXTERNAL_FREE_TOOLS.filter(t=>!['视频','动图','贴纸'].includes(t.category)||VERIFIED_CREATION_LINKS.has(t.url)).map(t=>({...t,...MAINSTREAM_TOOL_META[t.url]})),...NATIVE_FREE_TOOLS];");
if(source.split("__MANAGED_TOOLS_SEED__").length!==2)throw Error("Missing free-tool seed marker");
source=source.replace("__MANAGED_TOOLS_SEED__",()=>JSON.stringify(extract()));
const boot=values["index.html"].match(/<script>([\s\S]*?)<\/script>/);
if(!boot||source.split("__BOOT_HASH__").length!==2)throw new Error("Theme boot integrity marker missing");
source=source.replace("__BOOT_HASH__",createHash("sha256").update(boot[1]).digest("base64"));

// Share the main site's exact theme bootstrap and function icon paths.
const iconSource=values["client.js"].match(/const ICONS=(\{[\s\S]*?\n\});/)?.[1];
if(!iconSource)throw Error("Missing main site icons");
const icons=new Function("return "+iconSource)();
const localIcons=["arrow-left","scan","image","mic","refresh-cw","trash","copy","download"];
const symbols=localIcons.map(name=>{
 if(!icons[name])throw Error("Missing local-tool icon: "+name);
 return `<symbol id="tool-icon-${name}" viewBox="0 0 24 24">${icons[name]}</symbol>`;
}).join("");
localModelAssets["public.html"]=localModelAssets["public.html"]
 .replace("__LOCAL_THEME_BOOT__",()=>boot[1])
 .replace("__LOCAL_ICONS__",()=>symbols);
const localBootMarker="__LOCAL_TOOL_BOOT_HASH__";
if(source.split(localBootMarker).length!==2)throw Error("Missing local theme integrity marker");
source=source.replace(localBootMarker,createHash("sha256").update(boot[1]).digest("base64"));
source=source.replace("__LOCAL_MODEL_ASSETS__",()=>JSON.stringify(localModelAssets));
await mkdir(dirname(output),{recursive:true});
await writeFile(output,source,"utf8");
console.log(createHash("sha256").update(source).digest("hex")+"  "+output);
