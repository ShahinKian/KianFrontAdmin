"use server";
import {revalidatePath} from "next/cache";
import {api,guid} from "../lib/session";
import {platformSession} from "../lib/management";
export type ManagementState={error:string;success:string};
const error=(message:string):ManagementState=>({error:message,success:""});
export async function createTenant(_:ManagementState,form:FormData):Promise<ManagementState>{
 const s=await platformSession();const name=form.get("name"),description=form.get("description"),owner=form.get("owner");
 if(typeof name!=="string"||!name.trim()||name.length>100||typeof description!=="string"||description.length>1000||typeof owner!=="string"||!/^[1-9][0-9]{0,15}$/.test(owner)||!Number.isSafeInteger(Number(owner)))return error("نام، توضیحات و شناسه عددی مالک را بررسی کنید.");
 try{const r=await api("/tenants/","POST",{name:name.trim(),description,ownerUserId:Number(owner)},s.access);if(r.status!==201)return error(r.status===401?"نشست منقضی شده است.":r.status===400?"اطلاعات یا مالک فعال معتبر نیست.":"ثبت مشتری ناموفق بود.")}catch{return error("ارتباط با سرور برقرار نشد. پیش از تلاش مجدد، فهرست مشتریان را بررسی کنید.")}
 revalidatePath("/management");revalidatePath("/tenants");return {error:"",success:"مشتری جدید ثبت شد."}
}
export async function setActivation(_:ManagementState,form:FormData):Promise<ManagementState>{
 const s=await platformSession();const tenant=form.get("tenant"),active=form.get("active");if(!guid(tenant)||(active!=="true"&&active!=="false"))return error("درخواست نامعتبر است.");
 try{const r=await api("/tenants/"+tenant+"/activation","PUT",{active:active==="true"},s.access);if(r.status!==204)return error(r.status===401?"نشست منقضی شده است.":"تغییر وضعیت ناموفق بود.")}catch{return error("ارتباط با سرور برقرار نشد.")}
 revalidatePath("/management");revalidatePath("/tenants");return {error:"",success:"وضعیت مشتری تغییر کرد."}
}
