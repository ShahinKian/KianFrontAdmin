"use server";
import {api,guid,requireContext} from "../lib/session";
import {revalidatePath} from "next/cache";
type State={error:string;success:string};
export async function saveNotification(_:State,form:FormData):Promise<State>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 if(context.modules.notifications!==true||!guid(context.tenantId))return fail("دسترسی مجاز نیست.");
 const op=form.get("operation"),id=form.get("id");
 if(!guid(id)||id==="00000000-0000-0000-0000-000000000000")return fail("شناسه اعلان معتبر نیست.");
 let path="/"+id+"/read",body:unknown;
 if(op==="dispatch"){
 if(!context.roleHints.platformAdmin)return fail("دسترسی مجاز نیست.");
 const raw=form.get("recipientId"),title=form.get("title"),message=form.get("body");
 if(typeof raw!=="string"||! /^[1-9][0-9]{0,15}$/.test(raw)||!Number.isSafeInteger(Number(raw))||typeof title!=="string"||!title.trim()||title.length>200||typeof message!=="string"||!message.trim()||message.length>2000)return fail("گیرنده، عنوان یا متن معتبر نیست.");
 path="/dispatch/"+id;body={recipientId:Number(raw),title:title.trim(),body:message.trim()};
 }else if(op!=="read")return fail("عملیات نامعتبر است.");
 try{const r=await api("/tenants/"+context.tenantId+"/notifications"+path,"PUT",body,session.access);
 if(!r.ok)return fail(r.status===429?"محدودیت ارسال ساعتی؛ بعداً تلاش کنید.":r.status===409?"تداخل شناسه یا ظرفیت صندوق پیام.":r.status===404?"اعلان یا عضو مجاز یافت نشد.":"عملیات ناموفق بود.");}
 catch{return fail("پاسخ قطعی دریافت نشد؛ قبل از ارسال مجدد وضعیت را بررسی کنید.");}
 revalidatePath("/","layout");return {error:"",success:op==="dispatch"?"اعلان در صندوق گیرنده ثبت شد.":"اعلان خوانده شد."};
}
