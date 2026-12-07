import {api,guid,type Session} from "../lib/session";
import Link from "next/link";
import {CredentialForm} from "./live-credential";
import {TransportForm} from "./live-transport-form";
type SourceConfig={id:string;protocol:string;priority:number;enabled:boolean;rowVersion:string};
type Source={id:string;protocol:string;priority:number;enabled:boolean;credentialReady:boolean;active:boolean;observedReady:boolean};
type Failover={status:string;preferredSourceId:string|null;activeSourceId:string|null;checkedUtc:string;sources:Source[];automaticSwitchAvailable:boolean;standbyMediaVerified:boolean};
type Runtime={status:string;checkedUtc:string;deliveryAvailable:boolean};
type Output={rowVersion:string;id:string;protocol:string;width:number|null;height:number|null;bitrateKbps:number|null;enabled:boolean};
type Event={id:string;kind:string;occurredUtc:string};
const date=(v:unknown):v is string=>typeof v==="string"&&Number.isFinite(Date.parse(v));
const nullableId=(v:unknown)=>v===null||guid(v);
const source=(x:any)=>x&&guid(x.id)&&typeof x.protocol==="string"&&Number.isInteger(x.priority)&&["enabled","credentialReady","active","observedReady"].every(k=>typeof x[k]==="boolean");
const optionalInt=(x:unknown)=>x===null||Number.isInteger(x);
async function read<T>(session:Session,path:string,valid:(x:any)=>boolean):Promise<T|null>{try{const r=await api(path,"GET",undefined,session.access);if(!r.ok)return null;const x=await r.json();return valid(x)?x:null}catch{return null}}
export async function LiveControlRoom({session,tenant,channel,admin,refreshHref}:{session:Session;tenant:string;channel:string;admin:boolean;refreshHref:string}){
 if(!guid(tenant)||!guid(channel))return null;
 const base="/tenants/"+tenant+"/streaming/channels/"+channel;
 const [runtime,failover,history,outputs,configs]=await Promise.all([
 read<Runtime>(session,base+"/runtime",x=>x&&x.channelId===channel&&["Online","Offline"].includes(x.status)&&date(x.checkedUtc)&&typeof x.deliveryAvailable==="boolean"),
 read<Failover>(session,base+"/failover/status",x=>x&&x.channel===channel&&["Online","AwaitingPublisher","AwaitingRecovery"].includes(x.status)&&nullableId(x.preferredSourceId)&&nullableId(x.activeSourceId)&&date(x.checkedUtc)&&typeof x.automaticSwitchAvailable==="boolean"&&typeof x.standbyMediaVerified==="boolean"&&Array.isArray(x.sources)&&x.sources.length<=16&&x.sources.every(source)),
 read<Event[]>(session,base+"/failover/history?limit=50",x=>Array.isArray(x)&&x.length<=50&&x.every(e=>e&&guid(e.id)&&typeof e.kind==="string"&&date(e.occurredUtc))),
 admin?read<Output[]>(session,base+"/outputs",x=>Array.isArray(x)&&x.length<=16&&x.every(o=>o&&guid(o.id)&&typeof o.protocol==="string"&&typeof o.enabled==="boolean"&&optionalInt(o.width)&&optionalInt(o.height)&&optionalInt(o.bitrateKbps)&&typeof o.rowVersion==="string")):Promise.resolve(null),
 admin?read<SourceConfig[]>(session,base+"/sources",x=>Array.isArray(x)&&x.length<=16&&x.every(s=>s&&guid(s.id)&&typeof s.protocol==="string"&&Number.isInteger(s.priority)&&typeof s.enabled==="boolean"&&typeof s.rowVersion==="string")):Promise.resolve(null)
 ]);
 const credentials=await Promise.all((failover?.sources??[]).filter(s=>["RTMP","SRT"].includes(s.protocol)).map(async s=>{
 try{const r=await api(base+"/sources/"+s.id+"/credential","GET",undefined,session.access);
 if(r.status===404)return {id:s.id,version:"",expires:null};
 if(!r.ok)return null;
 const x=await r.json();return typeof x.rowVersion==="string"&&date(x.expiresUtc)?{id:s.id,version:x.rowVersion,expires:x.expiresUtc}:null;
 }catch{return null}
 }));
 const status:Record<string,string>={Online:"آماده پخش",Offline:"آفلاین",AwaitingPublisher:"در انتظار فرستنده",AwaitingRecovery:"در انتظار بازیابی"};
 return <section className="management-card"><div className="studio-toolbar"><h2>اتاق فرمان پخش زنده</h2><Link className="back" href={refreshHref}>بازخوانی وضعیت</Link></div>
 <div className="management-summary">
 <article className="management-tile"><span>وضعیت موتور</span><strong>{runtime?status[runtime.status]:"نامشخص"}</strong><small>{runtime?.checkedUtc??"اطلاعات در دسترس نیست"}</small></article>
 <article className="management-tile"><span>بازیابی ارتباط</span><strong>{failover?status[failover.status]:"نامشخص"}</strong></article>
 <article className="management-tile"><span>تحویل رسانه به مخاطب</span><strong>{runtime?(runtime.deliveryAvailable?"در دسترس":"تأیید نشده"):"نامشخص"}</strong></article>
 <article className="management-tile"><span>تعویض خودکار منبع</span><strong>{failover?(failover.automaticSwitchAvailable?"در دسترس":"در دسترس نیست"):"نامشخص"}</strong><small>{failover?.standbyMediaVerified?"رسانه پشتیبان تأیید شده":"رسانه پشتیبان تأیید نشده"}</small></article></div>
 <h2>منابع ورودی و اولویت بازیابی</h2>{failover?<div className="studio-grid">{failover.sources.map(s=><article className="tile" key={s.id}><div className="tilehead"><strong>{s.protocol}</strong><span className={s.observedReady?"status-active":"status-inactive"}>{s.observedReady?"آماده":s.active?"متصل، آماده نیست":"غیرفعال در موتور"}</span></div><p>اولویت: {s.priority.toLocaleString("fa-IR")}</p><p>{s.enabled?"فعال در تنظیمات":"غیرفعال در تنظیمات"}</p><p>{s.credentialReady?"مجوز معتبر":"مجوز معتبر تأیید نشده"}</p><p>{s.id===failover.preferredSourceId?"منبع ترجیحی":""}</p><small dir="ltr" className="break-all">{s.id}</small></article>)}{!failover.sources.length&&<p>موردی برای نمایش نیست.</p>}</div>:<p role="alert">وضعیت منابع دریافت نشد.</p>}
 {admin&&configs&&<><TransportForm channel={channel} kind="sources"/>{configs.map(s=><TransportForm key={s.id+s.rowVersion} channel={channel} kind="sources" item={s}/>)}</>}
 <h2 className="mt-6">کلیدهای منابع RTMP و SRT</h2>{credentials.map(c=>c?<CredentialForm key={c.id} channel={channel} source={c.id} version={c.version} expires={c.expires}/>:null)}
 <h2 className="mt-6">خروجی‌های پخش</h2>{!admin?<p>مشاهده تنظیمات خروجی فقط برای مدیر پلتفرم مجاز است.</p>:outputs?<div className="studio-grid">{outputs.map(o=><article className="tile" key={o.id}><h2>{o.protocol}</h2><p>{o.enabled?"فعال":"غیرفعال"}</p><p>{o.width&&o.height?o.width+" × "+o.height:"بدون ابعاد ثبت‌شده"}</p><p>{o.bitrateKbps===null?"نرخ بیت ثبت نشده":o.bitrateKbps+" kbps"}</p></article>)}{!outputs.length&&<p>موردی برای نمایش نیست.</p>}</div>:<p role="alert">خروجی‌ها دریافت نشدند.</p>}
 {admin&&outputs&&<><TransportForm channel={channel} kind="outputs"/>{outputs.map(o=><TransportForm key={o.id+o.rowVersion} channel={channel} kind="outputs" item={o}/>)}</>}
 <h2 className="mt-6">۵۰ رخداد اخیر بازیابی</h2>{history?<div className="management-table-wrap"><table className="management-table"><thead><tr><th>رخداد</th><th>زمان UTC</th></tr></thead><tbody>{history.map(e=><tr key={e.id}><td>{e.kind}</td><td dir="ltr">{e.occurredUtc}</td></tr>)}</tbody></table>{!history.length&&<p>موردی برای نمایش نیست.</p>}</div>:<p role="alert">سوابق دریافت نشدند.</p>}
 <p className="management-hint">آمادگی موتور به معنی تحویل موفق رسانه نیست. این نما اطلاعات ثبت‌شده سرور را نمایش می‌دهد.</p></section>
}
