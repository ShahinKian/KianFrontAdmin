"use server";
import {api,guid,requireContext} from "../lib/session";
import {revalidatePath} from "next/cache";
type State={error:string;success:string;trace?:{id:string;userId:number;contentId:string;assetId:string;centerId:string;startedUtc:string;expiresUtc:string;endedUtc:string|null}};
export async function saveProtection(_:State,form:FormData):Promise<State>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 const admin=context.roleHints.platformAdmin;
 if(!(admin||context.roleHints.owner)||context.modules.library!==true||!guid(context.tenantId))return fail("دسترسی مجاز نیست.");
 const str=(k:string)=>{const x=form.get(k);return typeof x==="string"?x.trim():""};
 const checked=(k:string)=>form.get(k)==="on";
 const op=str("operation"),id=str("id"),version=str("rowVersion"),requestId=str("requestId");
 if(version&&!/^[A-Za-z0-9+/]{11}=$/.test(version))return fail("نسخه نامعتبر است.");
 if(!admin&&op!=="watermark")return fail("فقط مدیر پلتفرم مجاز است.");
 let path="",method="POST",body:unknown;
 const schemes={widevine:checked("widevine"),playReady:checked("playReady"),fairPlay:checked("fairPlay")};
 if(op==="policy"){
 const required=checked("required"),confirmBlockingPlayback=checked("confirmBlockingPlayback");
 if(required&&(!Object.values(schemes).some(Boolean)||!confirmBlockingPlayback))return fail("سامانه DRM و تأیید توقف پخش قدیمی الزامی است.");
 path="/drm/policy";method="PUT";body={required,...schemes,confirmBlockingPlayback,rowVersion:version||null};
 }else if(op==="watermark"){
 const opacityPercent=Number(str("opacityPercent")),moveIntervalSeconds=Number(str("moveIntervalSeconds"));
 if(!Number.isInteger(opacityPercent)||opacityPercent<15||opacityPercent>70||!Number.isInteger(moveIntervalSeconds)||moveIntervalSeconds<10||moveIntervalSeconds>60)return fail("تنظیمات واترمارک معتبر نیست.");
 path="/playback-watermark/";method="PUT";body={enabled:checked("enabled"),opacityPercent,moveIntervalSeconds,rowVersion:version||null};
 }else if(op==="trace"){
 const code=str("code");if(!/^[a-fA-F0-9]{32}$/.test(code))return fail("کد واترمارک معتبر نیست.");
 path="/playback-watermark/trace";body={code};
 }else if(op==="register"||op==="pack"){
 const assetId=str("assetId"),providerCode=str("providerCode"),scheme=str("scheme"),providerPackageRef=str("providerPackageRef");
 if(!guid(assetId)||! /^[A-Za-z0-9-]{1,40}$/.test(providerCode)||!["cenc","cbcs"].includes(scheme)||!Object.values(schemes).some(Boolean)||(schemes.fairPlay&&scheme!=="cbcs"))return fail("مشخصات بسته معتبر نیست.");
 if(op==="register"){
 if(!/^[A-Za-z0-9_.-]{1,200}$/.test(providerPackageRef))return fail("مرجع بسته معتبر نیست.");
 path="/drm/packages";body={assetId,providerCode,scheme,providerPackageRef,...schemes};
 }else{if(!guid(requestId))return fail("شناسه درخواست معتبر نیست.");path="/drm/packaging/jobs";body={requestId,assetId,providerCode,scheme,...schemes};}
 }else if(op==="verifyQueue"){
 if(!guid(id)||!guid(requestId)||!version)return fail("شناسه یا نسخه بسته معتبر نیست.");
 path="/drm/verification/jobs";body={requestId,packageId:id,rowVersion:version};
 }else if(op==="revokePackage"){
 if(!guid(id)||!version)return fail("شناسه یا نسخه بسته معتبر نیست.");
 path="/drm/packages/"+id+"/revoke";body={rowVersion:version};
 }else if(["packCancel","packRetry","verifyCancel","verifyRetry"].includes(op)){
 if(!guid(id)||!version||(op==="verifyRetry"&&!guid(requestId)))return fail("شناسه یا نسخه عملیات معتبر نیست.");
 path="/drm/"+(op.startsWith("pack")?"packaging":"verification")+"/jobs/"+id+"/"+(op.endsWith("Cancel")?"cancel":"retry");body={rowVersion:version,...(op==="verifyRetry"?{requestId}:{})};
 }else return fail("عملیات نامعتبر است.");
 try{const r=await api("/tenants/"+context.tenantId+path,method,body,session.access);
 if(!r.ok)return fail(r.status===409?"تداخل نسخه یا وضعیت؛ اطلاعات را بازخوانی کنید.":r.status===429?"ظرفیت صف تکمیل شده است.":r.status===503?"سرویس یا ارائه‌دهنده فعال نیست.":"عملیات ناموفق بود.");
 if(op==="trace"){const x=await r.json();if(!x||!guid(x.id)||!guid(x.contentId)||!guid(x.assetId)||!guid(x.centerId)||!Number.isSafeInteger(x.userId)||x.userId<=0||typeof x.startedUtc!=="string"||typeof x.expiresUtc!=="string"||(x.endedUtc!==null&&typeof x.endedUtc!=="string"))return fail("پاسخ رهگیری معتبر نیست.");
 return {error:"",success:"نتیجه رهگیری ثبت شد.",trace:{id:x.id,userId:x.userId,contentId:x.contentId,assetId:x.assetId,centerId:x.centerId,startedUtc:x.startedUtc,expiresUtc:x.expiresUtc,endedUtc:x.endedUtc}};}
 }catch{return fail("پاسخ قطعی دریافت نشد؛ قبل از تکرار وضعیت را بررسی کنید.");}
 for(const s of [5,6,7])revalidatePath("/modules/media/"+s);
 return {error:"",success:"عملیات ثبت شد؛ ثبت درخواست به معنی اجرای موفق پردازش یا پخش نیست."};
}
