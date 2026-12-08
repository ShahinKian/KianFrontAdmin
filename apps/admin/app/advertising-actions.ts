"use server";
import {api,guid,requireContext} from "../lib/session";
import {revalidatePath} from "next/cache";
type State={error:string;success:string};
export async function saveAdvertising(_:State,form:FormData):Promise<State>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 const admin=context.roleHints.platformAdmin;
 if(!(admin||context.roleHints.owner)||context.modules.advertising!==true||!guid(context.tenantId))return fail("دسترسی مجاز نیست.");
 const op=form.get("operation"),str=(k:string)=>{const v=form.get(k);return typeof v==="string"?v.trim():""};
 const integer=(k:string,min:number,max:number)=>{const v=str(k),n=Number(v);return /^\d+$/.test(v)&&Number.isSafeInteger(n)&&n>=min&&n<=max?n:NaN};
 const decimal=(k:string)=>{const v=str(k),n=Number(v);return /^\d{1,12}(\.\d{1,4})?$/.test(v)&&Number.isFinite(n)?n:NaN};
 const utc=(k:string)=>{const v=str(k);if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v))return null;const t=Date.parse(v+":00Z");return Number.isFinite(t)&&new Date(t).toISOString().slice(0,16)===v?new Date(t).toISOString():null};
 let path="",method="POST",body:unknown;const name=str("name"),id=form.get("id");
 if(op==="advertiser"){
 const industry=str("industry"),platform=form.get("platform")==="on";
 if(!name||name.length>200||industry.length>100||(platform&&!admin))return fail("مشخصات آگهی‌دهنده معتبر نیست.");
 path="/advertisers";body={name,industry,ownerTenantId:platform?null:context.tenantId};
 }else if(op==="campaign"){
 const advertiserId=form.get("advertiserId"),startUtc=utc("startUtc"),endUtc=utc("endUtc"),weight=integer("weight",1,1000),priority=integer("priority",0,1000),budget=decimal("budget"),unitPrice=decimal("unitPrice"),currency=str("currency").toUpperCase(),pricingModel=str("pricingModel"),maxImpressions=str("maxImpressions")===""?null:integer("maxImpressions",1,2147483647);
 if(!guid(advertiserId)||!name||name.length>200||!startUtc||!endUtc||endUtc<=startUtc||![weight,priority,budget,unitPrice].every(Number.isFinite)||(maxImpressions!==null&&!Number.isFinite(maxImpressions))||! /^[A-Z]{3}$/.test(currency)||!["CPM","CPC","CPV","CPCV","Fixed"].includes(pricingModel))return fail("مشخصات کمپین معتبر نیست.");
 path="/campaigns";body={advertiserId,name,startUtc,endUtc,weight,priority,budget,unitPrice,currency,pricingModel,maxImpressions};
 }else if(op==="category"){
 const parent=str("parentId");
 if(!admin||!name||name.length>150||(parent&&!guid(parent)))return fail("دسته‌بندی معتبر نیست.");
 path="/categories";body={name,parentId:parent||null};
 }else if(op==="creative"){
 const mediaKind=str("mediaKind"),mediaKey=str("mediaKey"),durationSeconds=integer("durationSeconds",1,300);
 if(!guid(id)||!name||name.length>200||!["Audio","Video","Image"].includes(mediaKind)||!Number.isFinite(durationSeconds)||mediaKey.length>500||!mediaKey.toLowerCase().startsWith("tenants/"+context.tenantId.toLowerCase()+"/")||mediaKey.includes("..")||mediaKey.includes("\\")||! /^[A-Za-z0-9_./-]+$/.test(mediaKey))return fail("مشخصات آگهی یا کلید فایل معتبر نیست.");
 path="/campaigns/"+id+"/creatives";body={name,mediaKind,mediaKey,durationSeconds};
 }else if(op==="target"){
 const center=str("centerId"),category=str("categoryId"),placement=str("placement");
 if(!guid(id)||(center&&!guid(center))||(category&&!guid(category))||!["Any","Pre","Mid","Post","Banner","Overlay","Pause","Live"].includes(placement))return fail("هدف‌گیری معتبر نیست.");
 path="/campaigns/"+id+"/targets";body={centerId:center||null,categoryId:category||null,placement,excluded:form.get("excluded")==="on"};
 }else if(op==="approveCreative"||op==="deactivateCreative"){
 if(!guid(id)||(op==="approveCreative"&&!admin))return fail("عملیات مجاز نیست.");
 path="/creatives/"+id+"/"+(op==="approveCreative"?"approve":"deactivate");
 }else if(op==="policy"){
 const center=form.get("centerId"),mode=str("mode"),platformShare=integer("platformShare",0,100),midRollSeconds=integer("midRollSeconds",0,86400),minContentSeconds=integer("minContentSeconds",0,2147483647),maxAdSeconds=integer("maxAdSeconds",1,300),frequencyCap=integer("frequencyCap",0,10000);
 if(!admin||!guid(center)||!["PlatformExclusive","TenantExclusive","Shared","PlatformPriority","TenantPriority","AdFree"].includes(mode)||![platformShare,midRollSeconds,minContentSeconds,maxAdSeconds,frequencyCap].every(Number.isFinite)||(midRollSeconds>0&&midRollSeconds<60))return fail("سیاست تبلیغات معتبر نیست.");
 path="/centers/"+center+"/policy";method="PUT";body={mode,platformShare,midRollSeconds,minContentSeconds,maxAdSeconds,frequencyCap,maxAdsPerBreak:1,enabled:form.get("enabled")==="on",preRoll:form.get("preRoll")==="on",postRoll:form.get("postRoll")==="on"};
 }else if(op==="contract"||op==="exclusive"){
 const advertiserId=form.get("advertiserId"),startUtc=utc("startUtc"),endUtc=utc("endUtc");
 if(!admin||!guid(advertiserId)||!startUtc||!endUtc||endUtc<=startUtc)return fail("مشخصات قرارداد معتبر نیست.");
 if(op==="contract"){
 const campaignId=form.get("id"),platformRevenuePercent=decimal("platformRevenuePercent"),contractValue=decimal("contractValue"),currency=str("currency").toUpperCase();
 if(!guid(campaignId)||!Number.isFinite(platformRevenuePercent)||platformRevenuePercent>100||!Number.isFinite(contractValue)||! /^[A-Z]{3}$/.test(currency))return fail("مبلغ، سهم درآمد یا ارز معتبر نیست.");
 path="/contracts";body={advertiserId,campaignId,startUtc,endUtc,platformRevenuePercent,contractValue,currency};
 }else{
 const centerId=str("centerId"),categoryId=str("categoryId"),placement=str("placement");
 if((centerId&&!guid(centerId))||(categoryId&&!guid(categoryId))||!["Any","Pre","Mid","Post","Banner","Overlay","Pause","Live"].includes(placement))return fail("محدوده انحصار نامعتبر است.");
 path="/exclusivity";body={advertiserId,startUtc,endUtc,centerId:centerId||null,categoryId:categoryId||null,placement};
 }
 }else if(op==="production"){
 const advertiserId=form.get("advertiserId"),brief=str("brief");
 if(!guid(advertiserId)||!brief||brief.length>4000)return fail("مشخصات سفارش معتبر نیست.");
 path="/production-orders";body={advertiserId,brief};
 }else if(op==="approve"||op==="deactivate"){
 if(!guid(id)||(op==="approve"&&!admin))return fail("عملیات مجاز نیست.");
 path="/campaigns/"+id+"/"+op;
 }else return fail("عملیات نامعتبر است.");
 try{const r=await api("/tenants/"+context.tenantId+"/advertising"+path,method,body,session.access);if(!r.ok)return fail(r.status===409?"تداخل در ثبت اطلاعات.":r.status===400?"اطلاعات توسط سرور پذیرفته نشد.":"عملیات ناموفق بود؛ دسترسی و وضعیت را بررسی کنید.");}
 catch{return fail("ارتباط با سرویس تبلیغات برقرار نشد.");}
 revalidatePath("/modules/advertising/1");revalidatePath("/modules/advertising/2");revalidatePath("/modules/advertising/3");revalidatePath("/modules/advertising/4");revalidatePath("/modules/advertising/5");
 return {error:"",success:"عملیات با موفقیت ثبت شد."};
}
