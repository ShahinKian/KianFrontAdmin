"use client";
import {useActionState} from "react";
import {Button} from "@kian/ui";
import {saveChannel} from "../app/live-actions";
export type ChannelConfig={id:string;title:string;description:string;mediaKind:string;timeZoneId:string;posterKey:string;enabled:boolean;allowAds:boolean;recordingEnabled:boolean;catchupEnabled:boolean;dvrSeconds:number;classroomOnly:boolean;maxConcurrentViewers:number|null;rowVersion:string;status:string};
export function ChannelForm({center,item}:{center:string;item?:ChannelConfig}){
 const [state,action,pending]=useActionState(saveChannel,{error:"",success:""});
 return <details className="management-card"><summary>{item?"ویرایش تنظیمات کانال":"ایجاد کانال جدید"}</summary><form action={action} className="management-form" onSubmit={e=>{if(item&&!window.confirm("تنظیمات کانال تغییر کند؟"))e.preventDefault()}}>
 <input type="hidden" name="center" value={center}/>{item&&<><input type="hidden" name="id" value={item.id}/><input type="hidden" name="rowVersion" value={item.rowVersion}/></>}
 <label>نام کانال<input name="title" required maxLength={200} defaultValue={item?.title}/></label>
 <label>توضیحات<textarea name="description" maxLength={2000} defaultValue={item?.description}/></label>
 {item?<><input type="hidden" name="mediaKind" value={item.mediaKind}/><p>نوع رسانه: {item.mediaKind==="Audio"?"صوتی":"تصویری"} (ثابت)</p></>:<label>نوع رسانه<select name="mediaKind"><option value="Audio">صوتی</option><option value="Video">تصویری</option></select></label>}
 <label>منطقه زمانی<input name="timeZoneId" dir="ltr" required maxLength={100} defaultValue={item?.timeZoneId??"UTC"}/></label>
 <label>کلید تصویر شاخص<input name="posterKey" dir="ltr" maxLength={500} defaultValue={item?.posterKey}/></label>
 <label>DVR (ثانیه)<input name="dvrSeconds" type="number" min={0} max={604800} step={1} required defaultValue={item?.dvrSeconds??0}/></label>
 <label>حداکثر مخاطب هم‌زمان (خالی: بدون محدودیت تنظیم‌شده)<input name="maxConcurrentViewers" type="number" min={1} max={1000000} step={1} defaultValue={item?.maxConcurrentViewers??""}/></label>
 <fieldset><legend>امکانات کانال</legend><div className="permission-grid">
 <label className="permission-tile"><input type="checkbox" name="enabled" defaultChecked={item?.enabled??false}/> فعال</label>
 <label className="permission-tile"><input type="checkbox" name="allowAds" defaultChecked={item?.allowAds??false}/> تبلیغات</label>
 <label className="permission-tile"><input type="checkbox" name="recordingEnabled" defaultChecked={item?.recordingEnabled??false}/> ضبط</label>
 <label className="permission-tile"><input type="checkbox" name="catchupEnabled" defaultChecked={item?.catchupEnabled??false}/> بازپخش</label>
 {item?<>{item.classroomOnly&&<input type="hidden" name="classroomOnly" value="on"/>}<span>مخاطب: {item.classroomOnly?"کلاس":"عمومی"} (ثابت)</span></>:<label className="permission-tile"><input type="checkbox" name="classroomOnly"/> ویژه کلاس</label>}
 </div></fieldset><p className="management-hint">بازپخش نیازمند ضبط است. کانال کلاس نمی‌تواند تبلیغات، ضبط یا بازپخش داشته باشد.</p>
 {item&&item.status!=="Offline"&&<p role="status">برای ویرایش ابتدا پخش را متوقف کنید.</p>}
 {state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}
 <Button type="submit" disabled={pending||Boolean(item&&item.status!=="Offline")}>{pending?"در حال ثبت…":"ذخیره کانال"}</Button>
 </form></details>
}
