import {api,guid,type Session} from "../lib/session";
import {centers} from "../lib/management";
import Link from "next/link";
type Row={campaignId:string;issued:number;starts:number;completed:number;skips:number;clicks:number;completionRate:number;currency:string|null;estimatedGross:number|null;estimatedPlatform:number|null;estimatedTenant:number|null;billable:boolean};
type Report={from:string;to:string;items:Row[];truncated:boolean;pricingBasis:string;verified:boolean;billable:boolean};
const count=(v:unknown)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const finite=(v:unknown)=>typeof v==="number"&&Number.isFinite(v);
const money=(v:unknown)=>v===null||finite(v);
const date=(v:unknown)=>typeof v==="string"&&Number.isFinite(Date.parse(v));
const format=(v:number|null)=>v===null?"—":v.toLocaleString("fa-IR",{maximumFractionDigits:4});
export async function AdvertisingLiveReport({session,tenant,page,id}:{session:Session;tenant:string;page:number;id?:string}){
 if(!guid(tenant))return null;
 const list=await centers(session,tenant,page),selected=list.find(c=>c.publicId===id);
 let report:Report|null=null;
 if(selected){try{const r=await api("/tenants/"+tenant+"/streaming/centers/"+selected.publicId+"/advertising/live-report","GET",undefined,session.access);
 if(r.ok){const x=await r.json();if(x&&date(x.from)&&date(x.to)&&typeof x.truncated==="boolean"&&typeof x.pricingBasis==="string"&&typeof x.verified==="boolean"&&typeof x.billable==="boolean"&&Array.isArray(x.items)&&x.items.length<=200&&x.items.every((a:any)=>a&&guid(a.campaignId)&&["issued","starts","completed","skips","clicks"].every(k=>count(a[k]))&&finite(a.completionRate)&&(a.currency===null||typeof a.currency==="string")&&["estimatedGross","estimatedPlatform","estimatedTenant"].every(k=>money(a[k]))&&typeof a.billable==="boolean"))report=x;}}catch{}}
 return <section className="management-card"><h2>گزارش تبلیغات پخش زنده</h2><div className="permission-grid">{list.map(c=><Link className="permission-tile" key={c.publicId} href={"?page="+page+"&id="+c.publicId}>{c.name}</Link>)}</div><nav className="tenant-pagination" aria-label="صفحه‌بندی مراکز">{page>1&&<Link href={"?page="+(page-1)}>صفحه قبل</Link>}{list.length===25&&page<1000&&<Link href={"?page="+(page+1)}>صفحه بعد</Link>}</nav>
 {selected&&<section className="management-card"><h2>{selected.name}</h2>{report?<><p>بازه UTC: <span dir="ltr">{report.from} — {report.to}</span></p><p className="management-hint">برآورد بر اساس قیمت فعلی کمپین است؛ آمار تأییدشده مالی یا قابل صدور صورتحساب نیست. مقادیر ناموجود با خط تیره نمایش داده می‌شوند.</p><div className="studio-grid">{report.items.map(r=><article className="tile" key={r.campaignId}><h2>کمپین</h2><small dir="ltr" className="break-all">{r.campaignId}</small><p>تصمیم صادرشده: {format(r.issued)}</p><p>شروع: {format(r.starts)} · تکمیل: {format(r.completed)}</p><p>رد کردن: {format(r.skips)} · کلیک: {format(r.clicks)}</p><p>نرخ تکمیل: {format(r.completionRate)}٪</p><p>برآورد ناخالص: {format(r.estimatedGross)} {r.currency??""}</p><p>سهم پلتفرم: {format(r.estimatedPlatform)} · سهم مشتری: {format(r.estimatedTenant)} {r.currency??""}</p></article>)}</div>{!report.items.length&&<p>موردی برای نمایش نیست.</p>}{report.truncated&&<p>گزارش به ۲۰۰ کمپین محدود شده است.</p>}</>:<p role="alert">گزارش در دسترس نیست.</p>}</section>}</section>
}
