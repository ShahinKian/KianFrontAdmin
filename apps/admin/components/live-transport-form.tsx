"use client";
import {useActionState} from "react";
import {Button} from "@kian/ui";
import {saveTransport} from "../app/live-actions";
type Item={id:string;protocol:string;rowVersion:string;enabled:boolean;priority?:number;width?:number|null;height?:number|null;bitrateKbps?:number|null};
export function TransportForm({channel,kind,item}:{channel:string;kind:"sources"|"outputs";item?:Item}){
 const [state,action,pending]=useActionState(saveTransport,{error:"",success:""});
 const input=kind==="sources";
 const protocols=input?["RTMP","SRT","HLS","RTSP","Icecast"]:["HLS","DASH","WebRTC","Icecast"];
 return <details className="management-card"><summary>{item?"ویرایش "+item.protocol:input?"افزودن ورودی":"افزودن خروجی"}</summary><form action={action} className="management-form" onSubmit={e=>{if(item&&!window.confirm("تغییر تنظیمات ممکن است مجوز ورودی را باطل کند. ادامه می‌دهید؟"))e.preventDefault()}}>
 <input type="hidden" name="channel" value={channel}/><input type="hidden" name="kind" value={kind}/>{item&&<><input type="hidden" name="id" value={item.id}/><input type="hidden" name="rowVersion" value={item.rowVersion}/></>}
 {item?<input type="hidden" name="protocol" value={item.protocol}/>:<label>پروتکل<select name="protocol">{protocols.map(p=><option key={p}>{p}</option>)}</select></label>}
 <p className="management-hint">فقط نام مستعار پیکربندی‌شده در سرور را وارد کنید؛ نشانی اینترنتی یا رمز عبور وارد نکنید. نام‌های قبلی از API خوانده نمی‌شوند.</p>
 {input?<><label>نام مستعار ورودی<input name="endpointRef" dir="ltr" required maxLength={128} pattern="[A-Za-z0-9_.\-]+"/></label><label>نام مستعار مرجع محرمانه (اختیاری)<input name="secretRef" dir="ltr" maxLength={128} pattern="[A-Za-z0-9_.\-]*"/></label><label>اولویت (عدد کمتر، اولویت بیشتر)<input name="priority" type="number" min={0} max={1000} step={1} required defaultValue={item?.priority??0}/></label></>:<><label>نام مستعار خروجی<input name="playbackKey" dir="ltr" required maxLength={128} pattern="[A-Za-z0-9_.\-]+"/></label><label>عرض تصویر (اختیاری)<input name="width" type="number" min={1} max={7680} defaultValue={item?.width??""}/></label><label>ارتفاع تصویر (اختیاری)<input name="height" type="number" min={1} max={4320} defaultValue={item?.height??""}/></label><label>نرخ بیت kbps (اختیاری)<input name="bitrateKbps" type="number" min={8} max={100000} defaultValue={item?.bitrateKbps??""}/></label></>}
 <label className="permission-tile"><input type="checkbox" name="enabled" defaultChecked={item?.enabled??false}/> فعال</label>
 {state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}<Button type="submit" disabled={pending}>{pending?"در حال ثبت…":"ذخیره تنظیمات"}</Button></form></details>
}
