"use server";
import {api,guid,requireContext} from "../lib/session";
import {revalidatePath} from "next/cache";
type State={error:string;success:string};
export async function saveGlobalCommerce(_:State,form:FormData):Promise<State>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 if(!context.roleHints.platformAdmin||context.modules.commercial!==true||!guid(context.tenantId))return fail("دسترسی مجاز نیست.");
 const str=(k:string)=>{const v=form.get(k);return typeof v==="string"?v.trim():""};
 const checked=(k:string)=>form.get(k)==="on";
 const decimal=(k:string,digits=4)=>{const s=str(k),n=Number(s);return new RegExp("^\\d{1,15}(\\.\\d{1,"+digits+"})?$").test(s)&&Number.isFinite(n)&&n<=100000000000000?n:NaN};
 const utc=(k:string)=>{const s=str(k);if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s))return null;const t=Date.parse(s+":00Z");return Number.isFinite(t)&&new Date(t).toISOString().slice(0,16)===s?new Date(t).toISOString():null};
 const op=str("operation"),country=str("country").toUpperCase(),currency=str("currency").toUpperCase(),planId=str("planId"),id=str("id"),version=str("rowVersion");
 const cv=/^[A-Z]{3}$/.test(currency),cc=/^[A-Z]{2}$/.test(country),vv=/^[A-Za-z0-9+/]{11}=$/.test(version);
 let path="",method="POST",body:unknown;
 if(op==="market"){
 const reference=str("reference");if(!cc||!cv||!reference||reference.length>150||(version&&!vv))return fail("مشخصات بازار معتبر نیست.");
 path="/markets/"+country+"/"+currency;method="PUT";body={enabled:checked("enabled"),allowBasePrice:checked("allowBasePrice"),reference,rowVersion:version||null};
 }else if(op==="price"||op==="rule"||op==="coupon"){
 const startsUtc=utc("startsUtc"),endsUtc=utc("endsUtc");
 if(!startsUtc||(str("endsUtc")&&!endsUtc)||(endsUtc&&endsUtc<=startsUtc))return fail("بازه زمانی معتبر نیست.");
 if(op==="price"){
 const monthlyPrice=decimal("monthlyPrice");if(!guid(planId)||!cc||!cv||!Number.isFinite(monthlyPrice))return fail("تعرفه معتبر نیست.");
 path="/plans/"+planId+"/prices";body={country,currency,monthlyPrice,startsUtc,endsUtc};
 }else if(op==="rule"){
 const discountKind=str("discountKind"),discountValue=decimal("discountValue"),taxPercent=decimal("taxPercent");
 if(!guid(planId)||!cv||(country&&!cc)||!["None","Percent","Fixed"].includes(discountKind)||!Number.isFinite(discountValue)||!Number.isFinite(taxPercent)||taxPercent>100||(discountKind==="None"&&discountValue!==0)||(discountKind==="Percent"&&discountValue>100))return fail("قاعده تخفیف یا مالیات معتبر نیست.");
 path="/charge-rules";body={planId,country:country||null,currency,discountKind,discountValue,taxPercent,startsUtc,endsUtc};
 }else{
 const ruleId=str("ruleId"),code=str("code").toUpperCase(),maxUses=Number(str("maxUses"));
 if(!guid(ruleId)||! /^[A-Z0-9-]{4,40}$/.test(code)||!Number.isInteger(maxUses)||maxUses<1||maxUses>1000000||!endsUtc)return fail("کوپن معتبر نیست.");
 path="/coupons";body={ruleId,code,maxUses,startsUtc,endsUtc};
 }
 }else if(op==="couponEnabled"){
 if(!guid(id)||!vv)return fail("نسخه کوپن معتبر نیست.");
 path="/coupons/"+id+"/enabled";method="PUT";body={enabled:checked("enabled"),rowVersion:version};
 }else if(op==="rate"){
 const baseCurrency=str("baseCurrency").toUpperCase(),quoteCurrency=str("quoteCurrency").toUpperCase(),rate=decimal("rate",12),source=str("source"),effectiveUtc=utc("effectiveUtc");
 if(!/^[A-Z]{3}$/.test(baseCurrency)||! /^[A-Z]{3}$/.test(quoteCurrency)||baseCurrency===quoteCurrency||!Number.isFinite(rate)||rate<=0||rate>1000000000000||!source||source.length>100||!effectiveUtc)return fail("نرخ ارز معتبر نیست.");
 path="/exchange-rates";body={baseCurrency,quoteCurrency,rate,source,effectiveUtc};
 }else if(["intentCreate","intentCancel","intentExpire"].includes(op)){
 const invoice=str("invoice"),intent=str("intent");
 if(!guid(invoice))return fail("شناسه صورتحساب معتبر نیست.");
 path="/invoices/"+invoice+"/payment-intents";
 if(op==="intentExpire"){path+="/expire";}
 else{
 if(!guid(intent))return fail("شناسه درخواست معتبر نیست.");path+="/"+intent;method="PUT";
 if(op==="intentCancel"){if(!vv)return fail("نسخه درخواست معتبر نیست.");path+="/cancel";body={rowVersion:version};}
 else{const expectedAmount=decimal("expectedAmount");if(!cv||!Number.isFinite(expectedAmount)||expectedAmount<=0)return fail("مانده معتبر نیست.");body={expectedAmount,expectedCurrency:currency};}
 }
 }else return fail("عملیات نامعتبر است.");
 try{const r=await api("/tenants/"+context.tenantId+"/commercial"+path,method,body,session.access);
 if(!r.ok)return fail(r.status===409?"تداخل نسخه، قیمت یا وضعیت؛ اطلاعات را بازخوانی کنید.":r.status===400?"اطلاعات توسط سرویس مالی پذیرفته نشد.":r.status===503?"سرویس فعال نیست.":"عملیات ناموفق بود.");}
 catch{return fail("پاسخ قطعی دریافت نشد؛ قبل از تکرار وضعیت را بررسی کنید.");}
 for(const s of [1,2,3,4,5,6,7])revalidatePath("/modules/commerce/"+s);
 return {error:"",success:"عملیات ثبت شد؛ هیچ وجهی به صورت آنلاین منتقل نشده است."};
}
