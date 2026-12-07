"use server";
import {revalidatePath} from "next/cache";
import {api,requireContext,guid} from "../lib/session";
import {permissions} from "../lib/management";
import type {ManagementState} from "./management-actions";
const err=(error:string):ManagementState=>({error,success:""});
export async function createCenter(_:ManagementState,form:FormData):Promise<ManagementState>{
 const {session,context}=await requireContext();if(!context.roleHints.owner&&!context.roleHints.platformAdmin)return err("دسترسی مجاز نیست.");
 const name=form.get("name"),description=form.get("description"),kind=form.get("kind");
 if(typeof name!=="string"||!name.trim()||name.length>200||typeof description!=="string"||description.length>1000||(kind!=="10"&&kind!=="20"))return err("اطلاعات مرکز معتبر نیست.");
 try{const r=await api("/tenants/"+context.tenantId+"/centers","POST",{name:name.trim(),description,vodType:Number(kind)},session.access);if(r.status!==201)return err("ثبت مرکز ناموفق بود.")}catch{return err("ارتباط قطع شد؛ قبل از تلاش مجدد فهرست را بررسی کنید.")}
 revalidatePath("/modules/tenants/2");return {error:"",success:"مرکز ثبت شد."}
}
export async function changeMember(_:ManagementState,form:FormData):Promise<ManagementState>{
 const {session,context}=await requireContext();if(!context.roleHints.platformAdmin)return err("دسترسی مجاز نیست.");
 const user=form.get("user"),operation=form.get("operation"),role=form.get("role");
 if(typeof user!=="string"||!/^[1-9][0-9]{0,15}$/.test(user)||!Number.isSafeInteger(Number(user)))return err("شناسه کاربر معتبر نیست.");
 if(operation!=="grant"&&operation!=="revoke"&&operation!=="role")return err("عملیات نامعتبر است.");
 if(operation==="role"&&role!=="Owner"&&role!=="Editor"&&role!=="Viewer")return err("نقش معتبر نیست.");
 const path="/tenants/"+context.tenantId+"/members/"+user+(operation==="role"?"/role":"");
 try{const r=await api(path,operation==="grant"?"POST":operation==="revoke"?"DELETE":"PUT",operation==="role"?{role}:undefined,session.access);if(r.status!==204)return err(r.status===409?"ابتدا مالک دیگری تعیین کنید؛ آخرین مالک قابل حذف نیست.":r.status===400?"کاربر یا اطلاعات معتبر نیست.":"عملیات انجام نشد.")}catch{return err("ارتباط با سرور برقرار نشد.")}
 revalidatePath("/modules/access/1");return {error:"",success:"عملیات انجام شد."}
}
export async function createRole(_:ManagementState,form:FormData):Promise<ManagementState>{
 const {session,context}=await requireContext();if((!context.roleHints.owner&&!context.roleHints.platformAdmin)||context.modules.accessControl!==true)return err("دسترسی مجاز نیست.");
 const name=form.get("name"),selected=form.getAll("permissions");
 if(typeof name!=="string"||!name.trim()||name.length>100||selected.length<1||selected.length>100||!selected.every(x=>typeof x==="string"))return err("نام نقش و مجوزها را بررسی کنید.");
 const known=await permissions(session,context.tenantId);if(!selected.every(x=>typeof x==="string"&&known.includes(x)))return err("مجوز نامعتبر است.");
 try{const r=await api("/tenants/"+context.tenantId+"/access/roles","POST",{name:name.trim(),permissions:selected},session.access);if(r.status!==200)return err(r.status===409?"نام نقش تکراری است.":"ثبت نقش ناموفق بود.")}catch{return err("ارتباط قطع شد؛ فهرست نقش‌ها را بررسی کنید.")}
 revalidatePath("/modules/access/2");return {error:"",success:"نقش ثبت شد."}
}

async function accessContext(){const c=await requireContext();return (c.context.roleHints.owner||c.context.roleHints.platformAdmin)&&c.context.modules.accessControl===true?c:null}
export async function updatePermissions(_:ManagementState,form:FormData):Promise<ManagementState>{
 const c=await accessContext();if(!c)return err("دسترسی مجاز نیست.");
 const role=form.get("role"),selected=form.getAll("permissions");
 if(!guid(role)||selected.length<1||selected.length>100||!selected.every(x=>typeof x==="string"))return err("نقش و مجوزها را بررسی کنید.");
 const known=await permissions(c.session,c.context.tenantId);if(!selected.every(x=>typeof x==="string"&&known.includes(x)))return err("مجوز نامعتبر است.");
 try{const r=await api("/tenants/"+c.context.tenantId+"/access/roles/"+role+"/permissions","PUT",{permissions:selected},c.session.access);if(r.status!==204)return err("تغییر مجوزها انجام نشد.")}catch{return err("ارتباط با سرور برقرار نشد؛ وضعیت نقش را بازبینی کنید.")}
 revalidatePath("/modules/access/2");revalidatePath("/modules/access/5");return {error:"",success:"مجوزها ذخیره شدند."}
}
export async function assignRole(_:ManagementState,form:FormData):Promise<ManagementState>{
 const c=await accessContext();if(!c)return err("دسترسی مجاز نیست.");
 const role=form.get("role"),user=form.get("user"),center=form.get("center");
 if(!guid(role)||typeof user!=="string"||!/^[1-9][0-9]{0,15}$/.test(user)||!Number.isSafeInteger(Number(user))||(center!==""&&!guid(center)))return err("نقش، شناسه عضو و محدوده را بررسی کنید.");
 try{const r=await api("/tenants/"+c.context.tenantId+"/access/assignments","POST",{roleId:role,userId:Number(user),centerId:center||null},c.session.access);if(r.status!==200)return err(r.status===404?"عضویت، نقش یا مرکز معتبر نیست.":"تخصیص نقش انجام نشد.")}catch{return err("ارتباط قطع شد؛ فهرست تخصیص‌ها را بازبینی کنید.")}
 revalidatePath("/modules/access/4");revalidatePath("/modules/access/5");return {error:"",success:"تخصیص نقش ثبت شد."}
}
export async function revokeAssignment(_:ManagementState,form:FormData):Promise<ManagementState>{
 const c=await accessContext();if(!c)return err("دسترسی مجاز نیست.");const id=form.get("assignment");if(!guid(id))return err("شناسه نامعتبر است.");
 try{const r=await api("/tenants/"+c.context.tenantId+"/access/assignments/"+id,"DELETE",undefined,c.session.access);if(r.status!==204)return err("لغو تخصیص انجام نشد.")}catch{return err("ارتباط با سرور برقرار نشد.")}
 revalidatePath("/modules/access/4");revalidatePath("/modules/access/5");return {error:"",success:"تخصیص لغو شد."}
}
