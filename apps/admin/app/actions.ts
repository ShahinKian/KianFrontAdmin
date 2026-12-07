"use server";
import {redirect} from "next/navigation";
import {api,writeSession,readSession,clearSession,requireSession,context,guid,type Session} from "../lib/session";
export type FormState={error:string};
const fail=(error:string):FormState=>({error});
export async function login(_:FormState,form:FormData):Promise<FormState>{
 const username=form.get("username"),password=form.get("password");
 if(typeof username!=="string"||typeof password!=="string"||!username.trim()||!password||username.length>200||password.length>1024)return fail("نام کاربری و رمز عبور را بررسی کنید.");
 try{const r=await api("/Auth/login","POST",{username,password});if(!r.ok)return fail(r.status===429?"تعداد تلاش‌ها زیاد است. بعداً امتحان کنید.":r.status>=500?"سرویس ورود در دسترس نیست.":"ورود ناموفق بود. اطلاعات حساب را بررسی کنید.");
 const d=await r.json();if(typeof d.accessToken!=="string"||typeof d.refreshToken!=="string"||typeof d.username!=="string"||!Array.isArray(d.roleNames)||!d.roleNames.every((x:unknown)=>typeof x==="string"))return fail("پاسخ سرویس ورود معتبر نیست.");
 const s:Session={access:d.accessToken,refresh:d.refreshToken,username:d.username,displayName:typeof d.displayName==="string"?d.displayName:d.username,roles:d.roleNames,expires:Date.now()+8*60*60*1000};await writeSession(s);
 }catch{return fail("ارتباط امن با سرویس ورود برقرار نشد. تنظیمات سرور را بررسی کنید.")}
 redirect("/tenants");
}
export async function selectTenant(form:FormData){const s=await requireSession();const tenant=form.get("tenant");if(!guid(tenant))redirect("/tenants");const b=await context(s,tenant);if(!b)redirect("/tenants");await writeSession({...s,tenant});redirect("/")}
export async function renew(_:FormState):Promise<FormState>{
 const s=await readSession();if(!s)redirect("/login");
 try{const r=await api("/Auth/refreshToken","POST",{refreshToken:s.refresh});if(!r.ok){if(r.status>=500)return fail("سرویس تمدید در دسترس نیست.");return fail("نشست قابل تمدید نیست. دوباره وارد شوید.")}
 const d=await r.json();if(typeof d.accessToken!=="string"||typeof d.refreshToken!=="string")return fail("پاسخ تمدید معتبر نیست.");await writeSession({...s,access:d.accessToken,refresh:d.refreshToken});
 }catch{return fail("تمدید نشست ناموفق بود. دوباره تلاش کنید.")}
 redirect(s.tenant?"/":"/tenants");
}
export async function logout(){const s=await readSession();if(s)try{await api("/Auth/logout","POST",{refreshToken:s.refresh},s.access)}catch{/* local logout still required */}await clearSession();redirect("/login")}
