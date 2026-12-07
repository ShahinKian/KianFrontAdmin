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
