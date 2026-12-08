import {api,guid,type Session} from "../lib/session";
import Link from "next/link";
import {RecordingForm} from "./recording-form";
type Entry={id:string;startedUtc:string;endedUtc:string|null;sizeBytes:number};
type Recording=Entry&{status:string;retainUntilUtc:string|null;exportContentId:string|null};
type Window={items:Entry[];continuous:boolean;playbackAvailable:boolean;checkedUtc:string};
const date=(v:unknown)=>typeof v==="string"&&Number.isFinite(Date.parse(v));
const entry=(x:any)=>x&&guid(x.id)&&date(x.startedUtc)&&(x.endedUtc===null||date(x.endedUtc))&&Number.isSafeInteger(x.sizeBytes)&&x.sizeBytes>=0;
async function read<T>(s:Session,path:string,valid:(x:any)=>boolean):Promise<T|null>{try{const r=await api(path,"GET",undefined,s.access);if(!r.ok)return null;const x=await r.json();return valid(x)?x:null}catch{return null}}
const windowValid=(x:any)=>x&&Array.isArray(x.items)&&x.items.length<=100&&x.items.every(entry)&&typeof x.continuous==="boolean"&&typeof x.playbackAvailable==="boolean"&&date(x.checkedUtc);
function WindowPanel({title,value}:{title:string;value:Window|null}){return <section className="management-card"><h2>{title}</h2>{value?<><p>{value.continuous?"پیوسته":"آرشیو قطعه‌ای"} · {value.playbackAvailable?"پخش در دسترس":"پخش مستقیم تأیید نشده"}</p><p>تعداد قطعات: {value.items.length.toLocaleString("fa-IR")}</p>{value.items.map(x=><p key={x.id} dir="ltr">{x.startedUtc} — {x.endedUtc??"—"}</p>)}</>:<p>این قابلیت فعال نیست یا اطلاعات آن در دسترس نیست.</p>}</section>}
export async function LiveRecordings({session,tenant,channel,page,href}:{session:Session;tenant:string;channel:string;page:number;href:string}){
 if(!guid(tenant)||!guid(channel))return null;
 const base="/tenants/"+tenant+"/streaming/channels/"+channel;
 const [rows,dvr,catchup]=await Promise.all([
 read<Recording[]>(session,base+"/recordings?page="+page+"&size=25",x=>Array.isArray(x)&&x.length<=25&&x.every(r=>entry(r)&&typeof r.status==="string"&&(r.retainUntilUtc===null||date(r.retainUntilUtc))&&(r.exportContentId===null||guid(r.exportContentId)))),
 read<Window>(session,base+"/dvr",windowValid),read<Window>(session,base+"/catchup",windowValid)]);
 return <section className="management-card"><h2>آرشیو ضبط کانال</h2><p className="management-hint">زمان‌ها UTC هستند. اتصال به پیش‌نویس به معنی انتشار یا تبدیل موفق نیست.</p>
 {rows?<><div className="studio-grid">{rows.map(r=><article className="tile" key={r.id}><h2>{r.status}</h2><p>شروع: <span dir="ltr">{r.startedUtc}</span></p><p>پایان: <span dir="ltr">{r.endedUtc??"—"}</span></p><p>حجم: {(r.sizeBytes/1048576).toLocaleString("fa-IR",{maximumFractionDigits:2})} MiB</p><p>مدت: {r.endedUtc?Math.max(0,Math.floor((Date.parse(r.endedUtc)-Date.parse(r.startedUtc))/1000)).toLocaleString("fa-IR")+" ثانیه":"—"}</p><p>نگهداری تا: <span dir="ltr">{r.retainUntilUtc??"—"}</span></p><p>پیش‌نویس مقصد: <span dir="ltr" className="break-all">{r.exportContentId??"ثبت نشده"}</span></p>{r.status==="Archived"&&r.retainUntilUtc&&Date.parse(r.retainUntilUtc)>Date.now()&&<RecordingForm key={r.id+(r.exportContentId??"")} channel={channel} recording={r.id} target={r.exportContentId}/>}</article>)}</div>{!rows.length&&<p>موردی برای نمایش نیست.</p>}<nav className="tenant-pagination" aria-label="صفحه‌بندی ضبط‌ها">{page>1&&<Link href={href+"&rp="+(page-1)}>صفحه قبل</Link>}{rows.length===25&&page<1000&&<Link href={href+"&rp="+(page+1)}>صفحه بعد</Link>}</nav></>:<p role="alert">دریافت آرشیو ممکن نیست.</p>}
 <WindowPanel title="پنجره DVR" value={dvr}/><WindowPanel title="آرشیو Catch-up" value={catchup}/></section>
}
