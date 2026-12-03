const $=s=>document.querySelector(s);
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab,.panel").forEach(x=>x.classList.remove("active"));b.classList.add("active");$("#"+b.dataset.tab).classList.add("active")}));
const KEY="pis-prompts-v1";
function history(){try{return JSON.parse(localStorage.getItem(KEY)||"[]")}catch{return []}}
function addHistory(type,prompt){if(!prompt.trim())return;const items=[{type,prompt:prompt.trim(),date:new Date().toLocaleString()},...history()].slice(0,30);localStorage.setItem(KEY,JSON.stringify(items));renderHistory()}
function renderHistory(){const items=history();$("#history").innerHTML=items.length?items.map(x=>`<div class="history-item"><b>${escapeHtml(x.type)}</b> · ${escapeHtml(x.date)}<br>${escapeHtml(x.prompt)}</div>`).join(""):'<p class="empty">No saved prompts yet.</p>'}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
$("#generate").addEventListener("click",()=>{if(!$("#createPrompt").value.trim())return;addHistory("Generate",$("#createPrompt").value);$("#generateNotice").textContent="Prompt saved on this device. The local generation model is not installed in this build."});
$("#applyPrompt").addEventListener("click",()=>{if(!$("#editPrompt").value.trim())return;addHistory("Edit",$("#editPrompt").value);$("#editNotice").textContent="Edit prompt saved on this device. The local editing model is not installed in this build."});
$("#clearHistory").addEventListener("click",()=>{localStorage.removeItem(KEY);renderHistory()});
let sourceImage=null;
$("#photoInput").addEventListener("change",e=>{const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{sourceImage=new Image();sourceImage.onload=()=>{updatePreview();$("#savePhoto").disabled=false};sourceImage.src=reader.result};reader.readAsDataURL(file)});
function filterString(){return `brightness(${$("#brightness").value}%) contrast(${$("#contrast").value}%) saturate(${$("#saturation").value}%)`}
function updatePreview(){if(!sourceImage)return;const img=$("#preview");img.src=sourceImage.src;img.hidden=false;img.style.filter=filterString();$("#emptyPreview").hidden=true}
["brightness","contrast","saturation"].forEach(id=>$("#"+id).addEventListener("input",updatePreview));
$("#savePhoto").addEventListener("click",()=>{if(!sourceImage)return;const c=document.createElement("canvas");c.width=sourceImage.naturalWidth;c.height=sourceImage.naturalHeight;const ctx=c.getContext("2d");ctx.filter=filterString();ctx.drawImage(sourceImage,0,0);const a=document.createElement("a");a.download="image-studio-edit.png";a.href=c.toDataURL("image/png");a.click()});
renderHistory();

function setResult(name,state,detail){const row=[...document.querySelectorAll(".diag-row")].find(x=>x.querySelector("b")?.textContent===name);if(!row)return;const s=row.querySelector(".status");s.className="status "+state;s.textContent=detail}
function formatBytes(n){if(!Number.isFinite(n))return "Unavailable";const units=["B","KB","MB","GB"];let i=0;while(n>=1024&&i<units.length-1){n/=1024;i++}return `${n.toFixed(i?1:0)} ${units[i]}`}
async function checkStorage(){
 try{
  const est=await navigator.storage?.estimate?.();
  if(est&&Number.isFinite(est.quota)){const used=formatBytes(est.usage||0),quota=formatBytes(est.quota);setResult("Storage estimate","pass",`${used} used / ${quota} quota`)}
  else setResult("Storage estimate","warn","API unavailable");
 }catch(e){setResult("Storage estimate","fail","Check failed")}
 try{
  const persisted=await navigator.storage?.persist?.();
  setResult("Persistent storage",persisted?"pass":"warn",persisted?"Granted":"Not granted / unavailable");
 }catch(e){setResult("Persistent storage","warn","Not available")}
}
async function gpuTest(){
 if(!("gpu" in navigator)){setResult("WebGPU API","fail","Not available");setResult("GPU adapter","fail","Cannot request");setResult("GPU compute test","fail","Cannot run");return false}
 setResult("WebGPU API","pass","Available");
 let adapter;
 try{adapter=await navigator.gpu.requestAdapter();if(!adapter){setResult("GPU adapter","fail","No adapter returned");setResult("GPU compute test","fail","No GPU adapter");return false}setResult("GPU adapter","pass","Adapter available")}
 catch(e){setResult("GPU adapter","fail",e.message||"Request failed");setResult("GPU compute test","fail","Skipped");return false}
 let device;
 try{device=await adapter.requestDevice()}catch(e){setResult("GPU compute test","fail","Device request failed");return false}
 try{
  const shader=`@group(0) @binding(0) var<storage, read_write> data: array<u32>;
  @compute @workgroup_size(1) fn main(@builtin(global_invocation_id) id: vec3<u32>) {
    let i = id.x;
    data[i] = i * 2u;
  }`;
  const module=device.createShaderModule({code:shader});
  const pipeline=device.createComputePipeline({layout:"auto",compute:{module,entryPoint:"main"}});
  const count=64, bytes=count*4;
  const storage=device.createBuffer({size:bytes,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC});
  const read=device.createBuffer({size:bytes,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
  const bind=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:storage}}]});
  const encoder=device.createCommandEncoder();const pass=encoder.beginComputePass();pass.setPipeline(pipeline);pass.setBindGroup(0,bind);pass.dispatchWorkgroups(count);pass.end();encoder.copyBufferToBuffer(storage,0,read,0,bytes);device.queue.submit([encoder.finish()]);
  await read.mapAsync(GPUMapMode.READ);const result=new Uint32Array(read.getMappedRange().slice(0));read.unmap();
  const good=result[0]===0&&result[1]===2&&result[63]===126;
  setResult("GPU compute test",good?"pass":"fail",good?"Compute + readback passed":"Unexpected output");
  storage.destroy();read.destroy();device.destroy();return good;
 }catch(e){setResult("GPU compute test","fail",(e.message||"Compute failed").slice(0,38));try{device.destroy()}catch{}return false}
}
async function runDiagnostics(){
 const button=$("#runDiagnostics");button.disabled=true;button.textContent="Testing…";$("#diagStatus").textContent="Running browser, GPU and storage checks…";
 for(const n of ["WebGPU API","GPU adapter","GPU compute test","IndexedDB","Persistent storage","Storage estimate"])setResult(n,"pending","Testing…");
 try{
  if(window.indexedDB){await new Promise((resolve,reject)=>{const req=indexedDB.open("pis-diagnostic",1);req.onupgradeneeded=()=>req.result.createObjectStore("test");req.onsuccess=()=>{req.result.close();resolve()};req.onerror=()=>reject(req.error)});setResult("IndexedDB","pass","Available")}else setResult("IndexedDB","fail","Unavailable");
 }catch(e){setResult("IndexedDB","fail","Could not open database")}
 const gpuOK=await gpuTest();await checkStorage();
 $("#diagStatus").textContent=gpuOK?"GPU compute passed. This confirms basic GPU access, not full diffusion-model compatibility.":"Checks completed. Review the results above; a failed GPU test may be caused by browser, OS or device restrictions.";
 button.disabled=false;button.textContent="Run checks again";
}
$("#runDiagnostics").addEventListener("click",runDiagnostics);
$("#storageRefresh").addEventListener("click",checkStorage);

function setCapacity(id,state,label){const el=$("#"+id);if(!el)return;el.className="status "+state;el.textContent=label}
async function runCapacityTest(){
 const btn=$("#runCapacity");btn.disabled=true;btn.textContent="Testing…";$("#capacityStatus").textContent="Requesting the GPU and testing buffer sizes. Keep Safari open.";
 for(const id of ["gpuLimits","cap8","cap16","cap32","cap64"])setCapacity(id,"pending","Testing…");
 let device;
 try{
  if(!navigator.gpu)throw new Error("WebGPU is not available in this browser session");
  const adapter=await navigator.gpu.requestAdapter();if(!adapter)throw new Error("No GPU adapter returned");
  device=await adapter.requestDevice();
  const max=formatBytes(device.limits.maxBufferSize||0);const storage=formatBytes(device.limits.maxStorageBufferBindingSize||0);
  setCapacity("gpuLimits","pass",`Buffer ${max} · storage ${storage}`);
  const stages=[8,16,32,64];let passed=[];
  for(const mb of stages){
   const id="cap"+mb;
   try{
    const size=mb*1024*1024;
    if(size>device.limits.maxBufferSize)throw new Error("Above reported GPU buffer limit");
    const start=performance.now();
    const buffer=device.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST});
    const read=device.createBuffer({size:4096,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
    const encoder=device.createCommandEncoder();encoder.clearBuffer(buffer);encoder.copyBufferToBuffer(buffer,0,read,0,4096);device.queue.submit([encoder.finish()]);
    await read.mapAsync(GPUMapMode.READ);const bytes=new Uint8Array(read.getMappedRange());const good=bytes.slice(0,64).every(v=>v===0);read.unmap();
    const elapsed=Math.round(performance.now()-start);buffer.destroy();read.destroy();
    if(!good)throw new Error("Readback verification failed");
    passed.push(mb);setCapacity(id,"pass",`Passed · ${elapsed} ms`);
   }catch(e){setCapacity(id,"fail",(e.message||"Failed").slice(0,34));for(const later of stages.filter(x=>x>mb))setCapacity("cap"+later,"warn","Skipped");break}
  }
  $("#capacityStatus").textContent=passed.length===4?"All four buffer stages passed. This is encouraging, but it is not a model compatibility result.":`${passed.length} of 4 buffer stages passed. This is useful diagnostic information; do not download a large model yet.`;
 }catch(e){setCapacity("gpuLimits","fail",(e.message||"GPU unavailable").slice(0,34));$("#capacityStatus").textContent="The capacity test could not complete: "+(e.message||"unknown error")}
 finally{try{device?.destroy()}catch{}btn.disabled=false;btn.textContent="Run GPU capacity test"}
}
$("#runCapacity").addEventListener("click",runCapacityTest);

if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))}
