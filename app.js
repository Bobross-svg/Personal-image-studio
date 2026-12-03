const $=s=>document.querySelector(s);
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab,.panel").forEach(x=>x.classList.remove("active"));b.classList.add("active");$("#"+b.dataset.tab).classList.add("active")}));
const KEY="pis-prompts-v1";
function history(){return JSON.parse(localStorage.getItem(KEY)||"[]")}
function addHistory(type,prompt){if(!prompt.trim())return;const items=[{type,prompt:prompt.trim(),date:new Date().toLocaleString()},...history()].slice(0,30);localStorage.setItem(KEY,JSON.stringify(items));renderHistory()}
function renderHistory(){const items=history();$("#history").innerHTML=items.length?items.map(x=>`<div class="history-item"><b>${escapeHtml(x.type)}</b> · ${escapeHtml(x.date)}<br>${escapeHtml(x.prompt)}</div>`).join(""):'<p class="empty">No saved prompts yet.</p>'}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
$("#generate").addEventListener("click",()=>{addHistory("Generate",$("#createPrompt").value);$("#generateNotice").textContent="Prompt saved on this device. The local generation model still needs to be installed and connected."});
$("#applyPrompt").addEventListener("click",()=>{addHistory("Edit",$("#editPrompt").value);$("#editNotice").textContent="Edit prompt saved on this device. The local image-editing model still needs to be installed and connected."});
$("#clearHistory").addEventListener("click",()=>{localStorage.removeItem(KEY);renderHistory()});
let sourceImage=null;
$("#photoInput").addEventListener("change",e=>{const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{sourceImage=new Image();sourceImage.onload=()=>{updatePreview();$("#savePhoto").disabled=false};sourceImage.src=reader.result};reader.readAsDataURL(file)});
function filterString(){return `brightness(${$("#brightness").value}%) contrast(${$("#contrast").value}%) saturate(${$("#saturation").value}%)`}
function updatePreview(){if(!sourceImage)return;const img=$("#preview");img.src=sourceImage.src;img.hidden=false;img.style.filter=filterString();$("#emptyPreview").hidden=true}
["brightness","contrast","saturation"].forEach(id=>$("#"+id).addEventListener("input",updatePreview));
$("#savePhoto").addEventListener("click",()=>{if(!sourceImage)return;const c=document.createElement("canvas");c.width=sourceImage.naturalWidth;c.height=sourceImage.naturalHeight;const ctx=c.getContext("2d");ctx.filter=filterString();ctx.drawImage(sourceImage,0,0);const a=document.createElement("a");a.download="image-studio-edit.png";a.href=c.toDataURL("image/png");a.click()});
renderHistory();
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))}
