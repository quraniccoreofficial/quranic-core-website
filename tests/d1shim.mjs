// Minimal Cloudflare D1 look-alike over node:sqlite, for running the API tests without Cloudflare.
import {DatabaseSync} from 'node:sqlite';import fs from 'fs';
export function makeDb(){
  const db=new DatabaseSync(':memory:');for(const f of fs.readdirSync(new URL('../migrations/',import.meta.url)).sort())db.exec(fs.readFileSync(new URL('../migrations/'+f,import.meta.url),'utf8'));
  const norm=a=>a.map(x=>{if(x===undefined)throw new Error('undefined bind');return typeof x==='boolean'?+x:x});
  return {raw:db,prepare(sql){const st=db.prepare(sql);return {bind(...a){a=norm(a);return {
    async first(){return st.get(...a)??null},
    async all(){return {results:st.all(...a).map(r=>({...r}))}},
    async run(){const r=st.run(...a);return {success:true,meta:{last_row_id:Number(r.lastInsertRowid),changes:Number(r.changes)}}}}}}}};
}
