import {api,guid,type Session} from "../lib/session";
import Link from "next/link";
import {AdvancedLearningForm} from "./learning-advanced";
type Student={userId:number;startsUtc:string;endsUtc:string;revokedUtc:string|null;completed:boolean};
type Analytics={activeStudents:number;lessonCount:number;reviewedActiveStudents:number;selfReportedAverage:number};
const count=(v:unknown)=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0;
const date=(v:unknown)=>typeof v==="string"&&Number.isFinite(Date.parse(v));
async function read<T>(s:Session,path:string,valid:(x:any)=>boolean):Promise<T|null>{try{const r=await api(path,"GET",undefined,s.access);if(!r.ok)return null;const x=await r.json();return valid(x)?x:null}catch{return null}}
export async function LearningStudents({session,tenant,course,page,href}:{session:Session;tenant:string;course:string;page:number;href:string}){
 if(!guid(tenant)||!guid(course))return null;
 const base="/tenants/"+tenant+"/learning/courses/"+course;
 const [students,analytics]=await Promise.all([
 read<Student[]>(session,base+"/students?page="+page+"&size=25",x=>Array.isArray(x)&&x.length<=25&&x.every(s=>s&&count(s.userId)&&s.userId>0&&date(s.startsUtc)&&date(s.endsUtc)&&(s.revokedUtc===null||date(s.revokedUtc))&&typeof s.completed==="boolean")),
 read<Analytics>(session,base+"/analytics",x=>x&&["activeStudents","lessonCount","reviewedActiveStudents"].every(k=>count(x[k]))&&typeof x.selfReportedAverage==="number"&&Number.isFinite(x.selfReportedAverage)&&x.selfReportedAverage>=0&&x.selfReportedAverage<=100)
 ]);
 return <section className="management-card"><h2>دانشجویان و پیشرفت آموزشی</h2>{analytics?<><div className="management-summary"><article className="management-tile"><span>دانشجوی فعال</span><strong>{analytics.activeStudents}</strong></article><article className="management-tile"><span>تکمیل تأییدشده توسط مدرس</span><strong>{analytics.reviewedActiveStudents}</strong></article><article className="management-tile"><span>میانگین پیشرفت خوداظهاری</span><strong>{analytics.selfReportedAverage}٪</strong></article></div><p>پیشرفت خوداظهاری معادل تأیید آزمون نیست.</p></>:<p role="alert">آمار آموزشی دریافت نشد.</p>}
 <h2>ثبت‌نام دانشجو</h2><AdvancedLearningForm kind="enroll" course={course}/>
 {students?<><div className="studio-grid">{students.map(s=><article className="tile" key={s.userId}><h3>حساب {s.userId}</h3><p>شروع: <span dir="ltr">{s.startsUtc}</span></p><p>پایان: <span dir="ltr">{s.endsUtc}</span></p><p>{s.revokedUtc?"لغوشده":Date.parse(s.startsUtc)>Date.now()?"در انتظار شروع":Date.parse(s.endsUtc)<=Date.now()?"منقضی":"فعال"} · {s.completed?"تکمیل تأیید شده":"تکمیل تأیید نشده"}</p>{!s.revokedUtc&&<AdvancedLearningForm kind="revokeEnrollment" course={course} actor={s.userId}/>}{!s.completed&&!s.revokedUtc&&<AdvancedLearningForm kind="verify" course={course} actor={s.userId}/>}{s.completed&&<AdvancedLearningForm kind="revokeCompletion" course={course} actor={s.userId}/>}</article>)}</div>{!students.length&&<p>موردی برای نمایش نیست.</p>}<nav className="tenant-pagination" aria-label="صفحه‌بندی دانشجویان">{page>1&&<Link href={href+"&sp="+(page-1)}>صفحه قبل</Link>}{students.length===25&&page<1000&&<Link href={href+"&sp="+(page+1)}>صفحه بعد</Link>}</nav></>:<p role="alert">فهرست دانشجویان دریافت نشد.</p>}</section>
}
