import {api,guid,type Session} from "../lib/session";
import Link from "next/link";
import {ThemeBuilder,PageBuilder,defaultTheme,type Theme,type PortalSettings,type PortalPage} from "./portal-builder";
const color=(v:unknown)=>typeof v==="string"&&/^#[a-fA-F0-9]{6}$/.test(v);
function safeTheme(v:Record<string,unknown>):Theme{return Object.fromEntries(Object.entries(defaultTheme).map(([k,d])=>[k,color(v[k])?v[k]:d])) as Theme}
function validPage(x:any):boolean{return x&&guid(x.id)&&typeof x.slug==="string"&&/^[a-zA-Z0-9-]{1,100}$/.test(x.slug)&&typeof x.title==="string"&&typeof x.published==="boolean"&&Array.isArray(x.layout)&&x.layout.length<=100&&x.layout.every((b:any)=>b&&typeof b==="object"&&!Array.isArray(b)&&["Hero","Catalog","Live","Text","Banner"].includes(b.type)&&Object.keys(b).every(k=>["type","title","text"].includes(k))&&(b.title===undefined||typeof b.title==="string"&&b.title.length<=200)&&(b.text===undefined||typeof b.text==="string"&&b.text.length<=2000))}
export async function PortalStudio({session,tenant,section,page,id}:{session:Session;tenant:string;section:string;page:number;id?:string}){
 if(!guid(tenant))return null;
 const root="/tenants/"+tenant+"/portal";
 let settings:PortalSettings|null=null,missing=false;
 try{const r=await api(root+"/","GET",undefined,session.access);
 if(r.status===404)missing=true;
 else if(r.ok){const x=await r.json();if(x&&typeof x.title==="string"&&typeof x.logoKey==="string"&&typeof x.seoDescription==="string"&&x.theme&&typeof x.theme==="object"&&!Array.isArray(x.theme)&&typeof x.rowVersion==="string"&&/^[A-Za-z0-9+/]{11}=$/.test(x.rowVersion))settings={title:x.title,logoKey:x.logoKey,seoDescription:x.seoDescription,theme:safeTheme(x.theme),rowVersion:x.rowVersion};}
 }catch{}
 if(section==="1")return settings?<ThemeBuilder key={tenant+settings.rowVersion} tenant={tenant} value={settings}/>:missing?<><p>پورتال یافت نشد؛ در صورت داشتن مجوز می‌توانید تنظیمات اولیه را ایجاد کنید.</p><ThemeBuilder key={tenant} tenant={tenant} value={{title:"",logoKey:"",seoDescription:"",theme:defaultTheme}}/></>:<p role="alert">تنظیمات دریافت نشد؛ ویرایش غیرفعال است.</p>;
 if(!settings)return <p role="alert">ابتدا تنظیمات معتبر پورتال را در بخش ظاهر ثبت کنید.</p>;
 let rows:PortalPage[]|null=null;
 try{const r=await api(root+"/pages?page="+page+"&size=25","GET",undefined,session.access);if(r.ok){const x=await r.json();if(x&&Array.isArray(x.items)&&x.items.length<=25&&x.items.every(validPage))rows=x.items;}}catch{}
 const selected=rows?.find(p=>p.id===id);
 return <section className="management-card"><h2>صفحات پورتال</h2>{rows?<><div className="studio-grid">{rows.map(p=><article className="tile" key={p.id}><h3>{p.title}</h3><p dir="ltr">/{p.slug}</p><p>{p.published?"منتشرشده":"پیش‌نویس"} · {p.layout.length} بخش</p><Link className="back" href={"?page="+page+"&id="+p.id}>ویرایش</Link></article>)}</div>{!rows.length&&<p>موردی برای نمایش نیست.</p>}<nav className="tenant-pagination" aria-label="صفحه‌بندی">{page>1&&<Link href={"?page="+(page-1)}>صفحه قبل</Link>}{rows.length===25&&page<1000&&<Link href={"?page="+(page+1)}>صفحه بعد</Link>}</nav><Link className="back" href={"?page="+page}>صفحه جدید</Link>{(!id||selected)&&<PageBuilder key={tenant+":"+(selected?.id??"new")+":"+JSON.stringify(selected??null)} value={selected} theme={settings.theme} brand={settings.title}/>}</>:<p role="alert">فهرست صفحات دریافت نشد یا دارای اجزای خارج از قرارداد ویرایشگر است؛ برای جلوگیری از حذف تنظیمات، ویرایش غیرفعال است.</p>}</section>;
}
