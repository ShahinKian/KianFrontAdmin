"use client";
import {useActionState} from "react";
import {Button} from "@kian/ui";
import {saveAdvertising} from "../app/advertising-actions";
export function AdvertisingForm({kind,admin=false,advertisers=[],id}:{kind:"advertiser"|"campaign"|"category"|"approve"|"deactivate";admin?:boolean;advertisers?:{id:string;name:string}[];id?:string}){
 const [state,action,pending]=useActionState(saveAdvertising,{error:"",success:""});
 const mutation=kind==="approve"||kind==="deactivate";
 return <form className="management-form" action={action} onSubmit={e=>{if(mutation&&!window.confirm("عملیات تأیید شود؟"))e.preventDefault()}}>
 <input type="hidden" name="operation" value={kind}/>{id&&<input type="hidden" name="id" value={id}/>}
 {!mutation&&<label>نام<input name="name" required maxLength={kind==="category"?150:200}/></label>}
 {kind==="advertiser"&&<><label>حوزه فعالیت<input name="industry" maxLength={100}/></label>{admin&&<label className="permission-tile"><input type="checkbox" name="platform"/> مالکیت پلتفرم (در غیر این صورت مشتری)</label>}</>}
 {kind==="category"&&<label>شناسه دسته والد (اختیاری)<input name="parentId" dir="ltr" maxLength={36}/></label>}
 {kind==="campaign"&&<><label>آگهی‌دهنده<select name="advertiserId" required defaultValue=""><option value="" disabled>انتخاب آگهی‌دهنده</option>{advertisers.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><p className="management-hint">مالکیت کمپین از آگهی‌دهنده تعیین می‌شود. زمان‌ها UTC هستند.</p>
 <label>شروع<input name="startUtc" type="datetime-local" required dir="ltr"/></label><label>پایان<input name="endUtc" type="datetime-local" required dir="ltr"/></label>
 <label>مدل قیمت‌گذاری<select name="pricingModel">{["CPM","CPC","CPV","CPCV","Fixed"].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>واحد پول (کد سه حرفی)<input name="currency" defaultValue="IRR" minLength={3} maxLength={3} required dir="ltr"/></label>
 <label>بودجه<input name="budget" type="number" min={0} step="0.0001" required defaultValue={0}/></label><label>قیمت واحد<input name="unitPrice" type="number" min={0} step="0.0001" required defaultValue={0}/></label>
 <label>وزن انتخاب<input name="weight" type="number" min={1} max={1000} defaultValue={1} required/></label><label>اولویت<input name="priority" type="number" min={0} max={1000} defaultValue={0} required/></label><label>حداکثر نمایش (اختیاری)<input name="maxImpressions" type="number" min={1} max={2147483647}/></label></>}
 <Button type="submit" disabled={pending||(kind==="campaign"&&!advertisers.length)||(mutation&&!!state.success)}>{pending?"در حال ثبت…":kind==="approve"?"تأیید کمپین":kind==="deactivate"?"غیرفعال‌سازی":"ثبت"}</Button>{state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}</form>
}
