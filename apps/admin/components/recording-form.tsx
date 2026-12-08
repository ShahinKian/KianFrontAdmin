"use client";
import {useActionState} from "react";
import {Button} from "@kian/ui";
import {recordingOperation} from "../app/live-actions";
export function RecordingForm({channel,recording,target}:{channel:string;recording:string;target:string|null}){
 const [state,action,pending]=useActionState(recordingOperation,{error:"",success:""});
 return <form className="management-form" action={action} onSubmit={e=>{if(!window.confirm(target?"درخواست تبدیل محدود ضبط ثبت شود؟":"این ضبط به پیش‌نویس انتخاب‌شده متصل شود؟"))e.preventDefault()}}>
 <input type="hidden" name="channel" value={channel}/><input type="hidden" name="recording" value={recording}/><input type="hidden" name="operation" value={target?"convert":"export"}/>
 {!target?<label>شناسه پیش‌نویس هم‌نوع در بانک محتوا<input name="target" dir="ltr" required maxLength={36} pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"/></label>:<p className="management-hint">تبدیل آزمایشی محدود به ۱۵ ثانیه و ۱۶ MiB است؛ انتشار خودکار انجام نمی‌شود.</p>}
 <Button type="submit" disabled={pending||Boolean(state.success)}>{pending?"در حال ثبت…":target?"تبدیل محدود":"ثبت مقصد"}</Button>
 {state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}
 </form>
}
