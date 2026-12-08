"use client";
import {useActionState} from "react";
import {Button} from "@kian/ui";
import {saveAdvertising} from "../app/advertising-actions";
type Option={id:string;name:string};
export function CommercialAdForm({kind,campaign,advertisers=[],centers=[],categories=[]}:{kind:"contract"|"exclusive"|"production";campaign?:{id:string;advertiserId:string;currency:string};advertisers?:Option[];centers?:Option[];categories?:Option[]}){
 const [state,action,pending]=useActionState(saveAdvertising,{error:"",success:""});
 return <form className="management-form" action={action} onSubmit={e=>{if(!window.confirm("ثبت درخواست تأیید شود؟"))e.preventDefault()}}>
 <input type="hidden" name="operation" value={kind}/>
 {campaign?<><input type="hidden" name="id" value={campaign.id}/><input type="hidden" name="advertiserId" value={campaign.advertiserId}/></>:<label>آگهی‌دهنده<select name="advertiserId" required defaultValue=""><option value="" disabled>انتخاب کنید</option>{advertisers.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>}
 {kind!=="production"&&<><p className="management-hint">زمان‌ها UTC هستند.</p><label>شروع<input name="startUtc" type="datetime-local" required dir="ltr"/></label><label>پایان<input name="endUtc" type="datetime-local" required dir="ltr"/></label></>}
 {kind==="contract"&&<><label>ارزش قرارداد<input name="contractValue" type="number" min={0} step="0.0001" required/></label><label>ارز<input name="currency" defaultValue={campaign?.currency??"IRR"} minLength={3} maxLength={3} required dir="ltr"/></label><label>سهم درآمد پلتفرم (درصد)<input name="platformRevenuePercent" type="number" min={0} max={100} step="0.0001" required defaultValue={50}/></label><p className="management-hint">قرارداد به صورت پیش‌نویس ثبت می‌شود و به معنی تسویه یا درآمد قطعی نیست.</p></>}
 {kind==="exclusive"&&<><label>مرکز رسانه‌ای<select name="centerId"><option value="">همه مراکز مجاز</option>{centers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>دسته موضوعی<select name="categoryId"><option value="">همه دسته‌ها</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>جایگاه<select name="placement">{["Any","Pre","Mid","Post","Banner","Overlay","Pause","Live"].map(p=><option key={p}>{p}</option>)}</select></label></>}
 {kind==="production"&&<label>شرح سفارش تولید<textarea name="brief" required maxLength={4000} rows={5}/></label>}
 <Button type="submit" disabled={pending||(!campaign&&!advertisers.length)||!!state.success}>{pending?"در حال ثبت…":"ثبت درخواست"}</Button>{state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}</form>
}
