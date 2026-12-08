"use server";
import {api,guid,requireContext} from "../lib/session";
import {revalidatePath} from "next/cache";
type State={error:string;success:string};
export async function saveDomain(_:State,form:FormData):Promise<State>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 if(!context.roleHints.platformAdmin||context.modules.portal!==true||!guid(context.tenantId))return fail("دسترسی مجاز نیست.");
 const op=form.get("operation"),id=form.get("id"),raw=form.get("host");
 let path="/domains",method="POST",body:unknown;
 if(op==="add"){
 const host=typeof raw==="string"?raw.trim().toLowerCase().replace(/\.$/,""):"";
 if(host.length>253||!host.includes(".")||!host.split(".").every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x))||!/[a-z]/.test(host.split(".").at(-1)??""))return fail("نام دامنه معتبر نیست؛ فقط نام میزبان ASCII بدون پروتکل یا مسیر وارد کنید.");
 body={host};
 }else if(op==="verify"||op==="remove"){
 if(!guid(id)||form.get("confirmed")!=="on")return fail("تأیید عملیات الزامی است.");
 path+="/"+id;
 if(op==="verify"){path+="/verified";method="PUT";}else method="DELETE";
 }else return fail("عملیات نامعتبر است.");
 try{const r=await api("/tenants/"+context.tenantId+"/portal"+path,method,body,session.access);
 if(!r.ok)return fail(r.status===409?"دامنه قبلاً ثبت شده است.":r.status===400?"نام دامنه پذیرفته نشد.":"عملیات ناموفق بود؛ دسترسی و تنظیمات پورتال را بررسی کنید.");}
 catch{return fail("پاسخ قطعی دریافت نشد؛ قبل از تکرار وضعیت را بررسی کنید.");}
 revalidatePath("/modules/branding/3");return {error:"",success:op==="verify"?"علامت تأیید مدیریتی ثبت شد؛ DNS و HTTPS توسط سامانه آزمایش نشده‌اند.":"عملیات ثبت شد."};
}
