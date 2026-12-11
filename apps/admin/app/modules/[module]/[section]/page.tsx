import {LocaleSettings} from "../../../../components/locale-settings";
import {readPreferences} from "../../../../lib/preferences";
import {NotificationStudio} from "../../../../components/notification-studio";
import {headerInbox} from "../../../../lib/notifications";
import {api,guid,requireContext} from "../../../../lib/session";
import Link from "next/link";
import {centers,pageNumber,members,roles,permissions,assignments,audit} from "../../../../lib/management";
import {notFound} from "next/navigation";
import {modules} from "../../../../components/modules";
import {CenterForm,MemberForm,RoleForm,PermissionEditor,AssignmentForm,RevokeForm} from "../../../../components/access-forms";
import {contents,categories,statuses,rights,metadata,children,revisions,people} from "../../../../lib/media";
import {Studio,CategoryStudio} from "../../../../components/media-studio";
import {RightsForm,PublishForm,MetadataForm,ChildrenForm,PeopleStudio} from "../../../../components/publishing";
import {jobs,jobStatuses,variants,usage,cover,regions} from "../../../../lib/assets";
import {UploadForm,JobStudio,StorageUsage,RegionForm} from "../../../../components/assets";
import {ChannelForm,type ChannelConfig} from "../../../../components/live-channel-form";
import {ScheduleStudio,type ScheduleEntry} from "../../../../components/live-schedule";
import {LiveControlRoom} from "../../../../components/live-control-room";
import {LiveRecordings} from "../../../../components/live-recordings";
import {LiveTranscoding} from "../../../../components/live-transcoding";
import {AdvertisingStudio} from "../../../../components/advertising-studio";
import {LearningCatalog} from "../../../../components/learning-catalog";
import {ClassroomStudio} from "../../../../components/classroom-studio";
import {AssessmentStudio} from "../../../../components/assessment-studio";
import {LearningStudio} from "../../../../components/learning-studio";
import {ProtectionStudio} from "../../../../components/protection-studio";
import {GlobalCommerceStudio} from "../../../../components/global-commerce-studio";
import {CommerceStudio} from "../../../../components/commerce-studio";
import {DomainStudio} from "../../../../components/domain-studio";
import {PortalStudio} from "../../../../components/portal-studio";
import {AnalyticsStudio} from "../../../../components/analytics-studio";
import {Workspace} from "../../../../components/workspace";
export default async function Page({params,searchParams}:{params:Promise<{module:string;section:string}>;searchParams:Promise<{page?:string;status?:string;id?:string;vp?:string;center?:string;cp?:string;rp?:string;from?:string;to?:string;sp?:string;sid?:string;aid?:string;cid?:string;pp?:string;width?:string;height?:string;hours?:string;dw?:string;rf?:string;rr?:string}>}){
 const {module,section}=await params;
 const item=modules.find(m=>m.en.toLowerCase()===module);
 if(!item||!item.sections.some((_,i)=>String(i+1)===section))notFound();
 const {session,context}=await requireContext();
 const q=await searchParams;const page=pageNumber(q.page);
 const admin=context.roleHints.platformAdmin,owner=context.roleHints.owner;
 let content:React.ReactNode=undefined;
 if(module==="tenants"&&(admin||owner)){if(section==="1"&&admin)content=<Link className="tile section-tile" href="/management">ورود به مدیریت مرکزی مشتریان</Link>;if(section==="2")content=<><CenterList items={await centers(session,context.tenantId,page)} page={page}/><section className="management-card"><CenterForm/></section></>}
 if(module==="access"&&(admin||owner)){
 if(section==="1"&&admin){const list=await members(session,context.tenantId,page);content=<><section className="management-card"><h2>اعضای مشتری فعال</h2><div className="management-table-wrap"><table className="management-table"><thead><tr><th>شناسه کاربر</th><th>نقش</th><th>عملیات</th></tr></thead><tbody>{list.map(m=><tr key={m.userId}><td>{m.userId}</td><td>{m.tenantRole}</td><td><MemberForm user={m.userId} role={m.tenantRole}/></td></tr>)}</tbody></table>{list.length===0&&<p>موردی برای نمایش نیست.</p>}</div><Pagination page={page} count={list.length}/></section><section className="management-card"><h2>افزودن عضو</h2><MemberForm/></section></>}
 if(context.modules.accessControl===true&&section==="2"){const [list,known]=await Promise.all([roles(session,context.tenantId),permissions(session,context.tenantId)]);content=<><section className="management-card"><h2>نقش‌های اختصاصی (حداکثر ۲۰۰ مورد)</h2><div className="permission-grid">{list.map(r=><div className="permission-tile" key={r.id}><strong>{r.name}</strong><span>{r.permissions.map(p=>p.permission).join("، ")}</span><PermissionEditor role={r.id} known={known} selected={r.permissions.map(p=>p.permission)}/></div>)}</div>{list.length===0&&<p>موردی برای نمایش نیست.</p>}</section><section className="management-card"><RoleForm known={known}/></section></>}
 if(context.modules.accessControl===true&&section==="3"){const known=await permissions(session,context.tenantId);content=<section className="management-card"><h2>فهرست مجوزهای سامانه</h2><div className="permission-grid">{known.map(p=><div className="permission-tile" dir="ltr" key={p}>{p}</div>)}</div></section>}

 if(context.modules.accessControl===true&&section==="4"){const [list,roleList,centerList]=await Promise.all([assignments(session,context.tenantId,page),roles(session,context.tenantId),centers(session,context.tenantId,1)]);content=<><section className="management-card"><h2>تخصیص‌های دسترسی</h2><div className="management-table-wrap"><table className="management-table"><thead><tr><th>عضو</th><th>نقش</th><th>محدوده</th><th>عملیات</th></tr></thead><tbody>{list.map(a=><tr key={a.id}><td>{a.userId}</td><td>{roleList.find(r=>r.id===a.roleId)?.name??a.roleId}</td><td>{a.centerId?(centerList.find(c=>c.publicId===a.centerId)?.name??a.centerId):"کل سازمان"}</td><td><RevokeForm id={a.id}/></td></tr>)}</tbody></table>{list.length===0&&<p>موردی برای نمایش نیست.</p>}</div><Pagination page={page} count={list.length}/></section><section className="management-card"><AssignmentForm roles={roleList} centers={centerList}/></section></>}
 if(context.modules.accessControl===true&&section==="5"){const list=await audit(session,context.tenantId,page);content=<section className="management-card"><h2>سوابق تغییر دسترسی‌ها</h2><div className="management-table-wrap"><table className="management-table"><thead><tr><th>زمان (UTC)</th><th>عملیات</th><th>عامل</th><th>کاربر هدف</th><th>شناسه منبع</th></tr></thead><tbody>{list.map(a=><tr key={a.id}><td dir="ltr">{a.createdUtc}</td><td>{a.action}</td><td>{a.actorId}</td><td>{a.subjectUserId??"—"}</td><td dir="ltr">{a.resourceId}</td></tr>)}</tbody></table>{list.length===0&&<p>موردی برای نمایش نیست.</p>}</div><Pagination page={page} count={list.length}/></section>}
 }
 if(module==="media"&&(admin||owner)&&context.modules.library===true){if(section==="1"){const status=statuses.some(x=>x===q.status)?q.status!:"all";content=<Studio items={await contents(session,context.tenantId,page,status)} page={page} status={status}/>;}if(section==="2")content=<CategoryStudio items={await categories(session,context.tenantId,page)} page={page}/>;
 if(section==="4")content=<PeopleStudio items={await people(session,context.tenantId,page)} page={page}/>;
 if(section==="3"){const list=await contents(session,context.tenantId,page,"all");const selected=list.find(x=>x.id===q.id);content=<><section className="management-card"><h2>انتخاب محتوا برای حقوق و انتشار</h2><div className="permission-grid">{list.map(x=><Link className="permission-tile" href={"?page="+page+"&id="+x.id} key={x.id}><strong>{x.title}</strong><span>{x.status}</span><small dir="ltr">{x.id}</small></Link>)}</div>{list.length===0&&<p>موردی برای نمایش نیست.</p>}<Pagination page={page} count={list.length}/></section>{selected&&<PublishingDetails key={selected.id+selected.rowVersion} item={selected} session={session} tenant={context.tenantId}/>}</>;}
 }
 if(module==="live"&&(admin||owner)&&context.modules.streaming===true&&(section==="1"||section==="2"||section==="3"||section==="4")){
 const centerList=await centers(session,context.tenantId,page);
 const selected=centerList.find(x=>x.publicId===q.center);
 const cp=Math.min(1000,pageNumber(q.cp));
 let channels:ChannelConfig[]=[];
 let hasMore=false,unavailable=false;
 if(selected&&guid(context.tenantId)){
 try{const response=await api("/tenants/"+context.tenantId+"/streaming/centers/"+selected.publicId+"/channels/manage?page="+cp+"&size=25","GET",undefined,session.access);
 if(!response.ok)throw Error("Channel list unavailable");
 const data=await response.json();
 if(!Array.isArray(data.items)||typeof data.hasMore!=="boolean"||data.items.length>25||!data.items.every((x:any)=>x&&guid(x.id)&&typeof x.title==="string"&&typeof x.description==="string"&&["Audio","Video"].includes(x.mediaKind)&&["enabled","allowAds","recordingEnabled","catchupEnabled","classroomOnly"].every(k=>typeof x[k]==="boolean")&&Number.isInteger(x.dvrSeconds)&&x.dvrSeconds>=0&&typeof x.timeZoneId==="string"&&typeof x.posterKey==="string"&&typeof x.status==="string"&&typeof x.rowVersion==="string"&&(x.maxConcurrentViewers===null||Number.isInteger(x.maxConcurrentViewers))))throw Error("Invalid channel list");
 channels=data.items;hasMore=data.hasMore;
 }catch{unavailable=true}
 }
 const chosen=channels.find(x=>x.id===q.id&&x.enabled);
 let schedule:ScheduleEntry[]=[],scheduleUnavailable=false;
 if(section==="2"&&chosen){
 try{const r=await api("/tenants/"+context.tenantId+"/streaming/channels/"+chosen.id+"/schedule","GET",undefined,session.access);
 if(!r.ok)throw Error("Schedule unavailable");
 const rows=await r.json();
 if(!Array.isArray(rows)||rows.length>1000||!rows.every((x:any)=>x&&guid(x.id)&&typeof x.title==="string"&&typeof x.startUtc==="string"&&typeof x.endUtc==="string"&&Number.isFinite(Date.parse(x.startUtc))&&Date.parse(x.endUtc)>Date.parse(x.startUtc)))throw Error("Invalid schedule");
 schedule=rows;
 }catch{scheduleUnavailable=true}
 }
 content=<><section className="management-card"><h2>انتخاب مرکز پخش زنده</h2><div className="permission-grid">{centerList.map(x=><Link className="permission-tile" aria-current={selected?.publicId===x.publicId?"page":undefined} href={"?page="+page+"&center="+x.publicId} key={x.publicId}><strong>{x.name}</strong><span>{selected?.publicId===x.publicId?"مرکز انتخاب‌شده":"مشاهده کانال‌ها"}</span></Link>)}</div>{!centerList.length&&<p>موردی برای نمایش نیست.</p>}<Pagination page={page} count={centerList.length}/></section>{selected&&<section className="management-card"><h2>کانال‌های {selected.name}</h2>{unavailable?<p role="alert">دریافت کانال‌ها ممکن نیست. مجوز دسترسی و ارتباط با سرور را بررسی کنید.</p>:<><div className="studio-grid">{channels.map(x=><article className="tile" key={x.id}><div className="tilehead"><span className={x.enabled?"status-active":"status-inactive"}>{x.enabled?"فعال":"غیرفعال"}</span><small>{x.mediaKind==="Audio"?"صوتی":"تصویری"}</small></div><h2>{x.title}</h2><p>{x.description}</p><p>{x.classroomOnly?"ویژه کلاس":"عمومی"} · {x.allowAds?"تبلیغات مجاز":"بدون تبلیغات"}</p><p>{x.recordingEnabled?"ضبط فعال":"ضبط غیرفعال"} · {x.catchupEnabled?"بازپخش فعال":"بازپخش غیرفعال"}</p><p>DVR: {x.dvrSeconds.toLocaleString("fa-IR")} ثانیه</p><Link className="back" href={"?page="+page+"&center="+selected.publicId+"&cp="+cp+"&id="+x.id}>{section==="1"?"تنظیمات کانال":section==="4"?"اتاق فرمان کانال":section==="3"?"آرشیو ضبط":"جدول پخش کانال"}</Link></article>)}</div>{!channels.length&&<p>موردی برای نمایش نیست.</p>}{section==="1"?<><ChannelForm key={selected.publicId} center={selected.publicId}/>{channels.filter(x=>x.id===q.id).map(x=><ChannelForm key={x.id+x.rowVersion} center={selected.publicId} item={x}/>)}</>:section==="3"?(channels.find(x=>x.id===q.id)?<LiveRecordings session={session} tenant={context.tenantId} channel={q.id!} dvrSeconds={channels.find(x=>x.id===q.id)!.dvrSeconds} window={q.dw} filter={q.rf} review={q.rr} page={Math.min(1000,pageNumber(q.rp))} href={"?page="+page+"&center="+selected.publicId+"&cp="+cp+"&id="+q.id}/>:<p className="management-hint">کانال مورد نظر را انتخاب کنید.</p>):section==="4"?(channels.find(x=>x.id===q.id)?<><LiveControlRoom session={session} tenant={context.tenantId} channel={q.id!} admin={admin} refreshHref={"?page="+page+"&center="+selected.publicId+"&cp="+cp+"&id="+q.id}/><LiveTranscoding session={session} tenant={context.tenantId} channel={q.id!} mediaKind={channels.find(x=>x.id===q.id)!.mediaKind} width={q.width} height={q.height} selection={{page,center:selected.publicId,cp}}/></>:<p className="management-hint">کانال مورد نظر را انتخاب کنید.</p>):chosen?<ScheduleStudio key={chosen.id} center={selected.publicId} channel={chosen.id} items={schedule} unavailable={scheduleUnavailable}/>:<p className="management-hint">برای مشاهده جدول پخش، یک کانال فعال را انتخاب کنید.</p>}<nav className="tenant-pagination" aria-label="صفحه‌بندی کانال‌ها">{cp>1&&<Link href={"?page="+page+"&center="+selected.publicId+"&cp="+(cp-1)}>صفحه قبل</Link>}{hasMore&&cp<1000&&<Link href={"?page="+page+"&center="+selected.publicId+"&cp="+(cp+1)}>صفحه بعد</Link>}</nav></>}</section>}</>;
 }
 if(module==="storage"&&(admin||owner)&&context.modules.media===true){
 if(section==="1"&&context.modules.library===true){const list=await contents(session,context.tenantId,page,"all");const selected=list.find(x=>x.id===q.id);content=<><section className="management-card"><h2>انتخاب محتوا برای فایل و تصویر شاخص</h2><div className="permission-grid">{list.map(x=><Link className="permission-tile" key={x.id} href={"?page="+page+"&id="+x.id}><strong>{x.title}</strong><span>{x.status}</span></Link>)}</div>{list.length===0&&<p>موردی برای نمایش نیست.</p>}<Pagination page={page} count={list.length}/></section>{selected&&<UploadForm item={selected} value={await cover(session,context.tenantId,selected.id)}/>}</>;}
 if(section==="2"){const status=typeof q.status==="string"&&jobStatuses.includes(q.status)?q.status:"all";const list=await jobs(session,context.tenantId,page,status);const selected=list.find(x=>x.id===q.id);const vp=pageNumber(q.vp);content=<JobStudio items={list} page={page} status={status} selected={selected} versions={selected?await variants(session,context.tenantId,selected.id,vp):[]} versionPage={vp}/>;}
 if(section==="3")content=<StorageUsage value={await usage(session,context.tenantId)}/>;
 }
 if(module==="advertising"&&(admin||owner)&&context.modules.advertising===true)content=<AdvertisingStudio session={session} tenant={context.tenantId} admin={admin} section={section} page={page} id={q.id}/>;
 if(module==="learning"&&(admin||owner)&&context.modules.learning===true&&section==="1")content=<LearningStudio session={session} tenant={context.tenantId} page={Math.min(1000,page)} center={q.center} course={q.id} cp={Math.min(1000,pageNumber(q.cp))} sp={Math.min(1000,pageNumber(q.sp))}/>;
 if(module==="learning"&&(admin||owner)&&context.modules.learning===true&&(section==="4"||section==="5"))content=<LearningCatalog session={session} tenant={context.tenantId} admin={admin} section={section} page={Math.min(1000,page)} center={q.center} id={q.id} cp={Math.min(1000,pageNumber(q.cp))}/>;
 if(module==="learning"&&(admin||owner)&&context.modules.learning===true&&section==="2")content=<ClassroomStudio session={session} tenant={context.tenantId} page={Math.min(1000,page)} center={q.center} course={q.id} cp={Math.min(1000,pageNumber(q.cp))} selectedId={q.sid} sp={Math.min(1000,pageNumber(q.sp))} rp={Math.min(1000,pageNumber(q.rp))} pp={Math.min(1000,pageNumber(q.pp))}/>;
 if(module==="learning"&&(admin||owner)&&context.modules.learning===true&&(section==="3"||section==="6"))content=<AssessmentStudio session={session} tenant={context.tenantId} section={section} page={Math.min(1000,page)} center={q.center} course={q.id} cp={Math.min(1000,pageNumber(q.cp))} examId={q.aid} rp={Math.min(1000,pageNumber(q.rp))} certificateId={q.cid}/>;
 if(module==="media"&&(admin||owner)&&context.modules.library===true&&["5","6","7"].includes(section))content=<ProtectionStudio session={session} tenant={context.tenantId} admin={admin} section={section} page={Math.min(100000,page)}/>;
 if(module==="commerce"&&(admin||owner)&&context.modules.commercial===true&&["1","2","3"].includes(section))content=<CommerceStudio session={session} tenant={context.tenantId} admin={admin} section={section} id={q.id}/>;
 if(module==="commerce"&&(admin||owner)&&context.modules.commercial===true&&["4","5","6","7"].includes(section))content=<GlobalCommerceStudio session={session} tenant={context.tenantId} admin={admin} section={section} page={Math.min(1000,page)} id={q.id} from={q.from} to={q.to}/>;
 if(module==="branding"&&(admin||owner)&&context.modules.portal===true&&["1","2"].includes(section))content=<PortalStudio session={session} tenant={context.tenantId} section={section} page={Math.min(1000,page)} id={q.id}/>;
 if(module==="branding"&&(admin||owner)&&context.modules.portal===true&&section==="3")content=<DomainStudio session={session} tenant={context.tenantId} admin={admin} page={Math.min(1000,page)} id={q.id}/>;
 if(module==="analytics"&&(admin||owner)&&["1","2"].includes(section))content=<AnalyticsStudio session={session} tenant={context.tenantId} modules={context.modules} section={section} page={Math.min(1000,page)} center={q.center} hours={[1,24,72,168].includes(Number(q.hours))?Number(q.hours):24}/>;
 if(module==="inbox"&&context.modules.notifications===true&&(section==="1"||(section==="2"&&admin)))content=<NotificationStudio session={session} tenant={context.tenantId} admin={admin} section={section} page={Math.min(1000,page)} unreadOnly={q.status==="unread"}/>;
 if(module==="settings"&&(admin||owner)&&section==="1")content=<LocaleSettings value={await readPreferences()} sampleUtc={new Date().toISOString()}/>;
 return <Workspace preferences={await readPreferences()} notifications={await headerInbox(session,context.tenantId,context.modules)} account={session.displayName} access={context.roleHints} enabled={context.modules} moduleId={module} sectionId={section}>{content}</Workspace>;
}

function CenterList({items,page}:{items:Awaited<ReturnType<typeof centers>>;page:number}){return <section className="management-card"><h2>مراکز رسانه‌ای مشتری فعال</h2><div className="management-table-wrap"><table className="management-table"><thead><tr><th>نام</th><th>توضیحات</th><th>نوع (کد)</th></tr></thead><tbody>{items.map(c=><tr key={c.publicId}><td>{c.name}</td><td>{c.description}</td><td>{c.vodType===10?"VOD":c.vodType===20?"AOD":c.vodType}</td></tr>)}</tbody></table>{items.length===0&&<p>موردی برای نمایش نیست.</p>}</div><nav className="tenant-pagination" aria-label="صفحه بندی مراکز">{page>1&&<Link href={"?page="+(page-1)}>صفحه قبل</Link>}{items.length===25&&page<100000&&<Link href={"?page="+(page+1)}>صفحه بعد</Link>}</nav></section>}

function Pagination({page,count}:{page:number;count:number}){return <nav className="tenant-pagination" aria-label="صفحه بندی">{page>1&&<Link href={"?page="+(page-1)}>صفحه قبل</Link>}{count===25&&page<100000&&<Link href={"?page="+(page+1)}>صفحه بعد</Link>}</nav>}

async function PublishingDetails({item,session,tenant}:{item:Awaited<ReturnType<typeof contents>>[number];session:Parameters<typeof contents>[0];tenant:string}){const [license,meta,centerList,history,structure,region]=await Promise.all([rights(session,tenant,item.id),metadata(session,tenant,item.id),centers(session,tenant,1),revisions(session,tenant,item.id,1),["Series","Season","Collection"].includes(item.structure)?children(session,tenant,item.id):Promise.resolve(null),regions(session,tenant,item.id)]);return <><section className="management-card"><h2>{item.title}</h2><RightsForm item={item} value={license}/></section><section className="management-card"><RegionForm item={item} value={region}/></section><section className="management-card"><PublishForm item={item} centers={centerList}/></section><section className="management-card"><MetadataForm item={item} value={meta}/></section>{structure&&<section className="management-card"><ChildrenForm item={item} value={structure}/></section>}<section className="management-card"><h2>۲۵ تغییر اخیر محتوا</h2><div className="management-table-wrap"><table className="management-table"><thead><tr><th>زمان UTC</th><th>عملیات</th><th>عامل</th><th>یادداشت</th></tr></thead><tbody>{history.map(r=><tr key={r.id}><td dir="ltr">{r.createdUtc}</td><td>{r.action}</td><td>{r.actorId}</td><td>{r.note}</td></tr>)}</tbody></table></div>{history.length===0&&<p>موردی برای نمایش نیست.</p>}</section></>}
