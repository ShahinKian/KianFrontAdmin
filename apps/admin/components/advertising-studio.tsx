import {api,guid,type Session} from "../lib/session";
import Link from "next/link";
import {centers} from "../lib/management";
import {AdvancedAdForm} from "./advertising-advanced";
import {CommercialAdForm} from "./advertising-commercial";
import {AdvertisingLiveReport} from "./advertising-live-report";
import {AdvertisingForm} from "./advertising-forms";
type Advertiser={id:string;name:string;industry:string;active:boolean;platformOwned:boolean};
type Campaign={id:string;name:string;advertiserId:string;ownerTenantId:string|null;active:boolean;approved:boolean;startUtc:string;endUtc:string;pricingModel:string;currency:string;unitPrice:number;budget:number};
type Category={id:string;name:string;parentId:string|null};
type Details={creatives:{id:string;name:string;mediaKind:string;durationSeconds:number;approved:boolean;active:boolean}[];targets:{id:string;centerId:string|null;categoryId:string|null;placement:string;excluded:boolean}[];creativesTruncated:boolean;targetsTruncated:boolean};
type Policy={mode:string;platformShare:number;midRollSeconds:number;minContentSeconds:number;maxAdSeconds:number;frequencyCap:number;enabled:boolean;preRoll:boolean;postRoll:boolean};
type Stats={issued:number;events:{type:string;count:number}[];billable:boolean};
const named=(x:any)=>x&&guid(x.id)&&typeof x.name==="string";
const nullableId=(x:unknown)=>x===null||guid(x);
const date=(x:unknown)=>typeof x==="string"&&Number.isFinite(Date.parse(x));
const count=(x:unknown)=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0;
const advertiser=(x:any)=>named(x)&&typeof x.industry==="string"&&typeof x.active==="boolean"&&typeof x.platformOwned==="boolean";
const campaign=(x:any)=>named(x)&&guid(x.advertiserId)&&nullableId(x.ownerTenantId)&&typeof x.active==="boolean"&&typeof x.approved==="boolean"&&date(x.startUtc)&&date(x.endUtc)&&typeof x.pricingModel==="string"&&typeof x.currency==="string"&&typeof x.unitPrice==="number"&&Number.isFinite(x.unitPrice)&&typeof x.budget==="number"&&Number.isFinite(x.budget);
async function read<T>(s:Session,path:string,valid:(x:any)=>boolean):Promise<T|null>{try{const r=await api(path,"GET",undefined,s.access);if(!r.ok)return null;const x=await r.json();return valid(x)?x:null}catch{return null}}
function Pager({page,count:total,max=1000}:{page:number;count:number;max?:number}){return <nav className="tenant-pagination" aria-label="صفحه‌بندی">{page>1&&<Link href={"?page="+(page-1)}>صفحه قبل</Link>}{total===25&&page<max&&<Link href={"?page="+(page+1)}>صفحه بعد</Link>}</nav>}
export async function AdvertisingStudio({session,tenant,admin,section,page,id}:{session:Session;tenant:string;admin:boolean;section:string;page:number;id?:string}){
 if(!guid(tenant))return null;
 const base="/tenants/"+tenant+"/advertising";
 const p=Math.min(1000,page),query="?page="+p+"&size=25";
 if(section==="6")return <AdvertisingLiveReport session={session} tenant={tenant} page={p} id={id}/>;
 if(section==="5"){
 const [ad,cat,centerList]=await Promise.all([read<{items:Advertiser[]}>(session,base+"/advertisers?page=1&size=100",x=>x&&Array.isArray(x.items)&&x.items.length<=100&&x.items.every(advertiser)),read<{items:Category[]}>(session,base+"/categories?page=1&size=100",x=>x&&Array.isArray(x.items)&&x.items.length<=100&&x.items.every((c:any)=>named(c)&&nullableId(c.parentId))),centers(session,tenant,1)]);
 return <section className="management-card"><h2>قراردادها و سفارش تولید</h2><p className="management-hint">قرارداد مالی از جزئیات کمپین ثبت می‌شود. در این بخش ثبت سفارش و انحصار امکان‌پذیر است؛ API فهرست قراردادها و سفارش‌ها هنوز ارائه نشده است.</p>{ad?<><h2>سفارش تولید آگهی</h2><CommercialAdForm kind="production" advertisers={ad.items.filter(a=>a.active)}/>{admin&&cat&&<><h2>تعریف انحصار تبلیغاتی</h2><p>انتخاب از ۲۵ مرکز و ۱۰۰ دسته و آگهی‌دهنده نخست.</p><CommercialAdForm kind="exclusive" advertisers={ad.items.filter(a=>a.active)} centers={centerList.map(c=>({id:c.publicId,name:c.name}))} categories={cat.items}/></>}{admin&&!cat&&<p role="alert">دسته‌ها دریافت نشدند.</p>}</>:<p role="alert">آگهی‌دهندگان دریافت نشدند.</p>}</section>;
 }
 if(section==="4"){
 const list=await centers(session,tenant,p);
 const chosen=list.find(x=>x.publicId===id);
 let policy:Policy|null=null,available=false;
 if(chosen){try{const r=await api(base+"/centers/"+chosen.publicId+"/policy","GET",undefined,session.access);if(r.status===204){available=true}else if(r.ok){const x=await r.json();if(x===null){available=true}else if(x&&["PlatformExclusive","TenantExclusive","Shared","PlatformPriority","TenantPriority","AdFree"].includes(x.mode)&&["platformShare","midRollSeconds","minContentSeconds","maxAdSeconds","frequencyCap"].every(k=>count(x[k]))&&["enabled","preRoll","postRoll"].every(k=>typeof x[k]==="boolean")){policy=x;available=true}}}catch{}}
 return <section className="management-card"><h2>سیاست تبلیغات مراکز رسانه‌ای</h2><div className="permission-grid">{list.map(c=><Link className="permission-tile" key={c.publicId} href={"?page="+p+"&id="+c.publicId}>{c.name}</Link>)}</div><Pager page={p} count={list.length}/>{chosen&&<section className="management-card"><h2>{chosen.name}</h2>{available?<>{policy?<p>{policy.mode} · {policy.enabled?"فعال":"غیرفعال"} · فاصله: {policy.midRollSeconds} ثانیه</p>:<p>سیاست ثبت نشده است.</p>}{admin?<AdvancedAdForm key={chosen.publicId+JSON.stringify(policy)} kind="policy" tenant={tenant} id={chosen.publicId} policy={policy??undefined}/>:<p>ویرایش فقط برای مدیر پلتفرم مجاز است.</p>}</>:<p role="alert">سیاست دریافت نشد؛ برای جلوگیری از جایگزینی ناخواسته، ویرایش غیرفعال است.</p>}</section>}</section>;
 }
 if(section==="2"){
 const data=await read<{items:Advertiser[]}>(session,base+"/advertisers"+query,x=>x&&Array.isArray(x.items)&&x.items.length<=25&&x.items.every(advertiser));
 return <section className="management-card"><h2>آگهی‌دهندگان</h2>{data?<><div className="studio-grid">{data.items.map(a=><article className="tile" key={a.id}><h2>{a.name}</h2><p>{a.industry}</p><p>{a.platformOwned?"مالکیت پلتفرم":"مالکیت مشتری"}</p><p>{a.active?"فعال":"غیرفعال"}</p></article>)}</div>{!data.items.length&&<p>موردی برای نمایش نیست.</p>}<Pager page={p} count={data.items.length}/></>:<p role="alert">دریافت آگهی‌دهندگان ممکن نیست.</p>}<h2 className="mt-6">ثبت آگهی‌دهنده</h2><AdvertisingForm kind="advertiser" admin={admin}/></section>;
 }
 if(section==="3"){
 const data=await read<{items:Category[]}>(session,base+"/categories"+query,x=>x&&Array.isArray(x.items)&&x.items.length<=25&&x.items.every((c:any)=>named(c)&&nullableId(c.parentId)));
 return <section className="management-card"><h2>دسته‌بندی موضوعی تبلیغات</h2>{data?<><div className="studio-grid">{data.items.map(c=><article className="tile" key={c.id}><h2>{c.name}</h2><small dir="ltr" className="break-all">{c.id}</small><p>والد: <span dir="ltr" className="break-all">{c.parentId??"—"}</span></p></article>)}</div>{!data.items.length&&<p>موردی برای نمایش نیست.</p>}<Pager page={p} count={data.items.length}/></>:<p role="alert">دریافت دسته‌بندی ممکن نیست.</p>}{admin&&<><h2 className="mt-6">افزودن دسته</h2><AdvertisingForm kind="category"/></>}</section>;
 }
 const [rows,advertisers]=await Promise.all([
 read<Campaign[]>(session,base+"/campaigns?page="+page+"&size=25",x=>Array.isArray(x)&&x.length<=25&&x.every(campaign)),
 read<{items:Advertiser[]}>(session,base+"/advertisers?page=1&size=100",x=>x&&Array.isArray(x.items)&&x.items.length<=100&&x.items.every(advertiser))
 ]);
 const selected=rows?.find(x=>x.id===id);
 const [targetCenters,targetCategories]=selected?await Promise.all([centers(session,tenant,1),read<{items:Category[]}>(session,base+"/categories?page=1&size=100",x=>x&&Array.isArray(x.items)&&x.items.length<=100&&x.items.every((c:any)=>named(c)&&nullableId(c.parentId)))]):[[],null];
 const [detail,stats]=selected?await Promise.all([
 read<Details>(session,base+"/campaigns/"+selected.id+"/details",x=>x&&x.campaign?.id===selected.id&&Array.isArray(x.creatives)&&x.creatives.length<=100&&x.creatives.every((c:any)=>named(c)&&typeof c.mediaKind==="string"&&count(c.durationSeconds)&&typeof c.approved==="boolean"&&typeof c.active==="boolean")&&Array.isArray(x.targets)&&x.targets.length<=100&&x.targets.every((t:any)=>t&&guid(t.id)&&nullableId(t.centerId)&&nullableId(t.categoryId)&&typeof t.placement==="string"&&typeof t.excluded==="boolean")&&typeof x.creativesTruncated==="boolean"&&typeof x.targetsTruncated==="boolean"),
 read<Stats>(session,base+"/campaigns/"+selected.id+"/statistics",x=>x&&count(x.issued)&&typeof x.billable==="boolean"&&Array.isArray(x.events)&&x.events.every((e:any)=>e&&typeof e.type==="string"&&count(e.count)))
 ]):[null,null];
 return <section className="management-card"><h2>کمپین‌های تبلیغاتی</h2>{rows?<><div className="studio-grid">{rows.map(c=><article className="tile" key={c.id}><h2>{c.name}</h2><p>{c.active?"فعال":"غیرفعال"} · {c.approved?"تأییدشده":"در انتظار تأیید"}</p><p>{c.ownerTenantId===null?"مالکیت پلتفرم":"مالکیت مشتری"}</p><p>{c.pricingModel} · {c.currency}</p><Link className="back" href={"?page="+page+"&id="+c.id}>جزئیات کمپین</Link></article>)}</div>{!rows.length&&<p>موردی برای نمایش نیست.</p>}<Pager page={page} count={rows.length} max={100000}/></>:<p role="alert">دریافت کمپین‌ها ممکن نیست.</p>}
 <h2 className="mt-6">ایجاد کمپین</h2><p className="management-hint">انتخاب از حداکثر ۱۰۰ آگهی‌دهنده نخست.</p>{advertisers?<AdvertisingForm kind="campaign" advertisers={advertisers.items.filter(a=>a.active)}/>:<p role="alert">آگهی‌دهندگان دریافت نشدند.</p>}
 {selected&&<section className="management-card"><h2>{selected.name}</h2><p>بازه UTC: <span dir="ltr">{selected.startUtc} — {selected.endUtc}</span></p><p>بودجه: {selected.budget.toLocaleString("fa-IR")} {selected.currency} · قیمت واحد: {selected.unitPrice.toLocaleString("fa-IR")} {selected.currency}</p>
 {admin&&!selected.approved&&<AdvertisingForm key={selected.id+"approve"} kind="approve" id={selected.id}/>}
 {selected.active&&selected.ownerTenantId===tenant&&<AdvertisingForm key={selected.id+"deactivate"} kind="deactivate" id={selected.id}/>}
 {admin&&<><h2 className="mt-6">ثبت پیش‌نویس قرارداد مالی</h2><CommercialAdForm key={selected.id+"contract"} kind="contract" campaign={selected}/></>}<h2 className="mt-6">گزارش ۳۰ روز اخیر</h2>{stats?<><p>تعداد تصمیم‌های صادرشده: {stats.issued.toLocaleString("fa-IR")}</p>{stats.events.map(e=><p key={e.type}>{e.type}: {e.count.toLocaleString("fa-IR")}</p>)}<p>این آمار معادل صورتحساب یا نمایش تأییدشده نیست.</p></>:<p role="alert">آمار در دسترس نیست.</p>}
 <h2 className="mt-6">افزودن آگهی</h2><AdvancedAdForm key={selected.id+"creative"} kind="creative" tenant={tenant} id={selected.id}/><h2 className="mt-6">هدف‌گیری جدید</h2>{targetCategories?<><p>۲۵ مرکز و ۱۰۰ دسته نخست قابل انتخاب هستند.</p><AdvancedAdForm key={selected.id+"target"} kind="target" tenant={tenant} id={selected.id} centers={targetCenters.map(c=>({id:c.publicId,name:c.name}))} categories={targetCategories.items}/></>:<p role="alert">دسته‌ها دریافت نشدند.</p>}<h2 className="mt-6">آگهی‌ها و هدف‌گیری</h2>{detail?<><div className="studio-grid">{detail.creatives.map(c=><article className="tile" key={c.id}><h2>{c.name}</h2><p>{c.mediaKind} · {c.durationSeconds} ثانیه</p><p>{c.approved?"تأییدشده":"تأیید نشده"} · {c.active?"فعال":"غیرفعال"}</p>{admin&&!c.approved&&<AdvancedAdForm kind="approveCreative" tenant={tenant} id={c.id}/>}{c.active&&selected.ownerTenantId===tenant&&<AdvancedAdForm kind="deactivateCreative" tenant={tenant} id={c.id}/>}</article>)}</div>{detail.creativesTruncated&&<p>فهرست آگهی‌ها محدود شده است.</p>}{detail.targets.map(t=><p key={t.id}>{t.placement} · {t.excluded?"استثنا":"شامل"} · <span dir="ltr">{t.centerId??"All centers"} / {t.categoryId??"All categories"}</span></p>)}{detail.targetsTruncated&&<p>فهرست هدف‌گیری محدود شده است.</p>}</>:<p role="alert">جزئیات در دسترس نیست.</p>}</section>}</section>
}
