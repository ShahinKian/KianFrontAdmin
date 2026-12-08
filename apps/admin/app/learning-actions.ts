"use server";
import {api,guid,requireContext} from "../lib/session";
import {revalidatePath} from "next/cache";
type State={error:string;success:string};
export async function saveLearning(_:State,form:FormData):Promise<State>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 if(!(context.roleHints.owner||context.roleHints.platformAdmin)||context.modules.learning!==true||!guid(context.tenantId))return fail("دسترسی مجاز نیست.");
 const op=form.get("operation"),course=form.get("course"),center=form.get("center"),module=form.get("module");
 const str=(k:string)=>{const v=form.get(k);return typeof v==="string"?v.trim():""};
 const title=str("title"),position=Number(str("position"));
 let path="",method="POST",body:unknown;
 if(op==="course"){
 const description=str("description"),culture=str("culture");
 if(!guid(center)||!title||title.length>300||description.length>4000||! /^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$/.test(culture)||culture.length>32)return fail("مشخصات دوره معتبر نیست.");
 path="/centers/"+center+"/courses";body={title,description,culture};
 }else{
 if(!guid(course))return fail("شناسه دوره معتبر نیست.");
 const base="/courses/"+course;
 if(op==="instructor"||op==="removeInstructor"||op==="enroll"||op==="revokeEnrollment"||op==="verify"||op==="revokeCompletion"){
 const actor=str("actor");
 if(!/^[1-9][0-9]{0,15}$/.test(actor)||!Number.isSafeInteger(Number(actor)))return fail("شناسه حساب معتبر نیست.");
 if(op==="instructor"||op==="removeInstructor"){
 const displayName=str("displayName"),role=str("role");
 if(op==="instructor"&&(!displayName||displayName.length>200||!["Instructor","Assistant"].includes(role)))return fail("مشخصات مدرس معتبر نیست.");
 path=base+"/instructors/"+actor;method=op==="instructor"?"PUT":"DELETE";body=op==="instructor"?{displayName,role}:undefined;
 }else if(op==="enroll"||op==="revokeEnrollment"){
 path=base+"/enrollments/"+actor;method=op==="enroll"?"PUT":"DELETE";
 if(op==="enroll"){
 const utc=(k:string)=>{const v=str(k);if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v))return NaN;const n=Date.parse(v+":00Z");return Number.isFinite(n)&&new Date(n).toISOString().slice(0,16)===v?n:NaN};
 const a=utc("startsUtc"),b=utc("endsUtc"),version=str("rowVersion");
 if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a||b<=Date.now()||b-a>366*86400000||(version&&! /^[A-Za-z0-9+/]{11}=$/.test(version)))return fail("بازه ثبت‌نام یا نسخه معتبر نیست.");
 body={startsUtc:new Date(a).toISOString(),endsUtc:new Date(b).toISOString(),rowVersion:version||null};
 }
 }else{
 path=base+"/completions/"+actor+(op==="revokeCompletion"?"/revoke":"");
 const reason=str("reason");if(op==="revokeCompletion"&&(!reason||reason.length>500))return fail("دلیل ابطال الزامی است.");
 body=op==="revokeCompletion"?{reason}:undefined;
 }
 }else if(op==="prerequisite"||op==="removePrerequisite"){
 const required=str("required");if(!guid(required)||required===course)return fail("پیش‌نیاز معتبر نیست.");
 path=base+"/prerequisites/"+required;method=op==="prerequisite"?"PUT":"DELETE";
 }else if(op==="release"){
 const lesson=str("lesson"),delayDays=Number(str("delayDays"));
 if(!guid(lesson)||! /^\d+$/.test(str("delayDays"))||!Number.isInteger(delayDays)||delayDays<0||delayDays>365)return fail("زمان آزادسازی معتبر نیست.");
 path=base+"/lessons/"+lesson+"/release";method="PUT";body={delayDays};
 }else if(op==="status"){
 const status=str("status"),rowVersion=str("rowVersion");
 if(!["Published","Archived"].includes(status)||! /^[A-Za-z0-9+/]{11}=$/.test(rowVersion))return fail("وضعیت یا نسخه دوره معتبر نیست.");
 path=base+"/status";method="PUT";body={status,rowVersion};
 }else if(op==="module"||op==="lesson"){
 if(!title||title.length>300||! /^\d+$/.test(str("position"))||!Number.isInteger(position)||position<1||position>1000)return fail("عنوان یا ترتیب معتبر نیست.");
 if(op==="module"){path=base+"/modules";body={title,position};}
 else{
 const kind=str("kind"),contentId=str("contentId");
 if(!guid(module)||!["Audio","Video","Offline"].includes(kind)||(kind==="Offline"?contentId!=="":!guid(contentId)))return fail("نوع درس یا محتوای مرتبط معتبر نیست.");
 path=base+"/modules/"+module+"/lessons";body={title,kind,contentId:contentId||null,position};
 }
 }else return fail("عملیات نامعتبر است.");
 }
 try{const r=await api("/tenants/"+context.tenantId+"/learning"+path,method,body,session.access);
 if(!r.ok)return fail(r.status===409?"تداخل نسخه، وضعیت دوره یا ظرفیت؛ صفحه را تازه‌سازی کنید.":r.status===400?"اطلاعات توسط سرور پذیرفته نشد.":"عملیات ناموفق بود؛ دسترسی و محتوا را بررسی کنید.");
 }catch{return fail("ارتباط با سرویس آموزش برقرار نشد.");}
 revalidatePath("/modules/learning/1");return {error:"",success:"عملیات با موفقیت ثبت شد."};
}

export async function saveLearningCatalog(_:State,form:FormData):Promise<State>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 if(!(context.roleHints.owner||context.roleHints.platformAdmin)||context.modules.learning!==true||!guid(context.tenantId))return fail("دسترسی مجاز نیست.");
 const str=(k:string)=>{const v=form.get(k);return typeof v==="string"?v.trim():""};
 const op=str("operation"),course=str("course"),center=str("center"),pathId=str("pathId"),target=str("target"),title=str("title"),culture=str("culture"),version=str("rowVersion");
 const validCulture=/^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$/.test(culture)&&culture.length<=32;
 const validVersion=!version||/^[A-Za-z0-9+/]{11}=$/.test(version);
 let path="",method="PUT",body:unknown;
 if(op==="pathCreate"){
 if(!guid(center)||!title||title.length>300||!validCulture)return fail("مشخصات مسیر معتبر نیست.");
 path="/centers/"+center+"/paths";method="POST";body={title,culture};
 }else if(op==="pathAdd"||op==="pathPublish"){
 if(!guid(pathId))return fail("شناسه مسیر معتبر نیست.");
 if(op==="pathAdd"){
 const position=Number(str("position"));
 if(!guid(course)||!/^\d+$/.test(str("position"))||!Number.isInteger(position)||position<1||position>100)return fail("دوره یا ترتیب معتبر نیست.");
 path="/paths/"+pathId+"/courses/"+course;body={position};
 }else{
 if(!version||!validVersion)return fail("نسخه مسیر معتبر نیست.");
 path="/paths/"+pathId+"/publish";method="POST";body={rowVersion:version};
 }
 }else if(op==="translation"){
 const kind=str("kind"),description=str("description");
 if(!guid(course)||!validCulture||!validVersion||!title||title.length>300||description.length>4000||!["course","module","lesson"].includes(kind)||(kind!=="course"&&!guid(target)))return fail("ترجمه معتبر نیست.");
 path="/courses/"+course+(kind==="course"?"":"/"+(kind==="module"?"modules":"lessons")+"/"+target)+"/translations/"+encodeURIComponent(culture);
 body=kind==="course"?{title,description,rowVersion:version||null}:{title,rowVersion:version||null};
 }else if(op==="offer"||op==="confirm"){
 const currency=str("currency").toUpperCase(),amountText=str("amount"),amount=Number(amountText);
 if(!/^[A-Z]{3}$/.test(currency)||!/^\d{1,15}(\.\d{1,4})?$/.test(amountText)||!Number.isFinite(amount)||amount>100000000000000)return fail("مبلغ یا ارز معتبر نیست.");
 if(op==="offer"){
 const accessDays=Number(str("accessDays"));
 if(!guid(course)||!Number.isInteger(accessDays)||accessDays<1||accessDays>366||!validVersion)return fail("مدت دسترسی یا نسخه معتبر نیست.");
 path="/courses/"+course+"/offers/"+currency;body={amount,accessDays,enabled:form.get("enabled")==="on",rowVersion:version||null};
 }else{
 const order=str("order"),reference=str("reference");
 if(!context.roleHints.platformAdmin||!guid(order)||amount<=0||!reference||reference.length>150||form.get("reconciled")!=="on")return fail("تأیید پرداخت فقط پس از تطبیق مستقل و با مجوز مدیر انجام می‌شود.");
 path="/orders/"+order+"/confirm";body={amount,currency,reference};
 }
 }else return fail("عملیات نامعتبر است.");
 try{const r=await api("/tenants/"+context.tenantId+"/learning"+path,method,body,session.access);
 if(!r.ok)return fail(r.status===409?"تداخل نسخه، وضعیت یا شرایط دوره؛ صفحه را تازه‌سازی کنید.":r.status===400?"اطلاعات توسط سرور پذیرفته نشد.":"عملیات ناموفق بود؛ دسترسی و تنظیمات سرویس را بررسی کنید.");
 }catch{return fail("پاسخ سرویس دریافت نشد؛ پیش از تکرار وضعیت را بررسی کنید.");}
 for(const section of [1,4,5])revalidatePath("/modules/learning/"+section);
 return {error:"",success:"عملیات با موفقیت ثبت شد."};
}
