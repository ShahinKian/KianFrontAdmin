"use server";
import {api,guid,requireContext} from "../lib/session";
import {revalidatePath} from "next/cache";
export async function saveChannel(_: {error:string;success:string}, form:FormData):Promise<{error:string;success:string}>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 if(!(context.roleHints.owner||context.roleHints.platformAdmin)||context.modules.streaming!==true)return fail("دسترسی مجاز نیست.");
 const center=form.get("center"),id=form.get("id"),version=form.get("rowVersion");
 if(!guid(center)||!guid(context.tenantId)||(id!==null&&id!==""&&!guid(id)))return fail("شناسه نامعتبر است.");
 const editing=guid(id);
 const title=String(form.get("title")??"").trim(),description=String(form.get("description")??""),mediaKind=String(form.get("mediaKind")??""),timeZoneId=String(form.get("timeZoneId")??"").trim(),posterKey=String(form.get("posterKey")??"");
 const dvr=String(form.get("dvrSeconds")??""),max=String(form.get("maxConcurrentViewers")??"");
 const dvrSeconds=Number(dvr),maxConcurrentViewers=max===""?null:Number(max);
 const enabled=form.get("enabled")==="on",allowAds=form.get("allowAds")==="on",recordingEnabled=form.get("recordingEnabled")==="on",catchupEnabled=form.get("catchupEnabled")==="on",classroomOnly=form.get("classroomOnly")==="on";
 if(!title||title.length>200||description.length>2000||!["Audio","Video"].includes(mediaKind)||!timeZoneId||timeZoneId.length>100||posterKey.length>500||!/^\d+$/.test(dvr)||!Number.isInteger(dvrSeconds)||dvrSeconds<0||dvrSeconds>604800||(maxConcurrentViewers!==null&&(!/^\d+$/.test(max)||!Number.isInteger(maxConcurrentViewers)||maxConcurrentViewers<1||maxConcurrentViewers>1000000))||(catchupEnabled&&!recordingEnabled)||(classroomOnly&&(allowAds||recordingEnabled||catchupEnabled)))return fail("تنظیمات کانال معتبر نیست؛ بازپخش نیازمند ضبط است و کانال کلاس محدودیت حفاظتی دارد.");
 if(editing&&(typeof version!=="string"||! /^[A-Za-z0-9+/]{11}=$/.test(version)))return fail("نسخه کانال معتبر نیست؛ صفحه را تازه‌سازی کنید.");
 const base="/tenants/"+context.tenantId+"/streaming";
 try{
 if(editing){
 const current=await api(base+"/channels/"+id+"/manage","GET",undefined,session.access);
 if(!current.ok)return fail("کانال قابل دسترسی نیست.");
 const row=await current.json();
 if(row.centerId!==center||row.mediaKind!==mediaKind||row.classroomOnly!==classroomOnly||row.rowVersion!==version||row.status!=="Offline")return fail("کانال تغییر کرده یا در حال پخش است؛ صفحه را تازه‌سازی کنید.");
 }
 const r=await api(editing?base+"/channels/"+id+"/manage":base+"/centers/"+center+"/channels",editing?"PUT":"POST",{title,description,mediaKind,timeZoneId,posterKey,enabled,allowAds,dvrSeconds,recordingEnabled,catchupEnabled,maxConcurrentViewers,rowVersion:editing?version:null,classroomOnly},session.access);
 if(!r.ok)return fail(r.status===409?"تداخل تغییرات، وضعیت کانال یا محدودیت ظرفیت؛ صفحه را تازه‌سازی کنید.":r.status===400?"تنظیمات توسط سرور پذیرفته نشد.":"ثبت کانال ناموفق بود.");
 }catch{return fail("ارتباط با سرویس پخش برقرار نشد.");}
 revalidatePath("/modules/live/1");return {error:"",success:"کانال با موفقیت ثبت شد."};
}

export async function addSchedule(_: {error:string;success:string},form:FormData):Promise<{error:string;success:string}>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 if(!(context.roleHints.owner||context.roleHints.platformAdmin)||context.modules.streaming!==true)return fail("دسترسی مجاز نیست.");
 const center=form.get("center"),channel=form.get("channel");
 if(!guid(center)||!guid(channel)||!guid(context.tenantId))return fail("شناسه نامعتبر است.");
 const title=String(form.get("title")??"").trim(),start=String(form.get("startUtc")??""),end=String(form.get("endUtc")??"");
 const parse=(v:string)=>{if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v))return NaN;const n=Date.parse(v+":00Z");return Number.isFinite(n)&&new Date(n).toISOString().slice(0,16)===v?n:NaN};
 const a=parse(start),b=parse(end);
 if(!title||title.length>200||!Number.isFinite(a)||!Number.isFinite(b)||b<=a)return fail("عنوان و زمان شروع و پایان (UTC) را بررسی کنید.");
 const base="/tenants/"+context.tenantId+"/streaming/channels/"+channel;
 try{
 const lookup=await api(base+"/manage","GET",undefined,session.access);
 if(!lookup.ok)return fail("کانال قابل دسترسی نیست.");
 const row=await lookup.json();
 if(row.centerId!==center||row.id!==channel||row.enabled!==true)return fail("کانال فعال در مرکز انتخاب‌شده یافت نشد.");
 const r=await api(base+"/schedule","POST",{title,startUtc:new Date(a).toISOString(),endUtc:new Date(b).toISOString(),contentId:null},session.access);
 if(!r.ok)return fail(r.status===409?"این برنامه با جدول پخش موجود هم‌پوشانی دارد.":r.status===400?"زمان‌بندی توسط سرور پذیرفته نشد.":"ثبت برنامه ناموفق بود.");
 }catch{return fail("ارتباط با سرویس پخش برقرار نشد.");}
 revalidatePath("/modules/live/2");return {error:"",success:"برنامه به جدول پخش اضافه شد."};
}

export async function saveTransport(_: {error:string;success:string},form:FormData):Promise<{error:string;success:string}>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 if(!context.roleHints.platformAdmin||context.modules.streaming!==true)return fail("دسترسی مدیر پلتفرم لازم است.");
 const channel=form.get("channel"),id=form.get("id"),version=form.get("rowVersion"),kind=form.get("kind"),protocol=form.get("protocol");
 if(!guid(context.tenantId)||!guid(channel)||(kind!=="sources"&&kind!=="outputs")||(id!==null&&id!==""&&!guid(id)))return fail("شناسه نامعتبر است.");
 const editing=guid(id);
 if(editing&&(typeof version!=="string"||! /^[A-Za-z0-9+/]{11}=$/.test(version)))return fail("نسخه تنظیمات معتبر نیست.");
 const alias=(v:unknown,empty=false)=>typeof v==="string"&&(empty||v.length>0)&&v.length<=128&&/^[A-Za-z0-9_.-]*$/.test(v);
 const number=(name:string,min:number,max:number,optional=false)=>{const v=form.get(name);if(optional&&v==="")return null;if(typeof v!=="string"||!/^\d+$/.test(v))return NaN;const n=Number(v);return Number.isSafeInteger(n)&&n>=min&&n<=max?n:NaN};
 const enabled=form.get("enabled")==="on",rowVersion=editing?version:null;
 let body:unknown;
 if(kind==="sources"){
 const endpointRef=form.get("endpointRef"),secretRef=form.get("secretRef"),priority=number("priority",0,1000);
 if(typeof protocol!=="string"||!["RTMP","SRT","HLS","RTSP","Icecast"].includes(protocol)||!alias(endpointRef)||!alias(secretRef,true)||!Number.isInteger(priority))return fail("پروتکل، نام مستعار و اولویت ورودی را بررسی کنید.");
 body={protocol,endpointRef,secretRef,priority,enabled,rowVersion};
 }else{
 const playbackKey=form.get("playbackKey"),width=number("width",1,7680,true),height=number("height",1,4320,true),bitrateKbps=number("bitrateKbps",8,100000,true);
 if(typeof protocol!=="string"||!["HLS","DASH","WebRTC","Icecast"].includes(protocol)||!alias(playbackKey)||[width,height,bitrateKbps].some(x=>x!==null&&!Number.isInteger(x)))return fail("پروتکل، نام مستعار و کیفیت خروجی را بررسی کنید.");
 body={protocol,playbackKey,width,height,bitrateKbps,enabled,rowVersion};
 }
 const base="/tenants/"+context.tenantId+"/streaming/channels/"+channel;
 try{
 const lookup=await api(base+"/manage","GET",undefined,session.access);
 if(!lookup.ok)return fail("کانال قابل دسترسی نیست.");
 const row=await lookup.json();
 if(row.id!==channel||row.status!=="Offline")return fail("برای تغییر تنظیمات ابتدا پخش را متوقف کنید.");
 if(kind==="outputs"&&row.mediaKind==="Audio"&&(form.get("width")!==""||form.get("height")!==""))return fail("خروجی صوتی نباید ابعاد تصویر داشته باشد.");
 const r=await api(base+"/"+kind+(editing?"/"+id:""),editing?"PUT":"POST",body,session.access);
 if(!r.ok)return fail(r.status===409?"تداخل نسخه، وضعیت کانال یا محدودیت ظرفیت؛ صفحه را تازه‌سازی کنید.":r.status===400?"تنظیمات پذیرفته نشد.":"ثبت تنظیمات ناموفق بود.");
 }catch{return fail("ارتباط با سرویس پخش برقرار نشد.");}
 revalidatePath("/modules/live/4");return {error:"",success:"تنظیمات ثبت شد."};
}

export async function manageCredential(_: {error:string;success:string;key:string},form:FormData):Promise<{error:string;success:string;key:string}>{
 const fail=(error:string)=>({error,success:"",key:""});
 const {session,context}=await requireContext();
 if(!(context.roleHints.owner||context.roleHints.platformAdmin)||context.modules.streaming!==true)return fail("دسترسی مجاز نیست.");
 const channel=form.get("channel"),source=form.get("source"),operation=form.get("operation"),version=form.get("rowVersion");
 if(!guid(context.tenantId)||!guid(channel)||!guid(source)||!["rotate","revoke"].includes(String(operation)))return fail("درخواست نامعتبر است.");
 const base="/tenants/"+context.tenantId+"/streaming/channels/"+channel+"/sources/"+source+"/credential";
 try{
 if(operation==="revoke"){
 const r=await api(base,"DELETE",undefined,session.access);
 if(!r.ok)return fail("ابطال کلید انجام نشد.");
 revalidatePath("/modules/live/4");return {error:"",success:"کلید باطل شد.",key:""};
 }
 const days=Number(form.get("days"));
 if(!Number.isInteger(days)||days<1||days>90||(version!==""&&(typeof version!=="string"||! /^[A-Za-z0-9+/]{11}=$/.test(version))))return fail("مدت اعتبار یا نسخه نامعتبر است.");
 const r=await api(base,"POST",{validDays:days,rowVersion:version===""?null:version},session.access);
 if(!r.ok)return fail(r.status===409?"نسخه کلید تغییر کرده است؛ صفحه را تازه‌سازی کنید.":"صدور کلید ناموفق بود.");
 const row=await r.json();
 if(typeof row.streamKey!=="string"||! /^[a-f0-9]{64}$/.test(row.streamKey))return fail("پاسخ صدور کلید معتبر نیست.");
 revalidatePath("/modules/live/4");return {error:"",success:"کلید جدید صادر شد. کلید قبلی دیگر معتبر نیست.",key:row.streamKey};
 }catch{return fail("ارتباط با سرویس برقرار نشد.");}
}

export async function recordingOperation(_: {error:string;success:string},form:FormData):Promise<{error:string;success:string}>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 if(!(context.roleHints.owner||context.roleHints.platformAdmin)||context.modules.streaming!==true||context.modules.library!==true)return fail("دسترسی مجاز نیست.");
 const channel=form.get("channel"),recording=form.get("recording"),operation=form.get("operation"),target=form.get("target");
 if(!guid(context.tenantId)||!guid(channel)||!guid(recording)||!["export","convert"].includes(String(operation))||(operation==="export"&&!guid(target)))return fail("شناسه یا عملیات نامعتبر است.");
 const base="/tenants/"+context.tenantId+"/streaming/channels/"+channel+"/recordings/"+recording;
 try{
 const r=await api(base+(operation==="export"?"/export-intent":"/convert"),"POST",operation==="export"?{contentId:target}:undefined,session.access);
 if(!r.ok)return fail(r.status===429?"سرویس تبدیل مشغول است.":r.status===409?"تداخل وضعیت ضبط یا مقصد.":r.status===404?"ضبط، مقصد یا قابلیت تبدیل در دسترس نیست.":"عملیات ناموفق بود؛ وضعیت آرشیو را بررسی کنید.");
 if(operation==="export"){const x=await r.json();if(x.status!=="IntentRecorded"||x.recording!==recording||x.contentId!==target)return fail("پاسخ ثبت مقصد معتبر نیست.");}
 }catch{return fail("پاسخ عملیات دریافت نشد؛ قبل از تلاش دوباره وضعیت را بررسی کنید.");}
 revalidatePath("/modules/live/3");
 return {error:"",success:operation==="export"?"مقصد ثبت شد؛ هنوز فایل ایجاد نشده است.":"درخواست تبدیل پاسخ موفق دریافت کرد؛ وضعیت فایل را در بانک محتوا بررسی کنید. انتشار خودکار انجام نمی‌شود."};
}
