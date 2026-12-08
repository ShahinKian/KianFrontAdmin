"use server";
import {api,guid,requireContext} from "../lib/session";
import {revalidatePath} from "next/cache";
type State={error:string;success:string};
export async function saveClassroom(_:State,form:FormData):Promise<State>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 if(!(context.roleHints.owner||context.roleHints.platformAdmin)||context.modules.learning!==true||!guid(context.tenantId))return fail("دسترسی مجاز نیست.");
 const str=(k:string)=>{const v=form.get(k);return typeof v==="string"?v.trim():""};
 const op=str("operation"),course=str("course"),id=str("session"),version=str("rowVersion"),actor=str("actor");
 const validVersion=!version||/^[A-Za-z0-9+/]{11}=$/.test(version);
 if(!guid(course))return fail("شناسه دوره معتبر نیست.");
 let path="/courses/"+course+"/sessions",method="POST",body:unknown;
 if(op==="create"){
 const title=str("title"),culture=str("culture"),mode=str("mode"),venue=str("venue"),capacity=Number(str("capacity"));
 const utc=(k:string)=>{const v=str(k);if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v))return NaN;const n=Date.parse(v+":00Z");return Number.isFinite(n)&&new Date(n).toISOString().slice(0,16)===v?n:NaN};
 const a=utc("startsUtc"),b=utc("endsUtc");
 if(!title||title.length>300||! /^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$/.test(culture)||culture.length>32||!["Online","Physical","Hybrid"].includes(mode)||(mode==="Online"?venue!=="":!venue||venue.length>500)||!Number.isInteger(capacity)||capacity<1||capacity>1000||!Number.isFinite(a)||!Number.isFinite(b)||a<=Date.now()||b<=a||b-a>43200000)return fail("مشخصات جلسه معتبر نیست.");
 body={title,culture,mode,venue:venue||null,capacity,startsUtc:new Date(a).toISOString(),endsUtc:new Date(b).toISOString()};
 }else{
 if(!guid(id)||!validVersion)return fail("شناسه یا نسخه جلسه معتبر نیست.");
 path+="/"+id;
 if(op==="status"){
 const status=str("status");if(!version||!["Cancelled","Completed"].includes(status))return fail("وضعیت معتبر نیست.");
 path+="/status";method="PUT";body={status,rowVersion:version};
 }else if(op==="attendance"){
 if(!/^[1-9][0-9]{0,15}$/.test(actor)||!Number.isSafeInteger(Number(actor)))return fail("شناسه دانشجو معتبر نیست.");
 path+="/attendance/"+actor;method="PUT";body={present:form.get("present")==="true",rowVersion:version||null};
 }else if(op==="link"){
 const channel=str("channel");if(!guid(channel)||context.modules.streaming!==true)return fail("کانال معتبر نیست.");
 path+="/live/"+channel;method="PUT";
 }else if(op==="policy"){
 path+="/interactive/policy";method="PUT";body={enabled:form.get("enabled")==="on",studentPublish:form.get("studentPublish")==="on",rowVersion:version||null};
 }else if(op==="close"){path+="/interactive/runtime/close";}
 else if(op==="remove"||op==="revoke"){
 if(!/^[1-9][0-9]{0,15}$/.test(actor)||!Number.isSafeInteger(Number(actor)))return fail("شناسه شرکت‌کننده معتبر نیست.");
 path+="/interactive/runtime/participants/"+actor+"/"+op;
 }else if(op==="captureStart"){
 if(form.get("rights")!=="on")return fail("اطلاع‌رسانی و حقوق ضبط باید تأیید شوند.");
 path+="/interactive/capture/start";body={noticeAndRightsConfirmed:true};
 }else if(op==="captureStop"){path+="/interactive/capture/stop";}
 else return fail("عملیات نامعتبر است.");
 }
 try{const r=await api("/tenants/"+context.tenantId+"/learning"+path,method,body,session.access);
 if(!r.ok)return fail(r.status===409?"تداخل نسخه، زمان یا وضعیت؛ صفحه را تازه‌سازی کنید.":r.status===400?"اطلاعات معتبر نیست.":"عملیات تأیید نشد؛ وضعیت سرور را بررسی کنید و درخواست ضبط را خودکار تکرار نکنید.");
 }catch{return fail("پاسخ قطعی دریافت نشد؛ پیش از تکرار وضعیت را بررسی کنید.");}
 revalidatePath("/modules/learning/2");return {error:"",success:op==="captureStart"?"درخواست ضبط پذیرفته شد؛ ضبط واقعی هنوز تأیید نشده است.":op==="close"||op==="remove"?"درخواست توسط سرویس پذیرفته شد؛ اعتبار توکن قبلی ممکن است باقی باشد.":"عملیات ثبت شد."};
}
