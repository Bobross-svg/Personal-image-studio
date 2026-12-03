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

function setInference(id,state,label){const el=$("#"+id);if(!el)return;el.className="status "+state;el.textContent=label}
function cpuForward(m){const h=[];for(let j=0;j<4;j++){let v=m.hiddenBias[j];for(let i=0;i<4;i++)v+=m.input[i]*m.hiddenWeights[j*4+i];h.push(Math.max(0,v))}const y=[];for(let k=0;k<2;k++){let v=m.outputBias[k];for(let j=0;j<4;j++)v+=h[j]*m.outputWeights[k*4+j];y.push(v)}return y}
async function runLocalInference(){
 const btn=$("#runInference");btn.disabled=true;btn.textContent="Running…";$("#inferenceStatus").textContent="Loading the bundled local model and running a small GPU forward pass…";
 for(const id of ["modelLoad","modelGpu","modelCompare"])setInference(id,"pending","Testing…");
 let device,buffers=[];
 try{
  const response=await fetch("./tiny-model.json",{cache:"no-store"});if(!response.ok)throw new Error("Could not load local model file (HTTP "+response.status+")");
  const m=await response.json();
  if(!Array.isArray(m.input)||m.input.length!==4||!Array.isArray(m.hiddenWeights)||m.hiddenWeights.length!==16||!Array.isArray(m.hiddenBias)||m.hiddenBias.length!==4||!Array.isArray(m.outputWeights)||m.outputWeights.length!==8||!Array.isArray(m.outputBias)||m.outputBias.length!==2)throw new Error("Model file has an unexpected structure");
  setInference("modelLoad","pass",`${m.name} · loaded locally`);
  if(!navigator.gpu)throw new Error("WebGPU is not available in this Safari session");
  const adapter=await navigator.gpu.requestAdapter();if(!adapter)throw new Error("No GPU adapter returned");device=await adapter.requestDevice();
  const packed=new Float32Array([...m.input,...m.hiddenWeights,...m.hiddenBias,...m.outputWeights,...m.outputBias]);
  const weightBuffer=device.createBuffer({size:packed.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});buffers.push(weightBuffer);device.queue.writeBuffer(weightBuffer,0,packed);
  const outputBuffer=device.createBuffer({size:8,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC});buffers.push(outputBuffer);
  const readBuffer=device.createBuffer({size:8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});buffers.push(readBuffer);
  const shader=`struct Weights { data: array<f32> };
@group(0) @binding(0) var<storage, read> w: Weights;
@group(0) @binding(1) var<storage, read_write> out: array<f32>;
@compute @workgroup_size(2) fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
 let k=gid.x; if(k>=2u){return;}
 var result=w.data[32u+k];
 for(var j=0u;j<4u;j=j+1u){
  var hidden=w.data[20u+j];
  for(var i=0u;i<4u;i=i+1u){hidden=hidden+w.data[i]*w.data[4u+j*4u+i];}
  hidden=max(0.0,hidden);
  result=result+hidden*w.data[24u+k*4u+j];
 }
 out[k]=result;
}`;
  const module=device.createShaderModule({code:shader});const info=await module.getCompilationInfo();const errors=info.messages.filter(x=>x.type==="error");if(errors.length)throw new Error("GPU shader compilation failed");
  const pipeline=device.createComputePipeline({layout:"auto",compute:{module,entryPoint:"main"}});
  const bind=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:weightBuffer}},{binding:1,resource:{buffer:outputBuffer}}]});
  const start=performance.now();const encoder=device.createCommandEncoder();const pass=encoder.beginComputePass();pass.setPipeline(pipeline);pass.setBindGroup(0,bind);pass.dispatchWorkgroups(1);pass.end();encoder.copyBufferToBuffer(outputBuffer,0,readBuffer,0,8);device.queue.submit([encoder.finish()]);await readBuffer.mapAsync(GPUMapMode.READ);const gpu=Array.from(new Float32Array(readBuffer.getMappedRange().slice(0)));readBuffer.unmap();const elapsed=Math.round(performance.now()-start);
  setInference("modelGpu","pass",`Forward pass completed · ${elapsed} ms`);
  const cpu=cpuForward(m);const err=Math.max(Math.abs(cpu[0]-gpu[0]),Math.abs(cpu[1]-gpu[1]));const good=Number.isFinite(err)&&err<0.0001;
  setInference("modelCompare",good?"pass":"fail",good?`Outputs agree · max error ${err.toExponential(1)}`:`Mismatch · max error ${err.toExponential(1)}`);
  $("#inferenceStatus").textContent=good?`Success. Local model loaded and ran on the GPU. GPU outputs: ${gpu.map(x=>x.toFixed(5)).join(", ")}. This is a tiny test network, not image generation.`:"The GPU ran, but its outputs did not match the CPU reference closely enough.";
 }catch(e){if($("#modelLoad").classList.contains("pending"))setInference("modelLoad","fail",(e.message||"Load failed").slice(0,40));if($("#modelGpu").classList.contains("pending"))setInference("modelGpu","fail","Not completed");if($("#modelCompare").classList.contains("pending"))setInference("modelCompare","warn","Not reached");$("#inferenceStatus").textContent="Test could not complete: "+(e.message||"unknown error");
 }finally{for(const b of buffers){try{b.destroy()}catch{}}try{device?.destroy()}catch{}btn.disabled=false;btn.textContent="Run local inference test"}
}
$("#runInference").addEventListener("click",runLocalInference);


// Stage 4: local iterative denoising pipeline mechanics test (not a trained diffusion model).
function setDenoise(id,state,label){const el=$("#"+id);if(!el)return;el.className="status "+state;el.textContent=label}
async function runDenoisePipeline(){
 const btn=$("#runDenoise");btn.disabled=true;btn.textContent="Running…";$("#saveDenoise").disabled=true;$("#denoiseStatus").textContent="Creating a 64 × 64 noise field and running 24 GPU refinement passes…";
 for(const id of ["denoiseInit","denoisePasses","denoiseReadback"])setDenoise(id,"pending","Testing…");
 let device,buffers=[];
 try{
  if(!navigator.gpu)throw new Error("WebGPU is not available in this Safari session");
  const adapter=await navigator.gpu.requestAdapter();if(!adapter)throw new Error("No GPU adapter returned");device=await adapter.requestDevice();
  const w=64,h=64,count=w*h,bytes=count*4;
  const initCode=`@group(0) @binding(0) var<storage, read_write> field: array<f32>;
fn hash32(v0:u32)->u32{var v=v0;v=(v^(v>>16u))*0x7feb352du;v=(v^(v>>15u))*0x846ca68bu;return v^(v>>16u);}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3<u32>){if(id.x>=64u||id.y>=64u){return;}let i=id.y*64u+id.x;let n=hash32(i+913u);field[i]=(f32(n&65535u)/32767.5)-1.0;}`;
  const refineCode=`@group(0) @binding(0) var<storage, read> src: array<f32>;
@group(0) @binding(1) var<storage, read_write> dst: array<f32>;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3<u32>){if(id.x>=64u||id.y>=64u){return;}let x=id.x;let y=id.y;let i=y*64u+x;let xl=select(x-1u,0u,x==0u);let xr=min(x+1u,63u);let yu=select(y-1u,0u,y==0u);let yd=min(y+1u,63u);let avg=(src[y*64u+xl]+src[y*64u+xr]+src[yu*64u+x]+src[yd*64u+x])*0.25;dst[i]=src[i]*0.78+avg*0.22;}`;
  const initBuffer=device.createBuffer({size:bytes,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST});buffers.push(initBuffer);
  const a=device.createBuffer({size:bytes,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST});buffers.push(a);
  const b=device.createBuffer({size:bytes,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST});buffers.push(b);
  const initModule=device.createShaderModule({code:initCode});const initInfo=await initModule.getCompilationInfo();if(initInfo.messages.some(m=>m.type==="error"))throw new Error("Noise shader compilation failed");
  const initPipeline=device.createComputePipeline({layout:"auto",compute:{module:initModule,entryPoint:"main"}});
  const initBind=device.createBindGroup({layout:initPipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:initBuffer}}]});
  const encoder0=device.createCommandEncoder();const pass0=encoder0.beginComputePass();pass0.setPipeline(initPipeline);pass0.setBindGroup(0,initBind);pass0.dispatchWorkgroups(8,8);pass0.end();device.queue.submit([encoder0.finish()]);await device.queue.onSubmittedWorkDone();
  setDenoise("denoiseInit","pass","Noise field created · 64 × 64");
  const refineModule=device.createShaderModule({code:refineCode});const refineInfo=await refineModule.getCompilationInfo();if(refineInfo.messages.some(m=>m.type==="error"))throw new Error("Refinement shader compilation failed");
  const pipeline=device.createComputePipeline({layout:"auto",compute:{module:refineModule,entryPoint:"main"}});
  const start=performance.now();let src=initBuffer,dst=a;
  for(let step=0;step<24;step++){
   const bind=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:src}},{binding:1,resource:{buffer:dst}}]});
   const enc=device.createCommandEncoder();const pass=enc.beginComputePass();pass.setPipeline(pipeline);pass.setBindGroup(0,bind);pass.dispatchWorkgroups(8,8);pass.end();device.queue.submit([enc.finish()]);
   const old=src;src=dst;dst=(dst===a?b:a);
  }
  await device.queue.onSubmittedWorkDone();const elapsed=Math.round(performance.now()-start);setDenoise("denoisePasses","pass",`24 passes completed · ${elapsed} ms`);
  const read=device.createBuffer({size:bytes,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});buffers.push(read);const copy=device.createCommandEncoder();copy.copyBufferToBuffer(src,0,read,0,bytes);device.queue.submit([copy.finish()]);await read.mapAsync(GPUMapMode.READ);const values=new Float32Array(read.getMappedRange().slice(0));read.unmap();
  const canvas=$("#denoiseCanvas"),ctx=canvas.getContext("2d"),img=ctx.createImageData(w,h);let min=Infinity,max=-Infinity;
  for(let i=0;i<count;i++){const v=values[i];if(!Number.isFinite(v))throw new Error("Non-finite output found in GPU result");min=Math.min(min,v);max=Math.max(max,v);const t=Math.max(0,Math.min(255,Math.round((v+1)*127.5)));const k=i*4;img.data[k]=Math.round(t*0.72);img.data[k+1]=Math.round(t*0.86);img.data[k+2]=t;img.data[k+3]=255;}
  ctx.putImageData(img,0,0);canvas.hidden=false;$("#denoisePlaceholder").hidden=true;$("#saveDenoise").disabled=false;setDenoise("denoiseReadback","pass",`Readback verified · range ${min.toFixed(2)} to ${max.toFixed(2)}`);$("#denoiseStatus").textContent=`Success. The GPU created a noise field, completed 24 iterative refinement passes and returned a ${w} × ${h} preview in ${elapsed} ms. This is a pipeline test, not trained AI image generation.`;
 }catch(e){for(const id of ["denoiseInit","denoisePasses","denoiseReadback"])if($("#"+id).classList.contains("pending"))setDenoise(id,"fail","Not completed");$("#denoiseStatus").textContent="Test could not complete: "+(e.message||"unknown error");}
 finally{for(const b of buffers){try{b.destroy()}catch{}}try{device?.destroy()}catch{}btn.disabled=false;btn.textContent="Run denoising pipeline test"}
}
$("#runDenoise").addEventListener("click",runDenoisePipeline);
$("#saveDenoise").addEventListener("click",()=>{const c=$("#denoiseCanvas");if(c.hidden)return;const a=document.createElement("a");a.download="personal-image-studio-denoising-test.png";a.href=c.toDataURL("image/png");a.click()});


function setModelReady(id,state,label){const el=$("#"+id);if(!el)return;el.className="status "+state;el.textContent=label}
async function runModelReadiness(){
 const btn=$("#runModelReady");btn.disabled=true;btn.textContent="Checking…";$("#modelReadyStatus").textContent="Checking public model metadata, browser storage and GPU limits. No model weights are downloaded.";
 for(const id of ["repoAccess","modelStorage","modelGpuLimit"])setModelReady(id,"pending","Checking…");
 let ok=true;
 try{
  const response=await fetch("https://huggingface.co/api/models/cursedhelm/aderpy-deepdreamer-onnx",{method:"GET",headers:{"Accept":"application/json"},cache:"no-store"});
  if(!response.ok)throw new Error("Repository returned HTTP "+response.status);
  const info=await response.json();
  setModelReady("repoAccess","pass",info.id||"Repository reachable");
 }catch(e){ok=false;setModelReady("repoAccess","fail",(e.message||"Could not reach repository").slice(0,40));}
 try{
  const est=await navigator.storage?.estimate?.();
  if(!est||!Number.isFinite(est.quota)){setModelReady("modelStorage","warn","Quota unavailable");ok=false;}
  else{const free=Math.max(0,est.quota-(est.usage||0));const needed=1024*1024*1024;const enough=free>=needed;setModelReady("modelStorage",enough?"pass":"warn",`${formatBytes(free)} reported free`);if(!enough)ok=false;}
 }catch(e){setModelReady("modelStorage","warn","Could not estimate quota");ok=false;}
 try{
  if(!navigator.gpu)throw new Error("WebGPU unavailable");
  const adapter=await navigator.gpu.requestAdapter();if(!adapter)throw new Error("No GPU adapter");
  const device=await adapter.requestDevice();const lim=device.limits.maxStorageBufferBindingSize||0;device.destroy();
  const good=lim>=64*1024*1024;setModelReady("modelGpuLimit",good?"pass":"warn",`${formatBytes(lim)} max storage binding`);if(!good)ok=false;
 }catch(e){setModelReady("modelGpuLimit","fail",(e.message||"GPU check failed").slice(0,40));ok=false;}
 $("#modelReadyStatus").textContent=ok?"Readiness checks passed. This is permission to attempt a carefully staged model download next, not proof that the diffusion model will run.":"One or more checks need attention. Do not download model weights yet; send the results so we can adjust the plan.";
 btn.disabled=false;btn.textContent="Run model readiness check";
}
$("#runModelReady").addEventListener("click",runModelReadiness);


function setOnnx(id,state,label){const el=document.getElementById(id);if(el){el.className="status "+state;el.textContent=label}}
function loadScript(src){return new Promise((resolve,reject)=>{const old=document.querySelector('script[data-ort="'+src+'"]');if(old){if(window.ort)return resolve();old.remove()}const script=document.createElement('script');script.src=src;script.async=true;script.dataset.ort=src;script.onload=()=>resolve();script.onerror=()=>reject(new Error('Could not load ONNX Runtime library'));document.head.appendChild(script)})}
async function runOrtBackend(ort,provider){
 const resp=await fetch('./tiny-add.onnx',{cache:'no-store'});if(!resp.ok)throw new Error('Local ONNX model could not be loaded');const model=await resp.arrayBuffer();
 const session=await ort.InferenceSession.create(model,{executionProviders:[provider],graphOptimizationLevel:'disabled'});
 try{const input=new ort.Tensor('float32',new Float32Array([2]),[1]);const results=await session.run({x:input});const output=results.y?.data?.[0];return Number(output)}finally{try{await session.release()}catch{}}
}
async function runOnnxCompatibility(){
 const btn=document.getElementById('runOnnx');btn.disabled=true;btn.textContent='Testing…';document.getElementById('onnxStatus').textContent='Loading ONNX Runtime from jsDelivr and testing available execution providers.';
 for(const id of ['ortLibrary','ortGpu','ortGl','ortCpu','ortVerify'])setOnnx(id,'pending','Testing…');
 let ort=null, outputs=[];
 try{
  await loadScript('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.all.min.js');
  ort=window.ort;if(!ort?.InferenceSession||!ort?.Tensor)throw new Error('Runtime loaded but API was not found');
  ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
  setOnnx('ortLibrary','pass','ONNX Runtime loaded · '+(ort.version||'version available'));
 }catch(e){setOnnx('ortLibrary','fail',(e.message||'Runtime load failed').slice(0,45));document.getElementById('onnxStatus').textContent='Could not load ONNX Runtime. Check the internet connection and try again.';btn.disabled=false;btn.textContent='Run ONNX Runtime test';return}
 for(const [provider,id,label] of [['webgpu','ortGpu','WebGPU'],['webgl','ortGl','WebGL'],['wasm','ortCpu','WebAssembly CPU']]){
  try{const value=await runOrtBackend(ort,provider);outputs.push({provider,value});setOnnx(id,'pass',`${label} ran · output ${Number(value).toFixed(3)}`)}
  catch(e){setOnnx(id,'warn',(e.message||`${label} unavailable`).slice(0,48))}
 }
 const good=outputs.some(x=>Math.abs(x.value-4)<1e-5);
 setOnnx('ortVerify',good?'pass':'fail',good?'Expected output 4.000 verified':'No backend produced the expected result');
 const gpu=outputs.find(x=>x.provider==='webgpu'),gl=outputs.find(x=>x.provider==='webgl'),cpu=outputs.find(x=>x.provider==='wasm');
 document.getElementById('onnxStatus').textContent=good?`ONNX inference verified. ${gpu?'WebGPU works. ':''}${gl?'WebGL works. ':''}${cpu?'CPU fallback works. ':''}This is a tiny operator test, not a diffusion model.`:'ONNX Runtime loaded, but no provider completed the numerical test. Send the provider results.';
 btn.disabled=false;btn.textContent='Run ONNX Runtime test';
}
const ortButton=document.getElementById('runOnnx');if(ortButton)ortButton.addEventListener('click',runOnnxCompatibility);


// Stage 7: download and load one genuine trained Tiny SD component.
const S7_URL='https://huggingface.co/cursedhelm/aderpy-deepdreamer-onnx/resolve/main/tiny-sd-web-q4f16/text_encoder/model.onnx';
const S7_DB='pis-model-cache-v1', S7_KEY='tiny-sd-q4f16-text-encoder';
function s7set(id,state,label){const el=document.getElementById(id);if(el){el.className='status '+state;el.textContent=label}}
function s7db(){return new Promise((resolve,reject)=>{const req=indexedDB.open(S7_DB,1);req.onupgradeneeded=()=>req.result.createObjectStore('models');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function s7get(){const db=await s7db();return new Promise((resolve,reject)=>{const tx=db.transaction('models','readonly');const req=tx.objectStore('models').get(S7_KEY);req.onsuccess=()=>{db.close();resolve(req.result||null)};req.onerror=()=>{db.close();reject(req.error)}})}
async function s7put(buf){const db=await s7db();return new Promise((resolve,reject)=>{const tx=db.transaction('models','readwrite');tx.objectStore('models').put(buf,S7_KEY);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}})}
async function s7download(){
 let cached=await s7get();if(cached instanceof ArrayBuffer && cached.byteLength>1000000){s7set('s7Download','pass','Already stored · '+(cached.byteLength/1048576).toFixed(1)+' MB');return cached}
 s7set('s7Download','pending','Connecting to Hugging Face…');
 const response=await fetch(S7_URL,{mode:'cors',cache:'no-store'});if(!response.ok)throw new Error('Model download returned HTTP '+response.status);
 const total=Number(response.headers.get('content-length'))||0; if(total>100*1024*1024)throw new Error('Unexpected file size above 100 MB; download stopped');
 let chunks=[],loaded=0; if(response.body&&response.body.getReader){const reader=response.body.getReader();while(true){const part=await reader.read();if(part.done)break;chunks.push(part.value);loaded+=part.value.byteLength;s7set('s7Download','pending',`${(loaded/1048576).toFixed(1)} MB downloaded${total?' / '+(total/1048576).toFixed(1)+' MB':''}`);if(loaded>100*1024*1024){try{await reader.cancel()}catch{}throw new Error('Download exceeded 100 MB safety limit')}}}else{const b=await response.arrayBuffer();loaded=b.byteLength;if(loaded>100*1024*1024)throw new Error('Download exceeded 100 MB safety limit');chunks=[new Uint8Array(b)]}
 const all=new Uint8Array(loaded);let offset=0;for(const c of chunks){all.set(c,offset);offset+=c.byteLength}if(loaded<1000000)throw new Error('Downloaded file is unexpectedly small');const buffer=all.buffer;await s7put(buffer);return buffer;
}
async function runStage7(){
 const btn=document.getElementById('runStage7');btn.disabled=true;btn.textContent='Working…';const status=document.getElementById('stage7Status');
 for(const id of ['s7Download','s7Storage','s7Graph','s7Gpu','s7Inputs'])s7set(id,'pending','Working…');
 let session=null;
 try{
  const buffer=await s7download();s7set('s7Download','pass',(buffer.byteLength/1048576).toFixed(1)+' MB downloaded / cached');
  const verify=await s7get();if(!(verify instanceof ArrayBuffer)||verify.byteLength!==buffer.byteLength)throw new Error('IndexedDB verification failed');s7set('s7Storage','pass','Stored locally · '+(verify.byteLength/1048576).toFixed(1)+' MB');
  if(!window.ort){await loadScript('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.all.min.js');window.ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/'}
  const ort=window.ort;if(!ort?.InferenceSession)throw new Error('ONNX Runtime API unavailable');
  const options={executionProviders:['webgpu'],graphOptimizationLevel:'basic'};
  session=await ort.InferenceSession.create(new Uint8Array(verify),options);
  s7set('s7Graph','pass','Actual text-encoder ONNX graph loaded');
  s7set('s7Gpu','pass','WebGPU session initialised');
  const details=(session.inputNames||[]).map(n=>{const m=session.inputMetadata?.[n];return n+(m?.dimensions?' ['+m.dimensions.join('×')+']':'')}).join('; ');
  s7set('s7Inputs','pass',details?details.slice(0,110):'Inputs detected · metadata unavailable');
  status.textContent='Success: the trained Tiny SD text-encoder graph was downloaded, stored locally and opened in an ONNX Runtime WebGPU session. No image inference has been run yet.';
 }catch(e){const msg=(e?.message||String(e)).slice(0,150);if(document.getElementById('s7Download').textContent.includes('MB downloaded')||document.getElementById('s7Download').textContent.includes('Already stored')){if(document.getElementById('s7Storage').textContent==='Working…')s7set('s7Storage','warn','Storage or verification incomplete')}if(document.getElementById('s7Graph').textContent==='Working…')s7set('s7Graph','fail',msg.slice(0,70));if(document.getElementById('s7Gpu').textContent==='Working…')s7set('s7Gpu','warn','Could not confirm GPU session');if(document.getElementById('s7Inputs').textContent==='Working…')s7set('s7Inputs','warn','Not reached');status.textContent='Stage 7 could not complete: '+msg+'. Send the results; do not repeatedly download if the graph load failed.';
 }finally{if(session){try{await session.release()}catch{}}btn.disabled=false;btn.textContent='Run text-encoder test again'}
}
const s7btn=document.getElementById('runStage7');if(s7btn)s7btn.addEventListener('click',runStage7);
