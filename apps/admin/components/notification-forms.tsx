"use client";
import {useActionState} from "react";
import {Button} from "@kian/ui";
import {saveNotification} from "../app/notification-actions";
export function NotificationForm({id,dispatch=false}:{id:string;dispatch?:boolean}){
 const [state,action,pending]=useActionState(saveNotification,{error:"",success:""});
 return <form className="management-form" action={action} onSubmit={e=>{if(dispatch&&!window.confirm("ارسال اعلان به این عضو تأیید شود؟"))e.preventDefault()}}>
 <input type="hidden" name="id" value={id}/><input type="hidden" name="operation" value={dispatch?"dispatch":"read"}/>
 {dispatch&&<><label>شناسه حساب عضو سازمان<input name="recipientId" required inputMode="numeric" pattern="[1-9][0-9]{0,15}" dir="ltr"/></label><label>عنوان<input name="title" required maxLength={200}/></label><label>پیام<textarea name="body" required maxLength={2000} rows={5}/></label><p>ارسال فقط به عضو مشتری فعال؛ پیام به صورت متن ساده در صندوق ثبت می‌شود.</p></>}
 <Button type="submit" disabled={pending||!!state.success}>{pending?"در حال ثبت…":dispatch?"ارسال اعلان":"علامت‌گذاری خوانده‌شده"}</Button>{state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}</form>
}
