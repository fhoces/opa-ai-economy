/* The scoring page of the four-page site: the dots of the six levels, and the table of every analysis
   (search, columns to add or remove, 100 rows a page in a window of about 10, numbered pages). Reads window.STAND_DATA. */
(function(){
const P=window.STAND_DATA, ALL=P.rows, V={};
P.vars.forEach(v=>V[v.key]=v);
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const safe=u=>/^https?:\/\//i.test(u)?u:"#";
const levelOf=r=>r.final>=6?-1:r.final+1;   /* final: k-1 for level k (levels 1 to 6 since 29 December 2026), 6 not assessed, 7 essay */
const RANK={"":0,D:1,C:2,B:3,A:4};
/* the words of build_landing.CHECK, one definition on every page (21 December 2026) */
const CHK={D:"assessed once with an AI agent, no second check yet",C:"assessed again separately with another AI agent, and the two agreed",B:"other numbers re-run too",A:"confirmed by the authors or a person"};
const NOTOPIC=V.topic.values.length-1;
const NUM=n=>n.toLocaleString("en-US");
const money=x=>x==null?"":"$"+x.toFixed(2);
/* every column: key, header, shown at first, cell html, sort value */
const COLS=[
 ["title","Title",1,r=>"<a href=\""+esc(safe(r.link))+"\" target=\"_blank\" rel=\"noopener noreferrer\">"+esc(r.title)+"</a>",r=>r.title],
 ["who","Authors",1,r=>esc(r.who),r=>r.who],
 ["yr","Year",0,r=>esc(r.yr),r=>r.yr],
 ["topic","Main topic",1,r=>r.topic<NOTOPIC?esc(V.topic.values[r.topic]):"",r=>r.topic<NOTOPIC?V.topic.values[r.topic]:""],
 ["n","Cited by census studies",1,r=>String(r.n),r=>r.n],
 ["stage","Files found",0,r=>(r.stage===V.stage.values.length-1&&r.final<6?"":esc(V.stage.values[r.stage]))+(r.tags.length?"<br>"+r.tags.map(x=>"<span class=\"sar-tag\">"+esc(x)+"</span>").join(""):""),r=>r.stage],
 ["final","Assessment (out of 6)",1,r=>r.final>=6?"<span class=\"sar-none\">"+(r.final===7?"essay":"not assessed")+"</span>":"<i class=\"sar-stp l"+levelOf(r)+"\"></i>"+esc(V.final.values[r.final].replace(/^Level (.+) of 6$/,"$1"))+(r.fnote?"<span hidden> · "+esc(r.fnote)+"</span>":""),r=>r.final>=6?"":levelOf(r)],
 ["chk","Check",1,r=>r.chk?"<b>"+r.chk+"</b>":"",r=>r.chk?RANK[r.chk]:""],
 ["mo","Main result of the study",0,r=>esc(r.mo),r=>r.mo],
 ["t2","Second topic",0,r=>esc(r.t2),r=>r.t2],
 ["pl","Improvement plan",0,r=>esc(r.pl),r=>r.pl],
 ["plc","Cost of writing the plan (USD)",0,r=>money(r.plc),r=>r.plc],
 ["ple","Estimated cost to carry it out (USD)",0,r=>esc(r.pler||""),r=>r.ple],
 ["usd","Cost of the assessment (USD)",0,r=>money(r.usd),r=>r.usd],
 ["mdl","AI model used for the assessment",0,r=>esc(r.mdl),r=>r.mdl],
 ["eff","Effort setting of the AI model",0,r=>esc(r.eff),r=>r.eff],
];
const PHONE=matchMedia("(max-width:640px)").matches;   /* a phone starts without the authors and the topic, so the title has room (21 December 2026) */
const SHOW=new Set(COLS.filter(c=>c[2]&&!(PHONE&&(c[0]==="who"||c[0]==="topic"))).map(c=>c[0]));
const PER=100;
let q="", sortK="final", dir=-1, page=0;
function cmp(a,b){const c=COLS.find(c=>c[0]===sortK),x=c[4](a),y=c[4](b);
 const ex=x==null||x==="",ey=y==null||y==="";if(ex!==ey)return ex?1:-1;   /* empty values stay at the bottom */
 if(typeof x==="string")return x.localeCompare(y,undefined,{sensitivity:"base"})*dir||(a.id-b.id);
 return (x-y)*dir||(a.id-b.id);}
/* the hover text of a cell: all of it, plus the reason behind a score */
function tip(r,c){const d=document.createElement("div");d.innerHTML=c[3](r).replace(/<br>/g," · ");d.querySelectorAll(".sar-more").forEach(b=>b.remove());let t=d.textContent.replace(/\s+/g," ").trim();
 if(c[0]==="chk"&&r.chk)t=r.chk+": "+CHK[r.chk];return t;}
/* the window shows ten rows: its height is set from the rows drawn */
function fit(){const w=$("#st-win"),h=$("#st-head"),b=$("#st-body").rows;if(!b.length){w.style.maxHeight="";return;}
 let s=h.getBoundingClientRect().height;for(let i=0;i<Math.min(10,b.length);i++)s+=b[i].getBoundingClientRect().height;if(PHONE)s=Math.min(s,innerHeight*.75);w.style.maxHeight=Math.ceil(s+2)+"px";}
window.addEventListener("resize",fit);
function rows(){const t=q.trim().toLowerCase();
 return ALL.filter(r=>!t||(r.title+" "+r.who+" "+V.topic.values[r.topic]+" "+V.final.values[r.final]+" "+(r.fnote||"")+" "+r.tags.join(" ")+" "+r.id).toLowerCase().includes(t)).sort(cmp);}
function draw(){
 const cols=COLS.filter(c=>SHOW.has(c[0])), R=rows(), pages=Math.max(1,Math.ceil(R.length/PER));
 if(page>=pages)page=pages-1;
 document.querySelector("table.st").style.setProperty("--st-n",cols.length);
 $("#st-head").innerHTML="<tr>"+cols.map(c=>"<th class=\"c-"+c[0]+"\" scope=\"col\" aria-sort=\""+(c[0]===sortK?(dir>0?"ascending":"descending"):"none")+"\"><button data-k=\""+c[0]+"\">"+esc(c[1])+" <span>"+(c[0]===sortK?(dir>0?"▲":"▼"):"")+"</span></button></th>").join("")+"</tr>";
 const slice=R.slice(page*PER,page*PER+PER);
 $("#st-body").innerHTML=slice.map(r=>"<tr>"+cols.map(c=>"<td class=\"st-"+c[0]+"\" title=\""+esc(tip(r,c))+"\">"+c[3](r)+"</td>").join("")+"</tr>").join("");
 fit();
 $("#st-empty").hidden=R.length>0;
 $("#st-count").textContent=R.length?("Showing "+NUM(page*PER+1)+" to "+NUM(page*PER+slice.length)+" of "+NUM(R.length)+" studies"+(R.length<ALL.length?" (of "+NUM(ALL.length)+" in the census)":"")):"";
 let p="";
 if(pages>1){p+="<button type=\"button\" data-p=\""+(page-1)+"\""+(page===0?" disabled":"")+">Previous</button>";
  // a short row, as on the census list (the project lead, 30 December 2026, "Short row"); PROW is the census page's function, copied
  PROW(page,pages,matchMedia("(max-width:600px)").matches?0:2).forEach(i=>{p+=i<0?"<span class=\"sar-gap\" aria-hidden=\"true\">\u2026</span>":"<button type=\"button\" data-p=\""+i+"\""+(i===page?" aria-current=\"page\"":"")+">"+(i+1)+"</button>";});
  p+="<button type=\"button\" data-p=\""+(page+1)+"\""+(page===pages-1?" disabled":"")+">Next</button>";}
 $("#st-pages").innerHTML=p;
 $("#st-win").scrollTop=0;
}
$("#st-cols").innerHTML="Columns: "+COLS.filter(c=>c[0]!=="title").map(c=>"<label><input type=\"checkbox\" data-c=\""+c[0]+"\""+(SHOW.has(c[0])?" checked":"")+"> "+esc(c[1])+"</label>").join("");
$("#st-cols").addEventListener("change",e=>{const k=e.target.dataset.c;if(!k)return;e.target.checked?SHOW.add(k):SHOW.delete(k);draw();});
$("#st-q").addEventListener("input",e=>{q=e.target.value;page=0;draw();});
$("#st-head").addEventListener("click",e=>{const b=e.target.closest("button[data-k]");if(!b)return;const k=b.dataset.k;
 if(sortK===k)dir=-dir;else{sortK=k;dir=(k==="n"||k==="final"||k==="chk"||k==="usd"||k==="plc")?-1:1;}page=0;draw();});
function PROW(P,n,K){const s=new Set([0,n-1]);for(let i=P-K;i<=P+K;i++)if(i>=0&&i<n)s.add(i);if(n<=2*K+5)for(let i=0;i<n;i++)s.add(i);const a=[...s].sort((x,y)=>x-y),o=[];a.forEach((i,j)=>{if(j&&i-a[j-1]===2)o.push(i-1);else if(j&&i-a[j-1]>2)o.push(-1);o.push(i);});return o;}
matchMedia("(max-width:600px)").addEventListener("change",()=>draw());
$("#st-pages").addEventListener("click",e=>{const b=e.target.closest("button[data-p]");if(!b||b.disabled)return;page=+b.dataset.p;draw();});
$("#st-body").addEventListener("click",e=>{const b=e.target.closest(".sar-more");if(!b)return;const w=b.parentNode.querySelector(".sar-why");w.hidden=!w.hidden;b.setAttribute("aria-expanded",String(!w.hidden));});
/* an example under a level fills the search box with its title */
document.addEventListener("click",e=>{const a=e.target.closest("a[data-find]");if(!a)return;e.preventDefault();q=a.dataset.find;$("#st-q").value=q;page=0;draw();$("#table").scrollIntoView();});
/* the dots: one per analysis, in the row of its level */
document.querySelectorAll(".fn-dots[data-level]").forEach(box=>{const lv=+box.dataset.level;
 box.innerHTML=ALL.filter(r=>levelOf(r)===lv).map(r=>"<a class=\"fn-dot "+(lv<0?"sx":"l"+lv)+(RANK[r.chk]>RANK.D?" ver":"")+(r.lic?" lic":"")+"\" href=\""+esc(safe(r.link))+"\" target=\"_blank\" rel=\"noopener noreferrer\" title=\""+esc(r.title)+"\" aria-label=\""+esc(r.title)+(lv<0?", not assessed":", assessed at "+lv+" out of 6")+"\"></a>").join("");});
draw();
})();
