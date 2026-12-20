import {ROUTES as BASE} from './handlers.js';
import {ROUTES2} from './portals.js';
import {json,HttpError,userFromRequest,ROLE_OF} from './core.js';
const ROUTES=[...ROUTES2,...BASE]; // portal routes first so they can refine a base route
// The public site (PORTAL=qc) exposes only the public forms and content. Each portal host serves only its own role.
const PUBLIC_QC=/^(admissions|trials|tests|public\/|media\/)/;
// Dispatches /api/* requests. Exported separately so it can be tested without Cloudflare.
export async function handle(request,env){
  try{
    if(!env.DB)throw new HttpError(503,'The database is not configured.');
    const url=new URL(request.url),path=url.pathname.replace(/^\/api\//,'').replace(/\/$/,'');
    const method=request.method==='HEAD'?'GET':request.method;
    if(!['GET','POST','PUT','PATCH','DELETE'].includes(method))throw new HttpError(405,'Method not allowed.');
    if(method!=='GET'){
      const origin=request.headers.get('origin'),allowed=env.ALLOWED_ORIGIN||url.origin;
      if(origin&&origin!==allowed)throw new HttpError(403,'Forbidden.');
      if(request.headers.get('x-requested-with')!=='qc')throw new HttpError(403,'Forbidden.');
    }
    if(env.PORTAL==='qc'&&!PUBLIC_QC.test(path))throw new HttpError(404,'Not found.');
    let matched=false;
    for(const [m,re,fn,auth] of ROUTES){
      const mm=re.exec(path);if(!mm)continue;matched=true;if(m!==method)continue;
      const c={request,env,url,user:null};
      c.user=await userFromRequest(env,request);
      if(c.user&&env.PORTAL&&ROLE_OF[env.PORTAL]&&c.user.role!==ROLE_OF[env.PORTAL])c.user=null; // a session from another portal is not valid here
      if(auth){if(!c.user)throw new HttpError(401,'Please log in.');if(c.user.role!==auth)throw new HttpError(403,'Not allowed.')}
      return await fn(c,...mm.slice(1));
    }
    throw new HttpError(matched?405:404,matched?'Method not allowed.':'Not found.');
  }catch(e){
    if(e instanceof HttpError){
      if(e.extra&&e.extra.silent)return json({ok:true});
      return json({ok:false,error:e.message,...(e.extra||{})},e.status);
    }
    console.error('API error',e&&e.stack||e);
    return json({ok:false,error:'Something went wrong. Please try again.'},500);
  }
}
