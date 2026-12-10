export default {async fetch(req,env,ctx){
const cors={"Access-Control-Allow-Origin":"https://wlf16lap.github.io","Access-Control-Allow-Headers":"Authorization","Access-Control-Allow-Methods":"GET, OPTIONS","Vary":"Origin"};
const reply=(data,status=200)=>Response.json(data,{status,headers:{...cors,"Cache-Control":"no-store"}});
const u=new URL(req.url);
if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
if(req.method!=="GET")return reply({error:"Method not allowed"},405);
if(u.pathname==="/")return reply({online:true,configured:!!(env.PRIZEPICKS_API_KEY&&env.APP_PASSWORD)});
if(!env.PRIZEPICKS_API_KEY||!env.APP_PASSWORD)return reply({error:"Setup incomplete"},503);
if(req.headers.get("Authorization")!=="Bearer "+env.APP_PASSWORD)return reply({error:"Unauthorized"},401);
if(!["/projections","/game-logs","/coverage","/team-stats","/opponent-stats"].includes(u.pathname))return reply({error:"Unknown route"},404);
const target=new URL("https://prizepicksapi.com/api/v1"+u.pathname);
for(const k of ["league","stat","tier","search","player","player_id","team","season","last","limit","cursor","snapshot","view","status"])if(u.searchParams.has(k))target.searchParams.set(k,u.searchParams.get(k));
target.searchParams.sort();
const key=new Request(u.origin+"/internal-cache"+target.pathname+target.search);
const cached=await caches.default.match(key);
if(cached)return new Response(cached.body,{headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
try{const r=await fetch(target,{headers:{Authorization:"Bearer "+env.PRIZEPICKS_API_KEY,Accept:"application/json"},redirect:"error"});
if(!r.ok)return reply({error:"Provider request failed",providerStatus:r.status},r.status);
const data=await r.json();
ctx.waitUntil(caches.default.put(key,new Response(JSON.stringify(data),{headers:{"Content-Type":"application/json","Cache-Control":"public, max-age=900"}})));
return reply(data);
}catch{return reply({error:"Provider connection failed"},502);}
}};