import "server-only";
import {api,guid,type Session} from "./session";
export type Notification={id:string;title:string;body:string;createdUtc:string;readUtc:string|null};
export type Inbox={items:Notification[];unreadCount:number};
const date=(v:unknown)=>typeof v==="string"&&Number.isFinite(Date.parse(v));
export async function inbox(session:Session,tenant:string,page=1,size=25,unreadOnly=false):Promise<Inbox|null>{
 if(!guid(tenant)||session.tenant!==tenant||!Number.isInteger(page)||page<1||page>1000||!Number.isInteger(size)||size<1||size>100)return null;
 try{const r=await api("/tenants/"+tenant+"/notifications/?page="+page+"&size="+size+"&unreadOnly="+unreadOnly,"GET",undefined,session.access);
 if(!r.ok)return null;
 const x=await r.json();
 if(!x||!Number.isSafeInteger(x.unreadCount)||x.unreadCount<0||!Array.isArray(x.items)||x.items.length>size||!x.items.every((n:any)=>n&&guid(n.id)&&typeof n.title==="string"&&n.title.length<=200&&typeof n.body==="string"&&n.body.length<=2000&&date(n.createdUtc)&&(n.readUtc===null||date(n.readUtc))))return null;
 return {unreadCount:x.unreadCount,items:x.items.map((n:Notification)=>({id:n.id,title:n.title,body:n.body,createdUtc:n.createdUtc,readUtc:n.readUtc}))};
 }catch{return null;}
}
export async function headerInbox(session:Session,tenant:string,enabled:Record<string,boolean>){return enabled.notifications===true?inbox(session,tenant,1,5):null;}
