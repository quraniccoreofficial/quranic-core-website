// Cloudflare Worker entry. The same code is deployed five times, once per site, with a different PORTAL variable:
//   qc (public website: forms only)  |  admin  |  students  |  parents  |  teachers
// All five use the same D1 database. Without a PORTAL variable the worker behaves as one combined site (local development).
import {handle} from './functions/_lib/api.js';
import {daily} from './functions/_lib/handlers.js';
const DASH={admin:'/admin/',students:'/student/',parents:'/parent/',teachers:'/teacher/'};
const PORTAL_PAGES=['/login/','/forgot-password/','/reset-password/','/student/','/parent/','/admin/','/teacher/'];
const isPortalPage=p=>PORTAL_PAGES.some(x=>p===x||p===x.slice(0,-1));
export default {
  async fetch(request,env){
    const url=new URL(request.url),p=url.pathname,portal=env.PORTAL||'';
    if(p.startsWith('/api/'))return handle(request,env);
    if(!portal)return env.ASSETS.fetch(request);
    if(portal==='qc'){ // the public website has no sign-in pages or dashboards
      if(isPortalPage(p))return Response.redirect(url.origin+'/portals/',302);
      return env.ASSETS.fetch(request);
    }
    // a portal site serves only its own sign-in pages, its own dashboard and shared static assets
    const own=DASH[portal];
    const ok=p==='/'?'redirect':p.startsWith('/assets/')||p==='/robots.txt'||p==='/favicon.ico'||['/login/','/forgot-password/','/reset-password/',own].includes(p.endsWith('/')?p:p+'/');
    if(ok==='redirect')return Response.redirect(url.origin+'/login/',302);
    if(!ok){const main=(env.SITE_URL||'').replace(/\/$/,'');return Response.redirect((main||url.origin)+p,302)}
    const r=await env.ASSETS.fetch(request),h=new Headers(r.headers);
    h.set('x-robots-tag','noindex, nofollow');h.set('cache-control','no-cache');
    return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h});
  },
  async scheduled(event,env,ctx){if(!env.PORTAL||env.PORTAL==='admin')ctx.waitUntil(daily(env))}
};
