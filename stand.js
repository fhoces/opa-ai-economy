let LISTPAGE=0, LISTKEY="";
function PROW(P,n,K){const s=new Set([0,n-1]);for(let i=P-K;i<=P+K;i++)if(i>=0&&i<n)s.add(i);if(n<=2*K+5)for(let i=0;i<n;i++)s.add(i);const a=[...s].sort((x,y)=>x-y),o=[];a.forEach((i,j)=>{if(j&&i-a[j-1]===2)o.push(i-1);else if(j&&i-a[j-1]>2)o.push(-1);o.push(i);});return o;}

(function(){
const P = window.STAND_DATA;
const ALL=P.rows, VARS=P.vars, PAIRS=P.pairs, V={};
let DATA=ALL, scope="all";
VARS.forEach(v=>V[v.key]=v);
// his word, 1 December 2026: the four variables of the old first scoring prompt (the intake) leave the tables; the
// scoring stage will bring that information back. They stay in the data: the list of studies still reads V.stage.
const OFF=new Set(["trouble","stage","paper","mat","read"]);  // "read" too, his word of 1 December 2026, night
if(V.trouble)V.trouble.note="Whether something went wrong getting or reading the paper: a site refused it, the saved copy was a different document, the paper was never obtained, or it was not read in full. A paper read in full counts as no trouble.";
let rowK="topic", colK="cited", pct=false, cell=null, sortK="n", dir=-1, q="";
let conds=[], mode="and", VIEW=DATA;   /* filters on other variables: each {k, vals}; VIEW is DATA kept by all (AND) or any (OR) */
const $=s=>document.querySelector(s);
const NUM=n=>n.toLocaleString("en-US");
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const safe=u=>/^https?:\/\//i.test(u)?u:"#";
const levelOf=r=>r.final>=6?-1:r.final+1;   /* final: k-1 for level k (levels 1 to 6 since 29 December 2026), 6 not scored yet, 7 essay (no score) */
function counts(){
 const R=V[rowK].values.length, C=V[colK].values.length, m=[];
 for(let i=0;i<R;i++)m.push(new Array(C).fill(0));
 VIEW.forEach(r=>m[r[rowK]][r[colK]]++);
 return m;
}
function drawTable(){
 const m=counts(), A=V[rowK], B=V[colK];
 const rt=m.map(r=>r.reduce((a,b)=>a+b,0)), ct=B.values.map((_,j)=>m.reduce((a,r)=>a+r[j],0));
 const rows=A.values.map((_,i)=>i).filter(i=>rt[i]>0), cols=B.values.map((_,j)=>j).filter(j=>ct[j]>0);
 const top=Math.max(1,...rows.flatMap(i=>cols.map(j=>pct?m[i][j]/rt[i]:m[i][j])));
 const show=(k,t)=>pct?(t?Math.round(100*k/t)+"%":""):NUM(k);
 let h="<thead><tr><th scope=\"col\">"+esc(A.name)+"</th>"+cols.map(j=>"<th scope=\"col\">"+esc(B.values[j])+"</th>").join("")+"<th scope=\"col\">All</th></tr></thead><tbody>";
 rows.forEach(i=>{
  h+="<tr><th scope=\"row\">"+esc(A.values[i])+"</th>"+cols.map(j=>{
   const k=m[i][j], on=cell&&cell[0]===i&&cell[1]===j, a=(pct?k/rt[i]:k)/top;
   return "<td class=\""+(k?"":"zero")+(on?" on":"")+"\"><span class=\"shade\" style=\"opacity:"+(0.38*a).toFixed(3)+"\"></span><button type=\"button\" data-i=\""+i+"\" data-j=\""+j+"\""+(k?"":" disabled")+" aria-label=\""+esc(A.values[i]+", "+B.values[j]+": "+NUM(k)+" studies")+"\">"+show(k,rt[i])+"</button></td>";
  }).join("")+"<td class=\"tot"+(cell&&cell[0]===i&&cell[1]===-1?" on":"")+"\"><button type=\"button\" data-i=\""+i+"\" data-j=\"-1\">"+NUM(rt[i])+"</button></td></tr>";
 });
 h+="</tbody><tfoot><tr><th scope=\"row\">All</th>"+cols.map(j=>"<td class=\""+(cell&&cell[0]===-1&&cell[1]===j?"on":"")+"\"><button type=\"button\" data-i=\"-1\" data-j=\""+j+"\">"+(pct?Math.round(100*ct[j]/VIEW.length)+"%":NUM(ct[j]))+"</button></td>").join("")+"<td><button type=\"button\" data-i=\"-1\" data-j=\"-1\">"+NUM(VIEW.length)+"</button></td></tr></tfoot>";
 $("#xt").innerHTML=h;
 $("#xt-note").textContent=(active().length?"Filtered by "+active().map(c=>V[c.k].name.charAt(0).toLowerCase()+V[c.k].name.slice(1)+" ("+c.vals.size+" values)").join(mode==="and"?" and ":" or ")+". ":"")+"Rows: "+A.note+" Columns: "+B.note+(pct?" Each row adds to 100%. The last column is the number of studies in the row.":"");
 document.querySelectorAll("#xt-presets button[data-a]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.a===rowK&&b.dataset.b===colK&&!active().length));
 $("#xt-row").value=rowK; $("#xt-col").value=colK;
}
const EXTRA=[["yr","Year"],["topic","Main topic"],["mo","Main result of the study"],["t2","Second topic"],["usd","Cost of the assessment (USD)"],["mdl","AI model used for the assessment"],["eff","Effort setting of the AI model"],["pl","Improvement plan"],["plc","Plan cost (USD)"],["ple","Est. cost to carry out (USD)"],["pla","Actual cost to carry out (USD)"]];
const SHOW=new Set();
function xval(r,k){if(k==="topic")return r.topic<V.topic.values.length-1?V.topic.values[r.topic]:"";if(k==="usd")return r.usd==null?"":"$"+r.usd.toFixed(2);if(k==="plc")return r.plc==null?"":"$"+r.plc.toFixed(2);if(k==="ple")return r.pler||"";if(k==="pla")return r.pla==null?"":"$"+r.pla.toFixed(2);return r[k]||"";}
function drawHead(){const tr=document.querySelector("table.sar thead tr");tr.querySelectorAll("th.sar-xh").forEach(t=>t.remove());
 EXTRA.filter(e=>SHOW.has(e[0])).forEach(e=>{const th=document.createElement("th");th.className="sar-xh";th.innerHTML="<button data-k=\""+e[0]+"\">"+esc(e[1])+" <span></span></button>";
  th.querySelector("button").addEventListener("click",()=>{if(sortK===e[0])dir=-dir;else{sortK=e[0];dir=(e[0]==="usd"||e[0]==="pla")?-1:1;}drawList();});tr.appendChild(th);});}
const CHK={D:"assessed once with an AI agent, no second check yet",C:"assessed again separately with another AI agent, and the two agreed",B:"other numbers re-run too",A:"confirmed by the authors or a person"};
const RANK={"":0,D:1,C:2,B:3,A:4};   /* checks D to A, A the best: letters do not sort in the right order */
function cmp(a,b){const x=sortK==="chk"?RANK[a.chk]:a[sortK],y=sortK==="chk"?RANK[b.chk]:b[sortK];
 if((x==null||x==="")!==(y==null||y===""))return (x==null||x==="")?1:-1;  /* empty values stay at the bottom */
 if(sortK==="chk"&&(!x)!==(!y))return x?-1:1;  /* no check stays at the bottom */
 if(sortK==="final"){const NS=6;if((x>=NS)!==(y>=NS))return x>=NS?1:-1;}  /* not scored and essays stay at the bottom in both directions */
 if(typeof x==="string")return x.localeCompare(y,undefined,{sensitivity:"base"})*dir||(a.id-b.id);return (x-y)*dir||(a.id-b.id);}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("#sar-body .sar-plmore");if(!b)return;const td=b.parentNode,o=td.classList.toggle("open");b.textContent=o?"less":"more";});
function drawList(){
 const t=q.trim().toLowerCase();
 const rows=VIEW.filter(r=>(!cell||((cell[0]<0||r[rowK]===cell[0])&&(cell[1]<0||r[colK]===cell[1])))&&(!t||(r.title+" "+r.who+" "+V.stage.values[r.stage]+" "+V.topic.values[r.topic]+" "+V.final.values[r.final]+" "+r.fnote+" "+r.tags.join(" ")+" "+r.id).toLowerCase().includes(t))).sort(cmp);
 const PER=100, lkey=t+"|"+JSON.stringify(cell)+"|"+sortK+"|"+dir+"|"+VIEW.length; if(lkey!==LISTKEY){LISTKEY=lkey;LISTPAGE=0;}
 const pages=Math.max(1,Math.ceil(rows.length/PER)); if(LISTPAGE>=pages)LISTPAGE=pages-1;
 const shown=rows.slice(LISTPAGE*PER,LISTPAGE*PER+PER);
 $("#sar-body").innerHTML=shown.map(r=>"<tr><td class=\"sar-t\"><a class=\"sar-ttl\" href=\""+esc(safe(r.link))+"\" target=\"_blank\" rel=\"noopener noreferrer\" title=\""+esc(r.title)+"\">"+esc(r.title)+"</a>"+(r.topic<V.topic.values.length-1?"<br><span class=\"sar-tag\">"+esc(V.topic.values[r.topic])+"</span>":"")+"</td><td class=\"sar-who sar-hide\">"+esc(r.who)+"</td><td class=\"sar-n\">"+r.n+"</td><td class=\"sar-st\">"+(r.stage===V.stage.values.length-1&&r.final<6?"":esc(V.stage.values[r.stage]))+"<br>"+r.tags.map(x=>"<span class=\"sar-tag\">"+esc(x)+"</span>").join("")+"</td><td class=\"sar-sc"+(r.final===6?" sar-none":"")+"\">"+(r.final===6?"":"<i class=\"sar-stp l"+levelOf(r)+"\"></i>")+esc(V.final.values[r.final].replace(/^Level (.+) of 6$/,"$1"))+(r.fnote?" <button type=\"button\" class=\"sar-more\" aria-expanded=\"false\">more</button><br><span class=\"sar-why\" hidden>"+esc(r.fnote)+"</span>":"")+"</td><td class=\"sar-up"+(r.up?"":" sar-none")+"\">"+(r.up?"<i class=\"sar-stp l"+r.up+"\"></i>"+(r.upr?"<a href=\""+esc(safe(r.upr))+"\" target=\"_blank\" rel=\"noopener noreferrer\" title=\"The repository of the improvement, on GitHub\">"+r.up+"</a>":r.up)+(r.upr?"<br><a class=\"sar-uprep\" href=\""+esc(safe(r.upr)+"/blob/main/IMPROVEMENT-REPORT.md")+"\" target=\"_blank\" rel=\"noopener noreferrer\">improvement report</a>":"")+(r.upm?" <button type=\"button\" class=\"sar-more\" aria-expanded=\"false\">more</button><br><span class=\"sar-why\" hidden>"+esc(r.upm)+"</span>":""):"")+"</td><td class=\"sar-ver"+(r.chk?"":" sar-none")+"\">"+(r.chk?"<b>"+r.chk+"</b> <span class=\"ver-w\">"+esc(CHK[r.chk])+"</span>":"")+"</td>"+EXTRA.filter(e=>SHOW.has(e[0])).map(e=>"<td class=\"sar-x sar-"+e[0]+"\">"+(e[0]==="pl"?"<div class=\"sar-clamp\">"+esc(xval(r,e[0]))+"</div><button type=\"button\" class=\"sar-plmore\" hidden>more</button>":esc(xval(r,e[0])))+"</td>").join("")+"</tr>").join("");
 /* the improvement plan column: two lines, a "more" button when the text is longer (his ask, 11 December 2026) */
 document.querySelectorAll("#sar-body .sar-clamp").forEach(c=>{if(c.textContent.trim()&&c.scrollHeight>c.clientHeight+1)c.nextElementSibling.hidden=false;});
 $("#sar-empty").hidden=rows.length>0;
 let what="";
 if(cell&&(cell[0]>=0||cell[1]>=0))what=" · "+[cell[0]>=0?V[rowK].values[cell[0]]:null,cell[1]>=0?V[colK].values[cell[1]]:null].filter(Boolean).join(" · ");
 $("#sar-count").textContent=NUM(rows.length)+" of "+NUM(VIEW.length)+" studies"+what+(pages>1?" · showing "+NUM(LISTPAGE*PER+1)+" to "+NUM(LISTPAGE*PER+shown.length):"");
 let lp="";if(pages>1){lp+="<button type=\"button\" data-p=\""+(LISTPAGE-1)+"\""+(LISTPAGE===0?" disabled":"")+">Previous</button>";PROW(LISTPAGE,pages,matchMedia("(max-width:600px)").matches?0:2).forEach(i=>{lp+=i<0?"<span class=\"sar-gap\" aria-hidden=\"true\">…</span>":"<button type=\"button\" data-p=\""+i+"\""+(i===LISTPAGE?" aria-current=\"page\"":"")+">"+(i+1)+"</button>";});lp+="<button type=\"button\" data-p=\""+(LISTPAGE+1)+"\""+(LISTPAGE===pages-1?" disabled":"")+">Next</button>";}$("#sar-pages").innerHTML=lp;$("#sar-pages-top").innerHTML=lp;
 $("#sar-clear").hidden=!(what||t);
 document.querySelectorAll("table.sar th button").forEach(b=>{const on=b.dataset.k===sortK;b.querySelector("span").textContent=on?(dir>0?"▲":"▼"):"";b.closest("th").setAttribute("aria-sort",on?(dir>0?"ascending":"descending"):"none");});
}
function active(){return conds.filter(c=>c.k);}
function keep(r){const A=active();if(!A.length)return true;return mode==="and"?A.every(c=>c.vals.has(r[c.k])):A.some(c=>c.vals.has(r[c.k]));}
function drawFilter(){
 const opts2="<option value=\"\">(choose a variable)</option>"+VARS.filter(v=>!OFF.has(v.key)).map(v=>"<option value=\""+v.key+"\">"+esc(v.name)+"</option>").join("");
 const FH=conds.map((c,ci)=>{
  let h="<div class=\"xt-cond\" data-c=\""+ci+"\"><div class=\"xt-head\">"+(ci?(mode==="and"?"and":"or")+" ":"Only studies where ")+"<select aria-label=\"Variable of condition "+(ci+1)+"\">"+opts2+"</select> is one of the ticked values <button type=\"button\" data-rm=\"1\">remove</button></div>";
  if(c.k){const n=V[c.k].values.map(()=>0);DATA.forEach(r=>n[r[c.k]]++);
   h+="<div class=\"xt-filter\">"+V[c.k].values.map((v,i)=>n[i]?"<label class=\""+(c.vals.has(i)?"":"off")+"\"><input type=\"checkbox\" data-v=\""+i+"\""+(c.vals.has(i)?" checked":"")+"> "+esc(v)+" <span class=\"n\">"+NUM(n[i])+"</span></label>":"").join("")+"<button type=\"button\" data-all=\"1\">all</button><button type=\"button\" data-all=\"0\">none</button></div>";}
  return h+"</div>";}).join("");
 ["#xt","#sar"].forEach(p=>{const box=$(p+"-conds");if(!box)return;box.innerHTML=FH;   /* one state, drawn above the tables and above the list */
  conds.forEach((c,ci)=>{box.querySelector("[data-c=\""+ci+"\"] select").value=c.k;});
  $(p+"-mode").hidden=active().length<2;
  document.querySelectorAll(p+"-mode button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===mode));
  $(p+"-addc").textContent=conds.length?"+ add another condition":"+ filter by another variable";});
}
let WIN=null, WINLABEL="";
document.addEventListener("census-window",e=>{WIN=e.detail?e.detail.ids:null;WINLABEL=e.detail?e.detail.label:"";cell=null;draw();});
function draw(){
 VIEW=DATA.filter(r=>keep(r)&&(!WIN||WIN.has(String(r.id))));
 drawFilter();
 $("#xt-what").textContent=(scope==="clean"?"the "+NUM(DATA.length)+" studies with no trouble recorded":"all "+NUM(DATA.length)+" studies")+(active().length||WIN?" ("+NUM(VIEW.length)+(WIN?" dated "+WINLABEL:"")+(active().length?" after the filters below":"")+")":"");
 document.querySelectorAll("#xt-scope button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.s===scope));
 drawTable();drawList();}
$("#xt-scope").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;scope=b.dataset.s;DATA=scope==="clean"?ALL.filter(r=>r.trouble===0):ALL;cell=null;draw();});
let SAVED=[], DB=null, CANSAVE=false;   /* named tables saved by the owner or an editor, in the page's shared database */
function renderPresets(){
 $("#xt-presets").innerHTML=PAIRS.map(p=>"<button type=\"button\" class=\"sar-chip\" data-a=\""+p[0]+"\" data-b=\""+p[1]+"\">"+esc(V[p[0]].name)+" by "+esc(V[p[1]].name.charAt(0).toLowerCase()+V[p[1]].name.slice(1))+"</button>").join("")
  +SAVED.map(v=>"<button type=\"button\" class=\"sar-chip saved\" data-saved=\""+esc(v.id)+"\" title=\"A saved table\">"+esc(v.name)+(CANSAVE?"<span class=\"x\" data-del=\""+esc(v.id)+"\" role=\"button\" aria-label=\"Delete the saved table "+esc(v.name)+"\">×</span>":"")+"</button>").join("");
 document.querySelectorAll("#xt-presets button[data-a]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.a===rowK&&b.dataset.b===colK&&!active().length));
}
function applySaved(v){
 if(!V[v.rowK]||!V[v.colK])return;
 rowK=v.rowK; colK=v.colK; pct=!!v.pct; $("#xt-pct").checked=pct; mode=v.mode==="or"?"or":"and";
 scope="all"; DATA=ALL;
 conds=(v.conds||[]).filter(c=>V[c.k]).map(c=>({k:c.k,vals:new Set((c.vals||[]).filter(i=>i>=0&&i<V[c.k].values.length))}));
 cell=null; draw();
}
renderPresets();
const opts=VARS.filter(v=>!OFF.has(v.key)).map(v=>"<option value=\""+v.key+"\">"+esc(v.name)+"</option>").join("");
$("#xt-row").innerHTML=opts; $("#xt-col").innerHTML=opts;
$("#xt-presets").addEventListener("click",e=>{
 const del=e.target.closest("[data-del]");
 if(del){e.stopPropagation();if(DB&&CANSAVE)DB.collection("views").doc(del.dataset.del).delete().catch(()=>{$("#xt-savemsg").textContent=" Could not delete.";});return;}
 const b=e.target.closest("button");if(!b)return;
 if(b.dataset.saved){const v=SAVED.find(x=>x.id===b.dataset.saved);if(v)applySaved(v);return;}
 rowK=b.dataset.a;colK=b.dataset.b;cell=null;conds=[];draw();});
$("#xt-savebtn").addEventListener("click",()=>{
 const name=$("#xt-name").value.trim();const msg=$("#xt-savemsg");
 if(!name){msg.textContent=" Type a name first.";return;}
 if(!DB||!CANSAVE)return;
 const doc={name:name.slice(0,60),rowK,colK,pct,scope,mode,conds:active().map(c=>({k:c.k,vals:[...c.vals]})),created:Date.now()};
 msg.textContent=" Saving...";
 DB.collection("views").add(doc).then(()=>{msg.textContent=" Saved.";$("#xt-name").value="";}).catch(()=>{msg.textContent=" Could not save.";});
});
(async()=>{
 try{
  if(!window.claude||!claude.use)return;
  const [db,user]=await Promise.all([claude.use("db"),claude.use("user")]);
  if(!db)return;
  DB=db; CANSAVE=user?await user.canEdit():false;
  $("#xt-save").hidden=!CANSAVE;
  db.collection("views").orderBy("created").onSnapshot(snap=>{
   SAVED=snap.docs.map(d=>{const x=d.data()||{};return {id:d.id,name:String(x.name||"Saved table"),rowK:x.rowK,colK:x.colK,pct:x.pct,scope:x.scope,mode:x.mode,conds:Array.isArray(x.conds)?x.conds:[]};});
   renderPresets();
  },()=>{});
 }catch(e){}
})();
$("#xt-row").addEventListener("change",e=>{rowK=e.target.value;cell=null;draw();});
$("#xt-col").addEventListener("change",e=>{colK=e.target.value;cell=null;draw();});
$("#xt-pct").addEventListener("change",e=>{pct=e.target.checked;drawTable();});
["#xt-addc","#sar-addc"].forEach(s=>$(s).addEventListener("click",()=>{conds.push({k:"",vals:new Set()});draw();}));
["#xt-mode","#sar-mode"].forEach(s=>$(s).addEventListener("click",e=>{const b=e.target.closest("button[data-m]");if(!b)return;mode=b.dataset.m;cell=null;draw();}));
["#xt-conds","#sar-conds"].forEach(s=>$(s).addEventListener("change",e=>{const box=e.target.closest(".xt-cond");if(!box)return;const c=conds[+box.dataset.c];
 if(e.target.tagName==="SELECT"){c.k=e.target.value;c.vals=new Set(c.k?V[c.k].values.map((_,i)=>i):[]);}
 else if(e.target.dataset.v!==undefined){const i=+e.target.dataset.v;if(e.target.checked)c.vals.add(i);else c.vals.delete(i);}
 cell=null;draw();}));
["#xt-conds","#sar-conds"].forEach(s=>$(s).addEventListener("click",e=>{const box=e.target.closest(".xt-cond");if(!box)return;const ci=+box.dataset.c,c=conds[ci];
 if(e.target.closest("button[data-rm]")){conds.splice(ci,1);cell=null;draw();return;}
 const b=e.target.closest("button[data-all]");if(!b||!c.k)return;c.vals=new Set(b.dataset.all==="1"?V[c.k].values.map((_,i)=>i):[]);cell=null;draw();}));
$("#xt").addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled)return;const i=+b.dataset.i,j=+b.dataset.j;
 cell=(i<0&&j<0)||(cell&&cell[0]===i&&cell[1]===j)?null:[i,j];draw();});
document.querySelectorAll("table.sar th button").forEach(b=>b.addEventListener("click",()=>{if(sortK===b.dataset.k)dir=-dir;else{sortK=b.dataset.k;dir=(b.dataset.k==="n"||b.dataset.k==="final"||b.dataset.k==="chk")?-1:1;}drawList();}));
$("#sar-q").addEventListener("input",e=>{q=e.target.value;drawList();});
(function(){const t=document.querySelector("table.sar"),box=$("#sar-hidecols");let H=[];try{H=JSON.parse(localStorage.getItem("sar-hide2")||"[\"4\"]");}catch(e){H=[];}box.querySelectorAll("input[data-h]").forEach(c=>{if(H.includes(c.dataset.h)){c.checked=true;t.classList.add("h"+c.dataset.h);}});box.addEventListener("change",e=>{const c=e.target.closest("input[data-h]");if(!c)return;t.classList.toggle("h"+c.dataset.h,c.checked);const now=[...box.querySelectorAll("input[data-h]:checked")].map(x=>x.dataset.h);try{localStorage.setItem("sar-hide2",JSON.stringify(now));}catch(e){}});})();
$("#sar-cols").addEventListener("change",e=>{const c=e.target.closest("input[data-c]");if(!c)return;if(c.checked)SHOW.add(c.dataset.c);else{SHOW.delete(c.dataset.c);if(sortK===c.dataset.c){sortK="n";dir=-1;}}drawHead();drawList();});
$("#sar-body").addEventListener("click",e=>{const b=e.target.closest("button.sar-more");if(!b)return;const w=b.parentNode.querySelector(".sar-why");const open=w.hidden;w.hidden=!open;b.setAttribute("aria-expanded",open);b.textContent=open?"less":"more";});
$("#sar-clear").addEventListener("click",()=>{cell=null;q="";$("#sar-q").value="";draw();});
/* saved filters of the list, under a tag, in this browser only (his ask, 2026-12-09) */
(function(){const KEY="sar-filters";let F=[];try{F=JSON.parse(localStorage.getItem(KEY)||"[]");if(!Array.isArray(F))F=[];}catch(e){F=[];}
 const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(F));return true;}catch(e){return false;}};
 const render=()=>{$("#sar-sv-list").innerHTML=F.length?F.map((f,i)=>"<button type=\"button\" class=\"sar-chip saved\" data-f=\""+i+"\" title=\"Apply the saved filter "+esc(f.tag)+"\">"+esc(f.tag)+"<span class=\"x\" data-fdel=\""+i+"\" role=\"button\" aria-label=\"Delete the saved filter "+esc(f.tag)+"\">×</span></button>").join(""):"<span class=\"sar-none\">none yet</span>";};
 const apply=f=>{scope=f.scope==="all"?"all":"clean";DATA=scope==="clean"?ALL.filter(r=>r.trouble===0):ALL;mode=f.mode==="or"?"or":"and";
  conds=(f.conds||[]).filter(c=>V[c.k]).map(c=>({k:c.k,vals:new Set((c.vals||[]).filter(i=>i>=0&&i<V[c.k].values.length))}));
  if(V[f.rowK]&&V[f.colK]){rowK=f.rowK;colK=f.colK;}cell=Array.isArray(f.cell)?f.cell:null;
  q=String(f.q||"");$("#sar-q").value=q;sortK=f.sortK||"id";dir=f.dir===-1?-1:1;
  SHOW.clear();(f.show||[]).forEach(k=>{if(EXTRA.some(e=>e[0]===k))SHOW.add(k);});
  document.querySelectorAll("#sar-cols input[data-c]").forEach(c=>{c.checked=SHOW.has(c.dataset.c);});
  drawHead();draw();};
 $("#sar-sv-btn").addEventListener("click",()=>{const tag=$("#sar-sv-name").value.trim().slice(0,40),msg=$("#sar-sv-msg");
  if(!tag){msg.textContent="Type a tag first.";return;}
  const f={tag,scope,mode,conds:active().map(c=>({k:c.k,vals:[...c.vals]})),rowK,colK,cell,q,sortK,dir,show:[...SHOW]};
  const i=F.findIndex(x=>x.tag===tag);if(i>=0)F[i]=f;else F.push(f);
  msg.textContent=store()?(i>=0?"Replaced.":"Saved."):"Could not save in this browser.";$("#sar-sv-name").value="";render();});
 $("#sar-sv-list").addEventListener("click",e=>{const d=e.target.closest("[data-fdel]");if(d){e.stopPropagation();F.splice(+d.dataset.fdel,1);store();render();$("#sar-sv-msg").textContent="Deleted.";return;}
  const b=e.target.closest("button[data-f]");if(!b)return;const f=F[+b.dataset.f];if(f){apply(f);$("#sar-sv-msg").textContent="";}});
 render();})();
draw();
/* the figure "the scale and where the analyses are": one dot per analysis, drawn into the row of its level */
document.querySelectorAll(".fn-dots[data-level]").forEach(box=>{const lv=+box.dataset.level;
 box.innerHTML=ALL.filter(r=>levelOf(r)===lv).map(r=>"<a class=\"fn-dot "+(lv<0?"sx":"l"+lv)+(RANK[r.chk]>RANK.D?" ver":"")+(r.lic?" lic":"")+"\" href=\""+esc(safe(r.link))+"\" target=\"_blank\" rel=\"noopener noreferrer\" title=\""+esc(r.title)+(RANK[r.chk]>RANK.D?" (checked by a second agent)":"")+(r.lic?" (needs a paid software licence)":"")+"\" aria-label=\""+esc(r.title)+(lv<0?", not assessed yet":", assessed at "+lv+" out of 6")+"\"></a>").join("");});
document.addEventListener("click",e=>{const a=e.target.closest("a[data-find]");if(!a)return;e.preventDefault();
 scope="all";DATA=ALL;conds=[];cell=null;q=a.dataset.find;$("#sar-q").value=q;draw();$("#list").scrollIntoView();});
const TH=window.STAND_TH||{},BASE=new Map(ALL.map(r=>[r.id,[r.final,r.now,r.up,r.tried]]));const TRS={};Object.entries(window.STAND_TRIED||{}).forEach(([k,v])=>TRS[k]=new Set(v));const TN=V.tried.values.push("No: matches at 10 percent, not at this threshold")-1;V.tried.note+=" At a match threshold below 10 percent, chosen above the census flow, a study that matches at 10 percent but not at the threshold chosen reads \u201cNo: matches at 10 percent, not at this threshold\u201d.";document.addEventListener("census-threshold",e=>{const t=e.detail.t,d=TH[t]||{},m=TRS[t];ALL.forEach(r=>{const b=BASE.get(r.id),x=d[r.id];r.final=x?x[0]:b[0];r.now=x?x[1]:b[1];if(b[2])r.up=x?x[1]+1:b[2];r.tried=m&&m.has(r.id)?TN:b[3];});const n=document.getElementById("xt-th");if(n)n.textContent=TH[t]?" The levels are those at a match threshold of "+t+" percent, chosen above the census flow; the assessments use 10 percent.":"";cell=null;draw();});
matchMedia("(max-width:600px)").addEventListener("change",()=>drawList());["sar-pages-top","sar-pages"].forEach(id=>{const v=document.getElementById(id);v.addEventListener("click",e=>{const b=e.target.closest("button[data-p]");if(!b||b.disabled)return;const w=b.textContent;LISTPAGE=+b.dataset.p;drawList();document.querySelector(".sar-wrap").scrollTop=0;if(id==="sar-pages-top"){const f=[...v.querySelectorAll("button")].find(x=>x.textContent===w&&!x.disabled)||v.querySelector("[aria-current]");if(f)f.focus();}else{const h=document.getElementById("list");h.scrollIntoView();h.tabIndex=-1;h.focus({preventScroll:true});}});});
})();
