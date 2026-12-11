import {api,guid,type Session} from "../lib/session";
import Link from "next/link";
import {Status,EmptyState} from "@kian/ui";
import {coverageWindow,parseCoverage,archiveFilter,visibleArchive,type Coverage} from "../lib/dvr-coverage";
import {DvrCoverage} from "./dvr-coverage";
import {parseRights,type ReplayRights} from "../lib/replay-rights";
import {ReplayRightsForm} from "./replay-rights-form";
import {RecordingForm} from "./recording-form";
type Entry={id:string;startedUtc:string;endedUtc:string|null;sizeBytes:number};
type Recording=Entry&{status:string;retainUntilUtc:string|null;exportContentId:string|null};
type Window={items:Entry[];continuous:boolean;playbackAvailable:boolean;checkedUtc:string};
const date=(v:unknown)=>typeof v==="string"&&Number.isFinite(Date.parse(v));
const entry=(x:any)=>x&&guid(x.id)&&date(x.startedUtc)&&(x.endedUtc===null||date(x.endedUtc))&&Number.isSafeInteger(x.sizeBytes)&&x.sizeBytes>=0;
async function read<T>(s:Session,path:string,valid:(x:any)=>boolean):Promise<T|null>{try{const r=await api(path,"GET",undefined,s.access);if(!r.ok)return null;const x=await r.json();return valid(x)?x:null}catch{return null}}
const windowValid=(x:any)=>x&&Array.isArray(x.items)&&x.items.length<=100&&x.items.every(entry)&&typeof x.continuous==="boolean"&&typeof x.playbackAvailable==="boolean"&&date(x.checkedUtc);
function WindowPanel({title,value}:{title:string;value:Window|null}){return <section className="management-card"><h2>{title}</h2>{value?<><p>{value.continuous?"پیوسته":"آرشیو قطعه‌ای"} · {value.playbackAvailable?"پخش در دسترس":"پخش مستقیم تأیید نشده"}</p><p>تعداد قطعات: {value.items.length.toLocaleString("fa-IR")}</p>{value.items.map(x=><p key={x.id} dir="ltr">{x.startedUtc} — {x.endedUtc??"—"}</p>)}</>:<p>این قابلیت فعال نیست یا اطلاعات آن در دسترس نیست.</p>}</section>}
export async function LiveRecordings({session,tenant,channel,page,href,dvrSeconds,window,filter,review}:{session:Session;tenant:string;channel:string;page:number;href:string;dvrSeconds:number;window?:string;filter?:string;review?:string}){
 if(!guid(tenant)||!guid(channel))return null;
 const base="/tenants/"+tenant+"/streaming/channels/"+channel;
 const seconds=coverageWindow(window,dvrSeconds),status=archiveFilter(filter),now=Date.now();
 const [rows,dvr,catchup,coverage]=await Promise.all([
 read<Recording[]>(session,base+"/recordings?page="+page+"&size=25",x=>Array.isArray(x)&&x.length<=25&&x.every(r=>entry(r)&&typeof r.status==="string"&&(r.retainUntilUtc===null||date(r.retainUntilUtc))&&(r.exportContentId===null||guid(r.exportContentId)))),
 read<Window>(session,base+"/dvr",windowValid),read<Window>(session,base+"/catchup",windowValid),seconds===null?Promise.resolve(null):read<Coverage>(session,base+"/dvr/coverage?seconds="+seconds,x=>parseCoverage(x,seconds)!==null)]);
 const visible=visibleArchive(rows??[],status,now),preserve=href+(seconds===null?"":"&dw="+seconds),archiveHref=preserve+"&rf="+status;
 const selected=guid(review)?rows?.find(r=>r.id===review):undefined;
 const rights=selected?await read<ReplayRights>(session,base+"/recordings/"+selected.id+"/replay-rights",x=>parseRights(x,selected.id)!==null):null;
 const deadline=selected?.status==="Archived"&&selected.retainUntilUtc&&dvrSeconds>=60&&dvrSeconds<=86400?Math.min(Date.parse(selected.retainUntilUtc),Date.parse(selected.startedUtc)+dvrSeconds*1000):NaN;
 const maxUtc=Number.isFinite(deadline)&&deadline>now?new Date(Math.floor(deadline/1000)*1000).toISOString():null;
 const bytes=(rows??[]).reduce((sum,r)=>sum+r.sizeBytes,0);
 return <section className="management-card"><h2>آرشیو ضبط کانال</h2><p className="management-hint">زمان‌ها UTC هستند. اتصال به پیش‌نویس به معنی انتشار یا تبدیل موفق نیست.</p>
 <DvrCoverage value={coverage} seconds={seconds} max={Math.min(dvrSeconds,86400)} href={href+"&rp="+page+"&rf="+status}/>
 {selected&&(rights?<ReplayRightsForm key={selected.id+":"+rights.replayRevision} tenant={tenant} channel={channel} value={rights} maxUtc={maxUtc}/>:<p role="alert">حقوق بازپخش دریافت نشد.</p>)}
 {rows?<><div className="studio-grid"><article className="tile"><small>تعداد آرشیو در صفحه</small><h2>{rows.length.toLocaleString("fa-IR")}</h2></article><article className="tile"><small>حجم ثبت‌شده در صفحه (MiB)</small><h2>{(bytes/1048576).toLocaleString("fa-IR",{maximumFractionDigits:2})}</h2></article><article className="tile"><small>آرشیو منقضی‌نشده در صفحه</small><h2>{rows.filter(r=>r.status==="Archived"&&r.retainUntilUtc&&Date.parse(r.retainUntilUtc)>now).length.toLocaleString("fa-IR")}</h2></article></div><nav className="tenant-pagination" aria-label="فیلتر آرشیو در صفحه">{[["all","همه"],["Archived","آرشیوشده"],["Expired","منقضی‌شده"],["Deleted","حذف‌شده"]].map(([id,label])=><Link key={id} aria-current={status===id?"page":undefined} href={preserve+"&rp="+page+"&rf="+id}>{label}</Link>)}</nav><p className="management-hint">فیلتر و آمار مربوط به صفحه فعلی است، نه کل آرشیو.</p><div className="studio-grid">{visible.map(r=><article className="tile" key={r.id}><h2><Status tone={r.status==="Archived"&&r.retainUntilUtc&&Date.parse(r.retainUntilUtc)>now?"success":"neutral"}>{r.status==="Archived"?(r.retainUntilUtc&&Date.parse(r.retainUntilUtc)<=now?"منقضی‌شده":"آرشیوشده"):r.status==="Deleted"?"حذف‌شده":r.status}</Status></h2><p>شروع: <span dir="ltr">{r.startedUtc}</span></p><p>پایان: <span dir="ltr">{r.endedUtc??"—"}</span></p><p>حجم: {(r.sizeBytes/1048576).toLocaleString("fa-IR",{maximumFractionDigits:2})} MiB</p><p>مدت: {r.endedUtc?Math.max(0,Math.floor((Date.parse(r.endedUtc)-Date.parse(r.startedUtc))/1000)).toLocaleString("fa-IR")+" ثانیه":"—"}</p><p>نگهداری تا: <span dir="ltr">{r.retainUntilUtc??"—"}</span></p><Link className="back" href={archiveHref+"&rp="+page+"&rr="+r.id}>مدیریت حقوق بازپخش</Link><p>پیش‌نویس مقصد: <span dir="ltr" className="break-all">{r.exportContentId??"ثبت نشده"}</span></p>{r.status==="Archived"&&r.retainUntilUtc&&Date.parse(r.retainUntilUtc)>Date.now()&&<RecordingForm key={r.id+(r.exportContentId??"")} channel={channel} recording={r.id} target={r.exportContentId}/>}</article>)}</div>{!visible.length&&<EmptyState title="موردی برای نمایش نیست."/>}<nav className="tenant-pagination" aria-label="صفحه‌بندی ضبط‌ها">{page>1&&<Link href={archiveHref+"&rp="+(page-1)}>صفحه قبل</Link>}{rows.length===25&&page<1000&&<Link href={archiveHref+"&rp="+(page+1)}>صفحه بعد</Link>}</nav></>:<p role="alert">دریافت آرشیو ممکن نیست.</p>}
 <WindowPanel title="پنجره DVR" value={dvr}/><WindowPanel title="آرشیو Catch-up" value={catchup}/></section>
}
