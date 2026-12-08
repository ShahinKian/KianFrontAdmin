import {api,guid,type Session} from "../lib/session";
import {centers} from "../lib/management";
import Link from "next/link";
import {CatalogForm} from "./learning-catalog-form";
const named=(x:any)=>x&&guid(x.id)&&typeof x.title==="string";
const version=(x:unknown)=>typeof x==="string"&&/^[A-Za-z0-9+/]{11}=$/.test(x);
async function read<T>(s:Session,path:string,valid:(x:any)=>boolean):Promise<T|null>{try{const r=await api(path,"GET",undefined,s.access);if(!r.ok)return null;const x=await r.json();return valid(x)?x:null}catch{return null}}
type Path={id:string;title:string;culture:string;published:boolean;rowVersion:string};
type PathDetail=Path&{courses:{id:string;title:string;position:number}[]};
type Translation={culture:string;title:string;description:string;rowVersion:string};
type Offer={currency:string;amount:number;accessDays:number;rowVersion:string};
type Order={id:string;courseId:string;userId:number;amount:number;currency:string;expiresUtc:string};
type Report={from:string;to:string;items:{currency:string;fulfilled:number;free:number;recordedGross:number}[]};
const money=(x:unknown)=>typeof x==="number"&&Number.isFinite(x)&&x>=0;
const count=(x:unknown)=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0;
const currency=(x:unknown)=>typeof x==="string"&&/^[A-Z]{3}$/.test(x);
const date=(x:unknown)=>typeof x==="string"&&Number.isFinite(Date.parse(x));
const pathValid=(x:any)=>named(x)&&typeof x.culture==="string"&&typeof x.published==="boolean"&&version(x.rowVersion);
function Pager({page,total,href,param}:{page:number;total:number;href:string;param:string}){return <nav className="tenant-pagination" aria-label="صفحه‌بندی">{page>1&&<Link href={href+param+"="+(page-1)}>صفحه قبل</Link>}{total===25&&page<1000&&<Link href={href+param+"="+(page+1)}>صفحه بعد</Link>}</nav>}
export async function CourseCatalogPanel({session,tenant,course,status}:{session:Session;tenant:string;course:string;status:string}){
 if(!guid(tenant)||!guid(course))return null;
 const base="/tenants/"+tenant+"/learning/courses/"+course;
 if(status==="Draft"){
 const rows=await read<Translation[]>(session,base+"/translations",x=>Array.isArray(x)&&x.length<=32&&x.every(t=>t&&t.courseId===course&&t.tenantId===tenant&&typeof t.culture==="string"&&typeof t.title==="string"&&typeof t.description==="string"&&version(t.rowVersion)));
 return <section className="management-card"><h2>ترجمه‌های دوره</h2>{rows?<><div className="studio-grid">{rows.map(t=><article className="tile" key={t.culture}><h3>{t.culture}</h3><CatalogForm key={t.rowVersion} operation="translation" course={course} version={t.rowVersion} initial={t}/></article>)}</div><h3>ترجمه جدید</h3><CatalogForm operation="translation" course={course}/></>:<p role="alert">ترجمه‌ها دریافت نشدند.</p>}</section>;
 }
 if(status!=="Published")return null;
 const rows=await read<Offer[]>(session,base+"/offers",x=>Array.isArray(x)&&x.length<=32&&x.every(t=>t&&currency(t.currency)&&money(t.amount)&&count(t.accessDays)&&t.accessDays>=1&&t.accessDays<=366&&version(t.rowVersion)));
 return <section className="management-card"><h2>قیمت و دسترسی دوره</h2>{rows?<><div className="studio-grid">{rows.map(t=><article className="tile" key={t.currency}><h3>{t.currency} · {t.amount===0?"رایگان":t.amount.toLocaleString("fa-IR")}</h3><CatalogForm key={t.rowVersion} operation="offer" course={course} version={t.rowVersion} initial={t}/></article>)}</div><h3>پیشنهاد ارزی جدید</h3><CatalogForm operation="offer" course={course}/></>:<p role="alert">پیشنهادها دریافت نشدند.</p>}<p className="management-hint">پیشنهادهای غیرفعال در API فهرست نمی‌شوند؛ فعال‌سازی مجدد به نسخه معتبر نیاز دارد.</p></section>;
}
export async function LearningCatalog({session,tenant,admin,section,page,center,id,cp}:{session:Session;tenant:string;admin:boolean;section:string;page:number;center?:string;id?:string;cp:number}){
 if(!guid(tenant))return null;
 const list=await centers(session,tenant,page),selected=list.find(c=>c.publicId===center);
 const root="/tenants/"+tenant+"/learning",base=root+"/centers/"+selected?.publicId,href="?page="+page+"&center="+selected?.publicId;
 let body:React.ReactNode=null;
 if(selected&&section==="4"){
 const [rows,courses]=await Promise.all([read<Path[]>(session,base+"/paths?page="+cp+"&size=25",x=>Array.isArray(x)&&x.length<=25&&x.every(p=>pathValid(p)&&p.centerId===selected.publicId&&p.tenantId===tenant)),read<{id:string;title:string;status:string}[]>(session,base+"/courses?page=1&size=100",x=>Array.isArray(x)&&x.length<=100&&x.every(c=>named(c)&&typeof c.status==="string"))]);
 const chosen=rows?.find(p=>p.id===id);
 const detail=chosen?await read<PathDetail>(session,root+"/paths/"+chosen.id,x=>pathValid(x)&&x.id===chosen.id&&Array.isArray(x.courses)&&x.courses.length<=100&&x.courses.every((c:any)=>named(c)&&Number.isInteger(c.position))):null;
 body=<><h2>مسیرهای یادگیری</h2>{rows?<><div className="studio-grid">{rows.map(p=><article className="tile" key={p.id}><h3>{p.title}</h3><p>{p.culture} · {p.published?"منتشر شده":"پیش‌نویس"}</p><Link className="back" href={href+"&cp="+cp+"&id="+p.id}>جزئیات</Link></article>)}</div>{!rows.length&&<p>موردی برای نمایش نیست.</p>}<Pager page={cp} total={rows.length} href={href} param="&cp"/><h3>ایجاد مسیر</h3><CatalogForm key={selected.publicId} operation="pathCreate" center={selected.publicId}/></>:<p role="alert">مسیرها دریافت نشدند.</p>}{chosen&&(detail?<section className="management-card"><h2>{detail.title}</h2>{detail.courses.map(c=><p key={c.id}>{c.position}. {c.title}</p>)}{!detail.published&&<>{courses?<><p>انتخاب از ۱۰۰ دوره نخست مرکز.</p><CatalogForm key={detail.id+"add"} operation="pathAdd" pathId={detail.id} choices={courses.filter(c=>c.status==="Published")}/></>:<p>دوره‌ها دریافت نشدند.</p>}{detail.courses.length>0&&<CatalogForm key={detail.rowVersion} operation="pathPublish" pathId={detail.id} version={detail.rowVersion}/>}</>}</section>:<p role="alert">جزئیات مسیر دریافت نشد.</p>)}</>;
 }else if(selected&&section==="5"){
 const [orders,report]=await Promise.all([read<Order[]>(session,base+"/pending-orders?page="+cp+"&size=25",x=>Array.isArray(x)&&x.length<=25&&x.every(o=>o&&guid(o.id)&&guid(o.courseId)&&count(o.userId)&&money(o.amount)&&currency(o.currency)&&date(o.expiresUtc))),read<Report>(session,base+"/commerce-report",x=>x&&date(x.from)&&date(x.to)&&Array.isArray(x.items)&&x.items.every((r:any)=>r&&currency(r.currency)&&count(r.fulfilled)&&count(r.free)&&money(r.recordedGross)))]);
 body=<><h2>گزارش فروش دوره‌ها</h2><p>مبالغ ثبت‌شده، تأیید بانکی یا تسویه محسوب نمی‌شوند.</p>{report?<><p dir="ltr">{report.from} — {report.to}</p><div className="studio-grid">{report.items.map(r=><article className="tile" key={r.currency}><h3>{r.currency}</h3><p>سفارش تکمیل‌شده: {r.fulfilled}</p><p>رایگان: {r.free}</p><p>مبلغ ثبت‌شده: {r.recordedGross.toLocaleString("fa-IR")}</p></article>)}</div></>:<p role="alert">گزارش دریافت نشد.</p>}<h2>سفارش‌های در انتظار</h2>{orders?<><div className="studio-grid">{orders.map(o=><article className="tile" key={o.id}><h3>حساب {o.userId}</h3><p dir="ltr" className="break-all">{o.id}</p><p>{o.amount.toLocaleString("fa-IR")} {o.currency}</p><p dir="ltr">{o.expiresUtc}</p>{admin&&o.amount>0&&<CatalogForm operation="confirm" order={o.id} initial={o}/>}</article>)}</div>{!orders.length&&<p>موردی برای نمایش نیست.</p>}<Pager page={cp} total={orders.length} href={href} param="&cp"/></>:<p role="alert">سفارش‌ها دریافت نشدند.</p>}</>;
 }
 return <section className="management-card"><h2>{section==="4"?"مدیریت مسیرهای یادگیری":"فروش و سفارش‌های آموزش"}</h2><div className="permission-grid">{list.map(c=><Link className="permission-tile" key={c.publicId} href={"?page="+page+"&center="+c.publicId}>{c.name}</Link>)}</div><Pager page={page} total={list.length} href="?" param="page"/>{selected&&<section className="management-card"><h2>{selected.name}</h2>{body}</section>}</section>
}
