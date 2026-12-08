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
 let path="",body:unknown;const name=str("name"),id=form.get("id");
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
 }else if(op==="approve"||op==="deactivate"){
 if(!guid(id)||(op==="approve"&&!admin))return fail("عملیات مجاز نیست.");
 path="/campaigns/"+id+"/"+op;
 }else return fail("عملیات نامعتبر است.");
 try{const r=await api("/tenants/"+context.tenantId+"/advertising"+path,"POST",body,session.access);if(!r.ok)return fail(r.status===409?"تداخل در ثبت اطلاعات.":r.status===400?"اطلاعات توسط سرور پذیرفته نشد.":"عملیات ناموفق بود؛ دسترسی و وضعیت را بررسی کنید.");}
 catch{return fail("ارتباط با سرویس تبلیغات برقرار نشد.");}
 revalidatePath("/modules/advertising/1");revalidatePath("/modules/advertising/2");revalidatePath("/modules/advertising/3");
 return {error:"",success:"عملیات با موفقیت ثبت شد."};
}
