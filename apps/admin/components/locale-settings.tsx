"use client";
import {useActionState,useState} from "react";
import {Button} from "@kian/ui";
import {savePreferences} from "../app/preference-actions";
import {formatDate,formatNumber,formatCurrency,isLocale,isCalendar,isZone,type Preferences} from "../lib/localization";
import {translate} from "./localized-modules";
export function LocaleSettings({value,sampleUtc}:{value:Preferences;sampleUtc:string}){
 const [state,action,pending]=useActionState(savePreferences,{error:"",success:""});
 const [p,setP]=useState(value);
 const t=(fa:string,en:string,ar:string)=>translate(p.locale,fa,en,ar);
 return <section className="management-card" lang={p.locale} dir={p.locale==="en-US"?"ltr":"rtl"}><h2>{t("زبان و منطقه","Language & region","اللغة والمنطقة")}</h2><form action={action} className="management-form">
 <label>{t("زبان","Language","اللغة")}<select name="locale" value={p.locale} onChange={e=>{const v=e.target.value;if(isLocale(v))setP(x=>({...x,locale:v}))}}><option value="fa-IR">فارسی</option><option value="en-US">English</option><option value="ar-SA">العربية</option></select></label>
 <label>{t("تقویم","Calendar","التقويم")}<select name="calendar" value={p.calendar} onChange={e=>{const v=e.target.value;if(isCalendar(v))setP(x=>({...x,calendar:v}))}}><option value="persian">{t("شمسی","Persian","الهجري الشمسي")}</option><option value="gregory">{t("میلادی","Gregorian","الميلادي")}</option><option value="islamic-umalqura">{t("هجری قمری","Hijri (Umm al-Qura)","الهجري (أم القرى)")}</option></select></label>
 <label>{t("منطقه زمانی","Time zone","المنطقة الزمنية")}<input name="timeZone" dir="ltr" value={p.timeZone} onChange={e=>setP(x=>({...x,timeZone:e.target.value}))} maxLength={80} required list="kian-zones"/><datalist id="kian-zones">{["Asia/Tehran","Europe/Berlin","UTC","Asia/Riyadh","Asia/Dubai","Europe/London","America/New_York"].map(z=><option key={z} value={z}/>)}</datalist></label>
 <Button type="submit" disabled={pending||!isZone(p.timeZone)}>{pending?t("در حال ذخیره…","Saving…","جار الحفظ…"):t("ذخیره تنظیمات","Save preferences","حفظ التفضيلات")}</Button>{state.error&&<p role="alert">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}</form>
 <h3>{t("پیش‌نمایش قالب‌بندی","Formatting preview","معاينة التنسيق")}</h3><div className="management-summary"><article className="management-tile"><span>{t("تاریخ و ساعت","Date & time","التاريخ والوقت")}</span><strong>{isZone(p.timeZone)?formatDate(sampleUtc,p):"—"}</strong></article><article className="management-tile"><span>{t("عدد","Number","رقم")}</span><strong>{formatNumber(123456.78,p)}</strong></article><article className="management-tile"><span>{t("نمونه مبلغ","Sample amount","مثال مبلغ")}</span><strong>{formatCurrency(1234.56,"EUR",p)}</strong></article></div><p>{t("ترجیحات در همین مرورگر ذخیره می‌شوند. فرم‌های عملیاتی فعلاً فارسی هستند و زمان‌های ورودی UTC باقی می‌مانند.","Preferences are stored in this browser. Operational forms remain in Persian and UTC inputs are unchanged.","تُحفظ التفضيلات في هذا المتصفح. تبقى النماذج التشغيلية بالفارسية وأوقات الإدخال بالتوقيت العالمي.")}</p></section>
}
