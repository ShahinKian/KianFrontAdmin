"use server";
import {api,guid,requireContext} from "../lib/session";
import {revalidatePath} from "next/cache";
type State={error:string;success:string};
export async function savePortal(_:State,form:FormData):Promise<State>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 if(!(context.roleHints.owner||context.roleHints.platformAdmin)||context.modules.portal!==true||!guid(context.tenantId))return fail("دسترسی مجاز نیست.");
 const str=(k:string)=>{const v=form.get(k);return typeof v==="string"?v.trim():""};
 const op=str("operation"),title=str("title"),version=str("rowVersion");
 const base="/tenants/"+context.tenantId+"/portal";
 if(!title||title.length>200)return fail("عنوان معتبر نیست.");
 let path="",body:unknown;
 if(op==="theme"){
 const logoKey=str("logoKey"),seoDescription=str("seoDescription");
 if(logoKey.length>500||seoDescription.length>500||(logoKey&&(!logoKey.startsWith("tenants/"+context.tenantId.toLowerCase()+"/")||logoKey.includes("..")||logoKey.includes("\\")||! /^[A-Za-z0-9_./-]+$/.test(logoKey)))||(version&&! /^[A-Za-z0-9+/]{11}=$/.test(version)))return fail("کلید لوگو، توضیحات یا نسخه معتبر نیست.");
 const theme=Object.fromEntries(["primary","secondary","accent","background","foreground"].map(k=>[k,str(k)]));
 if(!Object.values(theme).every(v=>/^#[0-9a-fA-F]{6}$/.test(v)))return fail("رنگ نامعتبر است.");
 // Preserve unknown existing configuration rather than silently overwrite it.
 let existing:Record<string,unknown>={};
 try{const r=await api(base+"/","GET",undefined,session.access);
 if(r.ok){const x=await r.json();if(!version||x.rowVersion!==version||!x.theme||typeof x.theme!=="object"||Array.isArray(x.theme))return fail("نسخه تنظیمات تغییر کرده است.");existing=x.theme;}
 else if(r.status!==404||version)return fail("تنظیمات فعلی دریافت نشد.");
 }catch{return fail("تنظیمات فعلی دریافت نشد.");}
 path="/";body={title,logoKey,seoDescription,theme:{...existing,...theme},rowVersion:version||null};
 }else if(op==="page"){
 const slug=str("slug").toLowerCase(),raw=str("layout");
 if(!/^[a-z0-9-]{1,100}$/.test(slug)||raw.length>64000)return fail("نشانی یا ساختار صفحه معتبر نیست.");
 let layout:unknown;
 try{layout=JSON.parse(raw)}catch{return fail("ساختار صفحه معتبر نیست.");}
 if(!Array.isArray(layout)||layout.length>100||!layout.every(x=>x&&typeof x==="object"&&!Array.isArray(x)&&["Hero","Catalog","Live","Text","Banner"].includes(x.type)&&Object.keys(x).every(k=>["type","title","text"].includes(k))&&(x.title===undefined||typeof x.title==="string"&&x.title.length<=200)&&(x.text===undefined||typeof x.text==="string"&&x.text.length<=2000)))return fail("فقط اجزای استاندارد و متن ساده مجاز است.");
 path="/pages/"+slug;body={title,layout,published:form.get("published")==="on"};
 }else return fail("عملیات نامعتبر است.");
 try{const r=await api(base+path,"PUT",body,session.access);if(!r.ok)return fail(r.status===409?"تداخل نسخه؛ تنظیمات را بازخوانی کنید.":r.status===400?"اطلاعات توسط سرویس پذیرفته نشد.":"عملیات ناموفق بود.");}
 catch{return fail("پاسخ قطعی دریافت نشد؛ قبل از تکرار وضعیت را بررسی کنید.");}
 revalidatePath("/modules/branding/1");revalidatePath("/modules/branding/2");
 return {error:"",success:"تنظیمات ثبت شد."};
}
