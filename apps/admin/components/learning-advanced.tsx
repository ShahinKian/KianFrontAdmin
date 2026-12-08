"use client";
import {useActionState} from "react";
import {Button} from "@kian/ui";
import {saveLearning} from "../app/learning-actions";
type Kind="instructor"|"removeInstructor"|"enroll"|"revokeEnrollment"|"verify"|"revokeCompletion"|"prerequisite"|"removePrerequisite"|"release";
const labels:Record<Kind,string>={instructor:"ثبت یا تغییر مدرس",removeInstructor:"حذف مدرس",enroll:"ثبت یا تمدید ثبت‌نام",revokeEnrollment:"لغو ثبت‌نام",verify:"تأیید تکمیل دوره",revokeCompletion:"ابطال تکمیل دوره",prerequisite:"افزودن پیش‌نیاز",removePrerequisite:"حذف پیش‌نیاز",release:"تنظیم آزادسازی درس"};
export function AdvancedLearningForm({kind,course,actor,required,lesson}:{kind:Kind;course:string;actor?:number;required?:string;lesson?:string}){
 const [state,action,pending]=useActionState(saveLearning,{error:"",success:""});
 const actorNeeded=["instructor","removeInstructor","enroll","revokeEnrollment","verify","revokeCompletion"].includes(kind);
 return <form className="management-form" action={action} onSubmit={e=>{if(!window.confirm(labels[kind]+" تأیید شود؟"))e.preventDefault()}}>
 <input type="hidden" name="operation" value={kind}/><input type="hidden" name="course" value={course}/>
 {actorNeeded&&(actor!==undefined?<input type="hidden" name="actor" value={actor}/>:<label>شناسه حساب عضو سازمان<input name="actor" required inputMode="numeric" pattern="[1-9][0-9]{0,15}" dir="ltr"/></label>)}
 {kind==="instructor"&&<><label>نام نمایشی<input name="displayName" required maxLength={200}/></label><label>نقش<select name="role"><option value="Instructor">مدرس</option><option value="Assistant">دستیار</option></select></label></>}
 {kind==="enroll"&&<><p>زمان‌ها UTC هستند؛ حداکثر اعتبار ۳۶۶ روز.</p><label>شروع<input name="startsUtc" type="datetime-local" required dir="ltr"/></label><label>پایان<input name="endsUtc" type="datetime-local" required dir="ltr"/></label><label>نسخه ثبت‌نام قبلی (برای تمدید)<input name="rowVersion" dir="ltr" maxLength={12}/></label><p className="management-hint">برای ثبت‌نام جدید نسخه را خالی بگذارید. نسخه ثبت‌نام موجود باید از پاسخ معتبر API تهیه شود.</p></>}
 {kind==="revokeCompletion"&&<label>دلیل ابطال<textarea name="reason" required maxLength={500}/></label>}
 {kind==="prerequisite"&&<label>شناسه دوره منتشرشده در همین مرکز<input name="required" required maxLength={36} dir="ltr"/></label>}
 {kind==="removePrerequisite"&&<input type="hidden" name="required" value={required}/>}
 {kind==="release"&&<><input type="hidden" name="lesson" value={lesson}/><label>روز پس از آغاز ثبت‌نام<input name="delayDays" type="number" min={0} max={365} step={1} required defaultValue={0}/></label><p>این فرم مقدار جدید را جایگزین می‌کند؛ مقدار قبلی از API خوانده نمی‌شود.</p></>}
 <Button type="submit" disabled={pending||!!state.success}>{pending?"در حال ثبت…":labels[kind]}</Button>{state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}</form>
}
