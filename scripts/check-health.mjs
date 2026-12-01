// Public, read-only checks. This monitor never calls game, account or admin APIs.
const origin='https://chuggygame.com';
const maxBytes=262144;
async function get(path){
 const response=await fetch(origin+path,{headers:{'User-Agent':'ChuggyGame-Public-Health/1.0','Accept':path==='/'?'text/html':'application/json'},redirect:'manual',signal:AbortSignal.timeout(15000)});
 if(response.status!==200)throw Error(path+' returned HTTP '+response.status);
 const reader=response.body?.getReader();if(!reader)throw Error(path+' returned an empty body');
 const chunks=[];let size=0;while(true){const{done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel();throw Error(path+' exceeded the response size limit')}chunks.push(value)}
 const text=Buffer.concat(chunks).toString('utf8');
 return {response,text};
}
async function homepage(){
 const{response,text}=await get('/');
 if(!/text\/html/i.test(response.headers.get('content-type')??''))throw Error('Homepage content type is not HTML');
 if(!/<title>[^<]*chuggy/i.test(text))throw Error('Homepage title is missing');
 if(!/<link\b(?=[^>]*\brel=["']canonical["'])(?=[^>]*\bhref=["']https:\/\/chuggygame\.com\/["'])[^>]*>/i.test(text))throw Error('Homepage canonical is missing or incorrect');
 if(/noindex/i.test(response.headers.get('x-robots-tag')??'')||/<meta\b(?=[^>]*\bname=["']robots["'])(?=[^>]*\bcontent=["'][^"']*\bnoindex\b)[^>]*>/i.test(text))throw Error('Homepage is marked noindex');
 const version=response.headers.get('x-release-version');if(!version)throw Error('Homepage release header is missing');
 return {path:'/',httpStatus:200,version};
}
async function health(){
 const{response,text}=await get('/healthz');let body;try{body=JSON.parse(text)}catch{throw Error('Health response is not JSON')}
 if(body.ok!==true||body.environment!=='production')throw Error('Health response is not a healthy production instance');
 if(typeof body.version!=='string'||!body.version)throw Error('Health version is missing');
 if(!Number.isInteger(body.bankCount)||body.bankCount<60)throw Error('Reviewed station capacity is below its operating threshold');
 if(!body.edition?.date||!body.edition?.scheduledThrough||Date.parse(body.edition.scheduledThrough)<Date.parse(body.edition.date))throw Error('The current daily line is outside the available schedule');
 return {path:'/healthz',httpStatus:200,version:body.version,bankCount:body.bankCount};
}
const checkedAt=new Date().toISOString(),results=await Promise.allSettled([homepage(),health()]);
const failures=results.filter(r=>r.status==='rejected').map(r=>r.reason?.message??'Unconfirmed response');
const checks=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
if(checks.length===2&&checks[0].version!==checks[1].version)failures.push('Homepage and health release versions differ');
console.log(JSON.stringify({checkedAt,origin,checks,failures},null,2));
if(failures.length)process.exitCode=1;
