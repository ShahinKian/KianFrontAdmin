"use server";
import {revalidatePath} from "next/cache";
import {api,guid,requireContext} from "../lib/session";
import type {ManagementState} from "./management-actions";
const err=(error:string):ManagementState=>({error,success:""});
async function access(){const c=await requireContext();return (c.context.roleHints.owner||c.context.roleHints.platformAdmin)&&c.context.modules.library===true?c:null}
function version(v:unknown):v is string{return typeof v==="string"&&/^[A-Za-z0-9+/]{11}=$/.test(v)&&Buffer.from(v,"base64").length===8}
export async function createContent(_:ManagementState,form:FormData):Promise<ManagementState>{
 const c=await access();if(!c)return err("دسترسی مجاز نیست.");
 const title=form.get("title"),description=form.get("description"),kind=form.get("kind"),structure=form.get("structure"),mediaKind=form.get("mediaKind"),language=form.get("language");
 if(typeof title!=="string"||!title.trim()||title.length>300||typeof description!=="string"||description.length>4000||typeof kind!=="string"||!kind.trim()||kind.length>40||typeof structure!=="string"||!["Single","Series","Season","Episode","Collection"].includes(structure)||typeof mediaKind!=="string"||!["Audio","Video","Image","Mixed"].includes(mediaKind)||typeof language!=="string"||!language.trim()||language.length>15)return err("اطلاعات محتوا را بررسی کنید.");
 try{const r=await api("/tenants/"+c.context.tenantId+"/library/contents","POST",{title:title.trim(),description,kind:kind.trim(),structure,mediaKind,language:language.trim(),durationMilliseconds:null,classroomPrivate:false},c.session.access);if(r.status!==200)return err("ثبت محتوا انجام نشد.")}catch{return err("ارتباط قطع شد؛ پیش از تکرار فهرست را بررسی کنید.")}
 revalidatePath("/modules/media/1");return {error:"",success:"پیش‌نویس محتوا ایجاد شد."}
}
export async function editContent(_:ManagementState,form:FormData):Promise<ManagementState>{
 const c=await access();if(!c)return err("دسترسی مجاز نیست.");
 const id=form.get("id"),rowVersion=form.get("rowVersion"),title=form.get("title"),description=form.get("description");
 if(!guid(id)||!version(rowVersion)||typeof title!=="string"||!title.trim()||title.length>300||typeof description!=="string"||description.length>4000)return err("اطلاعات و نسخه محتوا معتبر نیست.");
 try{const r=await api("/tenants/"+c.context.tenantId+"/library/contents/"+id,"PUT",{title:title.trim(),description,rowVersion},c.session.access);if(r.status!==200)return err(r.status===409?"محتوا تغییر کرده یا دیگر پیش‌نویس نیست؛ صفحه را تازه‌سازی کنید.":"ویرایش انجام نشد.")}catch{return err("ارتباط برقرار نشد.")}
 revalidatePath("/modules/media/1");return {error:"",success:"تغییرات ذخیره شد."}
}
export async function transitionContent(_:ManagementState,form:FormData):Promise<ManagementState>{
 const c=await access();if(!c)return err("دسترسی مجاز نیست.");
 const id=form.get("id"),rowVersion=form.get("rowVersion"),target=form.get("target"),note=form.get("note");
 if(!guid(id)||!version(rowVersion)||typeof target!=="string"||!["Draft","InReview","Approved","Archived"].includes(target)||typeof note!=="string"||note.length>1000)return err("درخواست معتبر نیست.");
 try{const r=await api("/tenants/"+c.context.tenantId+"/library/contents/"+id+"/transition","POST",{target,note,rowVersion},c.session.access);if(r.status!==200)return err(r.status===409?"تغییر وضعیت مجاز نیست یا نسخه محتوا تغییر کرده است.":"عملیات انجام نشد.")}catch{return err("ارتباط قطع شد؛ وضعیت محتوا را بررسی کنید.")}
 revalidatePath("/modules/media/1");return {error:"",success:"وضعیت محتوا تغییر کرد."}
}
export async function createCategory(_:ManagementState,form:FormData):Promise<ManagementState>{
 const c=await access();if(!c)return err("دسترسی مجاز نیست.");
 const name=form.get("name"),slug=form.get("slug"),parent=form.get("parent");
 if(typeof name!=="string"||!name.trim()||name.length>200||typeof slug!=="string"||!/^[a-zA-Z0-9-]{1,100}$/.test(slug)||(parent!==""&&!guid(parent)))return err("نام، نامک و دسته والد را بررسی کنید.");
 try{const r=await api("/tenants/"+c.context.tenantId+"/library/categories","POST",{name:name.trim(),slug,parentId:parent||null},c.session.access);if(r.status!==200)return err(r.status===409?"نامک تکراری است.":"ثبت دسته انجام نشد.")}catch{return err("ارتباط قطع شد؛ فهرست دسته‌ها را بررسی کنید.")}
 revalidatePath("/modules/media/2");return {error:"",success:"دسته ثبت شد."}
}

function utc(v:unknown){if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v))return null;const d=new Date(v+"Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,16)===v?d.toISOString():null}
async function mutate(part:string,method:string,body:unknown,expected:number):Promise<ManagementState>{const c=await access();if(!c)return err("دسترسی مجاز نیست.");try{const r=await api("/tenants/"+c.context.tenantId+"/library/"+part,method,body,c.session.access);if(r.status!==expected)return err(r.status===409?"تداخل نسخه، وضعیت یا محدودیت حقوق انتشار؛ اطلاعات را دوباره بررسی کنید.":r.status===400?"اطلاعات واردشده معتبر نیست.":"عملیات انجام نشد.")}catch{return err("ارتباط قطع شد؛ پیش از تکرار وضعیت را بررسی کنید.")}revalidatePath("/modules/media","layout");revalidatePath("/modules/media/1");revalidatePath("/modules/media/3");revalidatePath("/modules/media/4");return {error:"",success:"عملیات انجام شد."}}
export async function saveRights(_:ManagementState,form:FormData):Promise<ManagementState>{const id=form.get("id"),rowVersion=form.get("rowVersion"),holder=form.get("holder"),reference=form.get("reference"),start=utc(form.get("start")),endRaw=form.get("end"),end=endRaw===""?null:utc(endRaw);if(!guid(id)||!version(rowVersion)||typeof holder!=="string"||!holder.trim()||holder.length>200||typeof reference!=="string"||!reference.trim()||reference.length>300||!start||(endRaw!==""&&!end)||(end&&end<=start))return err("اطلاعات مجوز و تاریخ UTC معتبر نیست.");return mutate("contents/"+id+"/rights","PUT",{rightsHolder:holder.trim(),licenseReference:reference.trim(),validFromUtc:start,validUntilUtc:end,allowOnDemand:form.get("onDemand")==="on",allowLinear:form.get("linear")==="on",allowAdvertising:form.get("ads")==="on",rowVersion},200)}
export async function publishContent(_:ManagementState,form:FormData):Promise<ManagementState>{const id=form.get("id"),center=form.get("center"),start=utc(form.get("start")),endRaw=form.get("end"),end=endRaw===""?null:utc(endRaw);if(!guid(id)||!guid(center)||!start||(endRaw!==""&&!end)||(end&&end<=start))return err("مرکز و بازه انتشار UTC را بررسی کنید.");return mutate("contents/"+id+"/publish/"+center,"POST",{startUtc:start,endUtc:end},204)}
export async function createPerson(_:ManagementState,form:FormData):Promise<ManagementState>{const name=form.get("name"),biography=form.get("biography");if(typeof name!=="string"||!name.trim()||name.length>200||typeof biography!=="string"||biography.length>2000)return err("اطلاعات عامل تولید معتبر نیست.");return mutate("people","POST",{name:name.trim(),biography},200)}
export async function saveMetadata(_:ManagementState,form:FormData):Promise<ManagementState>{const id=form.get("id"),rowVersion=form.get("rowVersion"),cat=form.get("categories"),creditsRaw=form.get("credits"),words=form.get("keywords");if(!guid(id)||!version(rowVersion)||typeof cat!=="string"||typeof creditsRaw!=="string"||typeof words!=="string")return err("اطلاعات معتبر نیست.");const categoryIds=cat.split(/\s+/).filter(Boolean),keywords=words.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);const credits=creditsRaw.split(/\r?\n/).filter(x=>x.trim()).map(x=>{const [personId,...role]=x.trim().split(/\s+/);return {personId,role:role.join(" ")}});if(categoryIds.length>50||!categoryIds.every(guid)||credits.length>100||!credits.every(c=>guid(c.personId)&&c.role.length>0&&c.role.length<=80)||keywords.length>100||keywords.some(k=>k.length>100))return err("شناسه‌ها، عوامل یا کلمات کلیدی معتبر نیستند.");return mutate("contents/"+id+"/metadata","PUT",{categoryIds,credits,keywords,rowVersion},200)}
export async function saveChildren(_:ManagementState,form:FormData):Promise<ManagementState>{const id=form.get("id"),rowVersion=form.get("rowVersion"),raw=form.get("children");if(!guid(id)||!version(rowVersion)||typeof raw!=="string")return err("اطلاعات معتبر نیست.");const ids=raw.split(/\s+/).filter(Boolean);if(ids.length>200||!ids.every(guid)||new Set(ids).size!==ids.length||ids.includes(id))return err("شناسه‌های فرزند تکراری یا نامعتبر هستند.");return mutate("contents/"+id+"/children","PUT",{rowVersion,items:ids.map((contentId,i)=>({contentId,position:i+1}))},200)}
