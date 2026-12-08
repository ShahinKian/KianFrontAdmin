"use server";
import {api,guid,requireContext} from "../lib/session";
import {revalidatePath} from "next/cache";
type State={error:string;success:string};
export async function saveCommerce(_:State,form:FormData):Promise<State>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 if(!context.roleHints.platformAdmin||context.modules.commercial!==true||!guid(context.tenantId))return fail("دسترسی مجاز نیست.");
 const str=(k:string)=>{const v=form.get(k);return typeof v==="string"?v.trim():""};
 const integer=(k:string,min:number,max:number)=>{const s=str(k),n=Number(s);return /^\d+$/.test(s)&&Number.isSafeInteger(n)&&n>=min&&n<=max?n:NaN};
 const decimal=(k:string)=>{const s=str(k),n=Number(s);return /^\d{1,15}(\.\d{1,4})?$/.test(s)&&Number.isFinite(n)&&n<=100000000000000?n:NaN};
 const op=str("operation");let path="",body:unknown;
 if(op==="plan"){
 const name=str("name"),currency=str("currency").toUpperCase(),monthlyPrice=decimal("monthlyPrice"),storageLimitBytes=integer("storageLimitBytes",1,Number.MAX_SAFE_INTEGER),centerLimit=integer("centerLimit",1,10000),concurrentSessions=integer("concurrentSessions",1,1000);
 if(!name||name.length>200||! /^[A-Z]{3}$/.test(currency)||![monthlyPrice,storageLimitBytes,centerLimit,concurrentSessions].every(Number.isFinite))return fail("مشخصات طرح معتبر نیست.");
 path="/plans";body={name,currency,monthlyPrice,storageLimitBytes,centerLimit,concurrentSessions};
 }else if(op==="subscribe"){
 const planId=str("planId"),months=integer("months",1,36),currency=str("currency").toUpperCase(),expectedAmount=decimal("expectedAmount"),s=str("startsUtc");
 const start=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)?Date.parse(s+":00Z"):NaN;
 if(!guid(planId)||!Number.isFinite(months)||!Number.isFinite(start)||new Date(start).toISOString().slice(0,16)!==s||! /^[A-Z]{3}$/.test(currency)||!Number.isFinite(expectedAmount))return fail("مشخصات اشتراک معتبر نیست.");
 path="/subscriptions";body={planId,months,startsUtc:new Date(start).toISOString(),expectedCurrency:currency,expectedAmount,expectedFinalAmount:expectedAmount};
 }else if(op==="payment"){
 const id=str("invoice"),amount=decimal("amount"),reference=str("reference");
 if(!guid(id)||!Number.isFinite(amount)||amount<=0||!reference||reference.length>150||form.get("reconciled")!=="on")return fail("مبلغ و مرجع پرداخت مستقل معتبر نیست.");
 path="/invoices/"+id+"/payments";body={amount,reference};
 }else return fail("عملیات نامعتبر است.");
 try{const r=await api("/tenants/"+context.tenantId+"/commercial"+path,"POST",body,session.access);
 if(!r.ok)return fail(r.status===409?"تداخل قیمت، اشتراک یا پرداخت؛ وضعیت را بازخوانی کنید.":r.status===400?"اطلاعات مالی توسط سرور پذیرفته نشد.":"عملیات ناموفق بود.");}
 catch{return fail("پاسخ قطعی دریافت نشد؛ قبل از تکرار عملیات وضعیت را بررسی کنید.");}
 for(const s of [1,2,3])revalidatePath("/modules/commerce/"+s);
 return {error:"",success:"عملیات در سامانه ثبت شد."};
}
