import {api,guid,type Session} from "../lib/session";
import {centers} from "../lib/management";
import Link from "next/link";
import {ClassroomForm} from "./classroom-form";
type Course={id:string;title:string;status:string};
type Class={id:string;title:string;culture:string;mode:string;venue:string|null;startsUtc:string;endsUtc:string;capacity:number;status:string;rowVersion:string};
type Seat={userId:number;reservedUtc:string;present:boolean|null};
type Participant={userId:number;firstGrantUtc:string;lastGrantUtc:string;handRaised:boolean;revokedUtc:string|null};
type Capture={id:string;state:string;updatedUtc:string;requiresStartReconciliation:boolean;providerCompletionReported:boolean};
const date=(v:unknown)=>typeof v==="string"&&Number.isFinite(Date.parse(v));
const actor=(v:unknown)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>0;
async function read<T>(s:Session,path:string,valid:(x:any)=>boolean):Promise<T|null>{try{const r=await api(path,"GET",undefined,s.access);if(!r.ok)return null;const x=await r.json();return valid(x)?x:null}catch{return null}}
function Pager({page,total,href,param}:{page:number;total:number;href:string;param:string}){return <nav className="tenant-pagination" aria-label="صفحه‌بندی">{page>1&&<Link href={href+param+"="+(page-1)}>صفحه قبل</Link>}{total===25&&page<1000&&<Link href={href+param+"="+(page+1)}>صفحه بعد</Link>}</nav>}
export async function ClassroomStudio({session,tenant,page,center,course,cp,selectedId,sp,rp,pp}:{session:Session;tenant:string;page:number;center?:string;course?:string;cp:number;selectedId?:string;sp:number;rp:number;pp:number}){
 if(!guid(tenant))return null;
 const list=await centers(session,tenant,page),selected=list.find(c=>c.publicId===center);
 const root="/tenants/"+tenant+"/learning",href="?page="+page+"&center="+selected?.publicId;
 const courses=selected?await read<Course[]>(session,root+"/centers/"+selected.publicId+"/courses?page="+cp+"&size=25",x=>Array.isArray(x)&&x.length<=25&&x.every(c=>c&&guid(c.id)&&typeof c.title==="string"&&typeof c.status==="string")):null;
 const chosen=courses?.find(c=>c.id===course&&c.status==="Published");
 const courseHref=href+"&cp="+cp+"&id="+chosen?.id,base=root+"/courses/"+chosen?.id+"/sessions";
 const rows=chosen?await read<Class[]>(session,base+"?page="+sp+"&size=25",x=>Array.isArray(x)&&x.length<=25&&x.every(c=>c&&guid(c.id)&&typeof c.title==="string"&&typeof c.culture==="string"&&["Online","Physical","Hybrid"].includes(c.mode)&&(c.venue===null||typeof c.venue==="string")&&date(c.startsUtc)&&date(c.endsUtc)&&Number.isInteger(c.capacity)&&c.capacity>=1&&c.capacity<=1000&&["Scheduled","Completed","Cancelled"].includes(c.status)&&typeof c.rowVersion==="string")):null;
 const selectedClass=rows?.find(c=>c.id===selectedId);
 const classHref=courseHref+"&sp="+sp+"&sid="+selectedClass?.id;
 const detailBase=base+"/"+selectedClass?.id;
 const [roster,people,capture]=selectedClass?await Promise.all([
 read<Seat[]>(session,detailBase+"/attendance?page="+rp+"&size=25",x=>Array.isArray(x)&&x.length<=25&&x.every(s=>s&&actor(s.userId)&&date(s.reservedUtc)&&(s.present===null||typeof s.present==="boolean"))),
 read<{items:Participant[]}>(session,detailBase+"/interactive/participants?page="+pp+"&size=25",x=>x&&Array.isArray(x.items)&&x.items.length<=25&&x.items.every((p:any)=>p&&actor(p.userId)&&date(p.firstGrantUtc)&&date(p.lastGrantUtc)&&typeof p.handRaised==="boolean"&&(p.revokedUtc===null||date(p.revokedUtc)))),
 read<Capture>(session,detailBase+"/interactive/capture",x=>x&&guid(x.id)&&typeof x.state==="string"&&date(x.updatedUtc)&&typeof x.requiresStartReconciliation==="boolean"&&typeof x.providerCompletionReported==="boolean")
 ]):[null,null,null];
 const labels:Record<string,string>={Online:"آنلاین",Physical:"حضوری",Hybrid:"ترکیبی",Scheduled:"برنامه‌ریزی‌شده",Completed:"پایان‌یافته",Cancelled:"لغوشده"};
 const now=Date.now();
 return <section className="management-card"><h2>مدیریت کلاس‌های آموزشی</h2><div className="permission-grid">{list.map(c=><Link className="permission-tile" key={c.publicId} href={"?page="+page+"&center="+c.publicId}>{c.name}</Link>)}</div><Pager page={page} total={list.length} href="?" param="page"/>
 {selected&&<section className="management-card"><h2>{selected.name} — دوره‌های منتشرشده</h2>{courses?<><div className="studio-grid">{courses.filter(c=>c.status==="Published").map(c=><Link className="tile" key={c.id} href={href+"&cp="+cp+"&id="+c.id}>{c.title}</Link>)}</div><Pager page={cp} total={courses.length} href={href} param="&cp"/></>:<p role="alert">دوره‌ها دریافت نشدند.</p>}</section>}
 {chosen&&<section className="management-card"><h2>{chosen.title}</h2><ClassroomForm key={chosen.id} operation="create" course={chosen.id}/>{rows?<><div className="studio-grid">{rows.map(c=><article className="tile" key={c.id}><h3>{c.title}</h3><p>{labels[c.mode]} · {labels[c.status]}</p><p>ظرفیت: {c.capacity}</p><p dir="ltr">{c.startsUtc} — {c.endsUtc}</p><Link className="back" href={courseHref+"&sp="+sp+"&sid="+c.id}>مدیریت جلسه</Link></article>)}</div>{!rows.length&&<p>موردی برای نمایش نیست.</p>}<Pager page={sp} total={rows.length} href={courseHref} param="&sp"/></>:<p role="alert">جلسات دریافت نشدند.</p>}</section>}
 {chosen&&selectedClass&&<section className="management-card"><h2>{selectedClass.title}</h2><p>{labels[selectedClass.mode]} · {labels[selectedClass.status]} · {selectedClass.venue??"—"}</p><p>زمان‌ها UTC هستند.</p>
 {selectedClass.status==="Scheduled"&&Date.parse(selectedClass.startsUtc)>now&&<ClassroomForm key={selectedClass.rowVersion} operation="status" course={chosen.id} session={selectedClass.id} status="Cancelled" version={selectedClass.rowVersion}/>}
 {selectedClass.status==="Scheduled"&&Date.parse(selectedClass.endsUtc)<=now&&<ClassroomForm key={selectedClass.rowVersion} operation="status" course={chosen.id} session={selectedClass.id} status="Completed" version={selectedClass.rowVersion}/>}
 {selectedClass.mode!=="Physical"&&selectedClass.status==="Scheduled"&&Date.parse(selectedClass.startsUtc)>now&&<><h3>کانال خصوصی و سیاست تعامل</h3><ClassroomForm operation="link" course={chosen.id} session={selectedClass.id}/><ClassroomForm operation="policy" course={chosen.id} session={selectedClass.id}/></>}
 <h3>فهرست رزرو و حضور و غیاب</h3>{roster?<><div className="studio-grid">{roster.map(s=><article className="tile" key={s.userId}><h3>حساب {s.userId}</h3><p>{s.present===null?"ثبت نشده":s.present?"حاضر":"غایب"}</p><p dir="ltr">{s.reservedUtc}</p>{selectedClass.status!=="Cancelled"&&Date.parse(selectedClass.startsUtc)<=now&&Date.parse(selectedClass.endsUtc)>=now-30*86400000&&<ClassroomForm operation="attendance" course={chosen.id} session={selectedClass.id} actor={s.userId}/>}</article>)}</div><Pager page={rp} total={roster.length} href={classHref+"&pp="+pp} param="&rp"/></>:<p role="alert">فهرست رزرو دریافت نشد.</p>}
 {selectedClass.mode!=="Physical"&&<><h3>شرکت‌کنندگان تعاملی</h3><p>صدور مجوز ورود به معنی اتصال واقعی نیست.</p>{people?<><div className="studio-grid">{people.items.map(p=><article className="tile" key={p.userId}><h3>حساب {p.userId}</h3><p>{p.handRaised?"دست بلند کرده":"بدون درخواست صحبت"} · {p.revokedUtc?"مجوز لغوشده":"مجوز لغو نشده"}</p><p dir="ltr">{p.lastGrantUtc}</p><ClassroomForm operation="remove" course={chosen.id} session={selectedClass.id} actor={p.userId}/>{!p.revokedUtc&&<ClassroomForm operation="revoke" course={chosen.id} session={selectedClass.id} actor={p.userId}/>}</article>)}</div><Pager page={pp} total={people.items.length} href={classHref+"&rp="+rp} param="&pp"/></>:<p>اطلاعات تعامل در دسترس نیست.</p>}<ClassroomForm operation="close" course={chosen.id} session={selectedClass.id}/>
 <h3>ضبط جلسه</h3>{capture?<><p>{capture.state} · {capture.providerCompletionReported?"پایان توسط سرویس گزارش شده":"پایان تأیید نشده"}</p>{capture.requiresStartReconciliation&&<p role="alert">نیازمند تطبیق وضعیت شروع ضبط؛ درخواست مجدد ارسال نکنید.</p>}{["Accepted","StopUncertain"].includes(capture.state)&&<ClassroomForm operation="captureStop" course={chosen.id} session={selectedClass.id}/>}</>:<><p>وضعیت ضبط دریافت نشد یا رکوردی وجود ندارد. قبل از شروع وضعیت را بررسی کنید؛ تلاش مجدد خودکار ممنوع است.</p>{selectedClass.status==="Scheduled"&&Date.parse(selectedClass.startsUtc)<=now&&Date.parse(selectedClass.endsUtc)>now&&<ClassroomForm operation="captureStart" course={chosen.id} session={selectedClass.id}/>}</>}</>}
 </section>}</section>
}
