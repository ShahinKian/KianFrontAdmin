import {api,guid,type Session} from "../lib/session";
import {centers} from "../lib/management";
import Link from "next/link";
import {LearningForm} from "./learning-forms";
type Course={id:string;title:string;status:string;culture:string};
type Module={id:string;title:string;position:number};
type Lesson=Module&{moduleId:string;kind:string;contentId:string|null};
type Detail={id:string;centerId:string;title:string;description:string;status:string;rowVersion:string;modules:Module[];lessons:Lesson[];instructors:{displayName:string;role:string}[];prerequisites:string[]};
const named=(x:any)=>x&&guid(x.id)&&typeof x.title==="string";
const status=(v:unknown)=>["Draft","Published","Archived"].includes(String(v));
const positioned=(x:any)=>named(x)&&Number.isInteger(x.position)&&x.position>=1&&x.position<=1000;
async function read<T>(s:Session,path:string,valid:(x:any)=>boolean):Promise<T|null>{try{const r=await api(path,"GET",undefined,s.access);if(!r.ok)return null;const x=await r.json();return valid(x)?x:null}catch{return null}}
const labels:Record<string,string>={Draft:"پیش‌نویس",Published:"منتشرشده",Archived:"بایگانی‌شده",Audio:"صوتی",Video:"تصویری",Offline:"آفلاین / حضوری"};
export async function LearningStudio({session,tenant,page,center,course,cp}:{session:Session;tenant:string;page:number;center?:string;course?:string;cp:number}){
 if(!guid(tenant))return null;
 const list=await centers(session,tenant,page),selected=list.find(c=>c.publicId===center);
 const base="/tenants/"+tenant+"/learning";
 const rows=selected?await read<Course[]>(session,base+"/centers/"+selected.publicId+"/courses?page="+cp+"&size=25",x=>Array.isArray(x)&&x.length<=25&&x.every(c=>named(c)&&status(c.status)&&typeof c.culture==="string")):null;
 const chosen=rows?.find(c=>c.id===course);
 const detail=chosen?await read<Detail>(session,base+"/courses/"+chosen.id,x=>x&&x.id===chosen.id&&x.centerId===selected?.publicId&&typeof x.title==="string"&&typeof x.description==="string"&&status(x.status)&&typeof x.rowVersion==="string"&&Array.isArray(x.modules)&&x.modules.length<=100&&x.modules.every(positioned)&&Array.isArray(x.lessons)&&x.lessons.length<=1000&&x.lessons.every((l:any)=>positioned(l)&&guid(l.moduleId)&&["Audio","Video","Offline"].includes(l.kind)&&(l.contentId===null||guid(l.contentId)))&&Array.isArray(x.instructors)&&x.instructors.length<=50&&x.instructors.every((i:any)=>i&&typeof i.displayName==="string"&&typeof i.role==="string")&&Array.isArray(x.prerequisites)&&x.prerequisites.length<=20&&x.prerequisites.every(guid)):null;
 const href="?page="+page+"&center="+selected?.publicId;
 return <section className="management-card"><h2>مدیریت دوره‌های آموزشی</h2><div className="permission-grid">{list.map(c=><Link className="permission-tile" key={c.publicId} aria-current={c.publicId===center?"page":undefined} href={"?page="+page+"&center="+c.publicId}>{c.name}</Link>)}</div>{!list.length&&<p>مرکز رسانه‌ای برای نمایش وجود ندارد.</p>}<nav className="tenant-pagination" aria-label="صفحه‌بندی مراکز">{page>1&&<Link href={"?page="+(page-1)}>صفحه قبل</Link>}{list.length===25&&page<1000&&<Link href={"?page="+(page+1)}>صفحه بعد</Link>}</nav>
 {selected&&<section className="management-card"><h2>{selected.name}</h2>{rows?<><div className="studio-grid">{rows.map(c=><article className="tile" key={c.id}><h2>{c.title}</h2><p>{labels[c.status]} · {c.culture}</p><Link className="back" href={href+"&cp="+cp+"&id="+c.id}>مدیریت دوره</Link></article>)}</div>{!rows.length&&<p>موردی برای نمایش نیست.</p>}<nav className="tenant-pagination" aria-label="صفحه‌بندی دوره‌ها">{cp>1&&<Link href={href+"&cp="+(cp-1)}>صفحه قبل</Link>}{rows.length===25&&cp<1000&&<Link href={href+"&cp="+(cp+1)}>صفحه بعد</Link>}</nav><h2>ایجاد دوره</h2><LearningForm key={selected.publicId} kind="course" center={selected.publicId}/></>:<p role="alert">دریافت دوره‌ها ممکن نیست.</p>}</section>}
 {chosen&&(detail?<section className="management-card"><h2>{detail.title}</h2><p>{detail.description}</p><p>{labels[detail.status]}</p><div className="management-summary"><article className="management-tile"><span>فصل‌ها</span><strong>{detail.modules.length}</strong></article><article className="management-tile"><span>درس‌ها</span><strong>{detail.lessons.length}</strong></article><article className="management-tile"><span>مدرسین</span><strong>{detail.instructors.length}</strong></article></div>
 {detail.status==="Draft"&&<><h2>افزودن فصل</h2><LearningForm key={detail.id+"module"} kind="module" course={detail.id}/></>}
 <h2>ساختار دوره</h2>{detail.modules.map(m=><section className="management-card" key={m.id}><h3>{m.position}. {m.title}</h3><div className="studio-grid">{detail.lessons.filter(l=>l.moduleId===m.id).map(l=><article className="tile" key={l.id}><h3>{l.position}. {l.title}</h3><p>{labels[l.kind]}</p>{l.contentId&&<small className="break-all" dir="ltr">{l.contentId}</small>}</article>)}</div>{detail.status==="Draft"&&<details><summary>افزودن درس</summary><LearningForm kind="lesson" course={detail.id} module={m.id}/></details>}</section>)}
 <h2>مدرسین و پیش‌نیازها</h2>{detail.instructors.map((i,n)=><p key={n}>{i.displayName} · {i.role}</p>)}{detail.prerequisites.map(id=><p dir="ltr" key={id}>{id}</p>)}{!detail.instructors.length&&!detail.prerequisites.length&&<p>موردی برای نمایش نیست.</p>}
 {detail.status==="Draft"&&detail.lessons.length>0&&<LearningForm key={detail.id+detail.rowVersion} kind="status" course={detail.id} status="Published" version={detail.rowVersion}/>}
 {detail.status==="Published"&&<LearningForm key={detail.id+detail.rowVersion} kind="status" course={detail.id} status="Archived" version={detail.rowVersion}/>}</section>:<p role="alert">جزئیات دوره دریافت نشد.</p>)}</section>
}
