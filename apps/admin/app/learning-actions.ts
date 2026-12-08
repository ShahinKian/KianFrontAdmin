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
 if(op==="status"){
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
