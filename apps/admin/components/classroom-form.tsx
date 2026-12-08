"use client";
import {useActionState,useState} from "react";
import {Button} from "@kian/ui";
import {saveClassroom} from "../app/classroom-actions";
type Operation="create"|"status"|"attendance"|"link"|"policy"|"close"|"remove"|"revoke"|"captureStart"|"captureStop";
const labels:Record<Operation,string>={create:"ایجاد جلسه",status:"تغییر وضعیت",attendance:"ثبت حضور و غیاب",link:"اتصال کانال خصوصی",policy:"ثبت سیاست تعاملی",close:"بستن اتاق",remove:"قطع اتصال شرکت‌کننده",revoke:"لغو مجوز ورود",captureStart:"درخواست شروع ضبط",captureStop:"درخواست توقف ضبط"};
export function ClassroomForm({operation,course,session,version,status,actor}:{operation:Operation;course:string;session?:string;version?:string;status?:string;actor?:number}){
 const [state,action,pending]=useActionState(saveClassroom,{error:"",success:""});
 const [mode,setMode]=useState("Online");
 return <form className="management-form" action={action} onSubmit={e=>{if(operation!=="create"&&!window.confirm(labels[operation]+" تأیید شود؟"))e.preventDefault()}}>
 <input type="hidden" name="operation" value={operation}/><input type="hidden" name="course" value={course}/>{session&&<input type="hidden" name="session" value={session}/>}{version&&<input type="hidden" name="rowVersion" value={version}/>}{actor!==undefined&&<input type="hidden" name="actor" value={actor}/>}
 {operation==="create"&&<><label>عنوان جلسه<input name="title" required maxLength={300}/></label><label>زبان<input name="culture" defaultValue="fa-IR" required maxLength={32} dir="ltr"/></label><label>نوع کلاس<select name="mode" value={mode} onChange={e=>setMode(e.target.value)}><option value="Online">آنلاین</option><option value="Physical">حضوری</option><option value="Hybrid">ترکیبی</option></select></label>{mode!=="Online"&&<label>محل برگزاری<input name="venue" required maxLength={500}/></label>}<p>زمان‌ها UTC هستند؛ حداکثر مدت جلسه ۱۲ ساعت.</p><label>شروع<input name="startsUtc" type="datetime-local" required dir="ltr"/></label><label>پایان<input name="endsUtc" type="datetime-local" required dir="ltr"/></label><label>ظرفیت<input name="capacity" type="number" min={1} max={1000} required defaultValue={30}/></label></>}
 {operation==="status"&&<input type="hidden" name="status" value={status}/>}
 {operation==="attendance"&&<><label>وضعیت<select name="present"><option value="true">حاضر</option><option value="false">غایب</option></select></label>{!version&&<label>نسخه رکورد قبلی (فقط در صورت ویرایش)<input name="rowVersion" maxLength={12} dir="ltr"/></label>}</>}
 {operation==="link"&&<label>شناسه کانال اختصاصی کلاس در همین مرکز<input name="channel" required maxLength={36} dir="ltr"/></label>}
 {operation==="policy"&&<><label className="permission-tile"><input type="checkbox" name="enabled"/> فعال‌سازی اتاق تعاملی</label><label className="permission-tile"><input type="checkbox" name="studentPublish"/> اجازه انتشار صوت و تصویر دانشجو</label><label>نسخه سیاست قبلی (در صورت وجود)<input name="rowVersion" maxLength={12} dir="ltr"/></label><p>سیاست فعلی از API خوانده نمی‌شود؛ ایجاد جدید با نسخه خالی انجام می‌شود.</p></>}
 {operation==="captureStart"&&<label className="permission-tile"><input type="checkbox" name="rights" required/> اطلاع‌رسانی به شرکت‌کنندگان و حقوق ضبط تأیید شده است.</label>}
 {operation==="revoke"&&<p>لغو مجوز ورود به معنی قطع قطعی اتصال فعلی نیست.</p>}
 <Button type="submit" disabled={pending||!!state.success}>{pending?"در حال ثبت…":operation==="status"?(status==="Cancelled"?"لغو جلسه":"اتمام جلسه"):labels[operation]}</Button>{state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}</form>
}
