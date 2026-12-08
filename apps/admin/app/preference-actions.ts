"use server";
import {cookies} from "next/headers";
import {revalidatePath} from "next/cache";
import {isLocale,isCalendar,isZone} from "../lib/localization";
export async function savePreferences(_: {error:string;success:string},form:FormData){
 const locale=form.get("locale"),calendar=form.get("calendar"),timeZone=form.get("timeZone");
 if(!isLocale(locale)||!isCalendar(calendar)||!isZone(timeZone))return {error:"Invalid language, calendar or timezone.",success:""};
 (await cookies()).set("kian-admin-locale",JSON.stringify({locale,calendar,timeZone}),{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:31536000});
 revalidatePath("/","layout");return {error:"",success:"Saved / ذخیره شد / تم الحفظ"};
}
