import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolveMany } from "@webcrawlerapi/google-news-url-resolver";
const root=process.cwd();
const read=async path=>JSON.parse(await fs.readFile(root+"/"+path,"utf8"));
const [config,keywords,sources]=await Promise.all([read("data/monitoring.json"),read("data/keywords.json"),read("data/sources.json")]);
const newsPath=root+"/data/news.json";
let news=await read("data/news.json");if(!Array.isArray(news))news=[];
const normalize=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("es-AR").replace(/[^a-z0-9]+/g," ").trim();
const decode=value=>String(value||"").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").trim();
const tag=(block,name)=>decode(block.match(new RegExp("<"+name+"(?:\\s[^>]*)?>([\\s\\S]*?)<\\/"+name+">","i"))?.[1]||"");
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function sourceInfo(block){const match=block.match(/<source\b([^>]*)>([\s\S]*?)<\/source>/i);return{name:decode(match?.[2]||""),url:decode((match?.[1]||"").match(/\burl=["']([^"']+)["']/i)?.[1]||"")};}
function cleanHeadline(value,sourceName){const suffix=" - "+String(sourceName||"").trim();return suffix.length>3&&normalize(value).endsWith(normalize(suffix))?String(value).slice(0,String(value).lastIndexOf(" - ")).trim():String(value||"").trim();}
function localMatch(title){
 const text=" "+normalize(title)+" ";
 for(const item of keywords.directPhrases||[]){const phrase=" "+normalize(item.phrase)+" ";if(text.includes(phrase))return item;}
 for(const item of keywords.localEntities||[]){const phrase=" "+normalize(item.phrase)+" ";if(text.includes(phrase))return item;}
 return null;
}
function classify(title){const text=normalize(title);for(const section of ["Policiales","Política","Deportes","Cultura","Economía","Servicios","Sociedad","Región"])if((keywords.sections[section]||[]).some(word=>text.includes(normalize(word))))return section;return"Actualidad";}
function sourceMatch(name){const target=normalize(name);return sources.find(source=>source.verified===true&&source.status==="active"&&[source.name,...(source.aliases||[])].some(alias=>normalize(alias)===target))||null;}
const hostOf=value=>{try{return new URL(value).hostname.toLowerCase().replace(/^www\./,"");}catch{return"";}};
function publisherUrl(value,expectedHost){try{const u=new URL(value),host=u.hostname.toLowerCase().replace(/^www\./,"");if(u.protocol!=="https:"||u.username||u.password||host==="news.google.com"||host.endsWith(".google.com"))return"";if(!expectedHost||(host!==expectedHost&&!host.endsWith("."+expectedHost)))return"";if(u.pathname==="/"||u.pathname.length<5)return"";u.hash="";for(const key of [...u.searchParams.keys()])if(/^(utm_|fbclid|gclid)/i.test(key))u.searchParams.delete(key);return u.href;}catch{return"";}}
function dateOnly(raw){const d=new Date(raw);if(Number.isNaN(d.getTime()))return"";const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Argentina/Buenos_Aires",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d);const get=type=>parts.find(p=>p.type===type)?.value||"";const iso=get("year")+"-"+get("month")+"-"+get("day");const age=Date.now()-d.getTime();if(age< -86400000||age>(config.retentionDays||120)*86400000)return"";return iso;}
const canonicalUrl=value=>{try{const u=new URL(value);u.hash="";for(const key of [...u.searchParams.keys()])if(/^(utm_|fbclid|gclid)/i.test(key))u.searchParams.delete(key);return u.href;}catch{return"";}};
const existingUrls=new Set(news.map(item=>canonicalUrl(item.sourceUrl)).filter(Boolean));
const existingIds=new Set(news.map(item=>item.id)),existingTitleKeys=new Set(news.map(item=>normalize(item.title)+"|"+normalize(item.sourceName)));
let scanned=0,rejected=0,queryFailures=0,candidatesFound=0,resolutionFailed=0,duplicateSkipped=0,published=0,rateLimited=0;
const rejectedReasons={title:0,url:0,date:0,local:0,source:0,sensitive:0},candidates=[];
for(const query of config.queries){
 const feed=new URL("https://news.google.com/rss/search");feed.searchParams.set("q",query);feed.searchParams.set("hl",config.language||"es-AR");feed.searchParams.set("gl","AR");feed.searchParams.set("ceid","AR:es-419");
 try{
  let response;for(let attempt=0;attempt<2;attempt++){response=await fetch(feed,{signal:AbortSignal.timeout(12000),headers:{"User-Agent":"EN-TERRITORIO-local-news-monitor/2.2","Accept":"application/rss+xml, application/xml, text/xml"}});if(response.status!==429||attempt===1)break;await sleep(1800);}
  if(!response.ok)throw new Error("HTTP "+response.status);
  const xml=await response.text(),entries=[...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].slice(0,config.maxItemsPerQuery||20);
  for(const [,item] of entries){scanned++;const sourceData=sourceInfo(item),source=sourceMatch(sourceData.name),title=cleanHeadline(tag(item,"title"),sourceData.name),rawUrl=tag(item,"link"),date=dateOnly(tag(item,"pubDate")),description=tag(item,"description"),local=localMatch(title+" "+description),sensitive=(config.manualReviewTerms||[]).some(term=>normalize(title+" "+description).includes(normalize(term)));
   if(!title||!rawUrl||!date||!local||!source||sensitive){rejected++;if(!title)rejectedReasons.title++;if(!rawUrl)rejectedReasons.url++;if(!date)rejectedReasons.date++;if(!local)rejectedReasons.local++;if(!source)rejectedReasons.source++;if(sensitive)rejectedReasons.sensitive++;continue;}
   const titleKey=normalize(title)+"|"+normalize(source.name);if(existingTitleKeys.has(titleKey)){duplicateSkipped++;continue;}
   candidates.push({title,rawUrl,date,source,local,sourceHost:hostOf(sourceData.url),titleKey});
  }
 }catch(error){queryFailures++;console.warn("[monitor] Consulta fallida: "+query+" · "+error.message);}
 await sleep(300);
}
const unique=new Map();for(const item of candidates)unique.set(item.titleKey+"|"+item.rawUrl,item);candidatesFound=unique.size;
const batch=[...unique.values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,config.maxAutoPublishedPerRun||12),google=batch.filter(item=>hostOf(item.rawUrl)==="news.google.com");
const decoded=await resolveMany(google.map(item=>item.rawUrl),{concurrency:config.resolveConcurrency||2,delayMs:config.resolveDelayMs||500,hl:"es-AR",gl:"AR",ceid:"AR:es-419",timeoutMs:15000});
const byInput=new Map(decoded.map(result=>[result.input,result]));
for(const item of batch){
 let sourceUrl="";
 if(hostOf(item.rawUrl)==="news.google.com"){const result=byInput.get(item.rawUrl);if(result?.error){resolutionFailed++;if(result.error.code==="RATE_LIMITED")rateLimited++;if(resolutionFailed<=3)console.warn("[monitor] No se resolvió enlace original: "+item.source.name+" · "+(result.error.code||result.error.message));continue;}sourceUrl=publisherUrl(result?.url||"",item.sourceHost);}
 else sourceUrl=publisherUrl(item.rawUrl,item.sourceHost);
 if(!sourceUrl){resolutionFailed++;continue;}if(existingUrls.has(canonicalUrl(sourceUrl))){duplicateSkipped++;continue;}
 const id="auto-"+createHash("sha256").update(sourceUrl).digest("hex").slice(0,18);if(existingIds.has(id)){duplicateSkipped++;continue;}
 news.push({id,status:"published",title:item.title,originalTitle:item.title,section:classify(item.title),date:item.date,sourceName:item.source.name,sourceUrl,originalAuthor:"No informado en la publicación consultada",localScope:item.local.scope,tags:["automático","coincidencia local"]});
 existingUrls.add(canonicalUrl(sourceUrl));existingIds.add(id);existingTitleKeys.add(item.titleKey);published++;
}
news.sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));await fs.writeFile(newsPath,JSON.stringify(news,null,2)+"\n");
console.log("[EN TERRITORIO] Consultas: "+config.queries.length+". Revisados: "+scanned+". Candidatos: "+candidatesFound+". Publicados: "+published+". Enlace original no resuelto: "+resolutionFailed+". Rate limit: "+rateLimited+". Duplicados: "+duplicateSkipped+". Consultas fallidas: "+queryFailures+". Descartados: "+rejected+". Motivos: "+JSON.stringify(rejectedReasons)+". Total: "+news.length+".");
