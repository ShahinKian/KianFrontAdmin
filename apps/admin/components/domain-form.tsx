"use client";
import {useActionState} from "react";
import {Button} from "@kian/ui";
import {saveDomain} from "../app/domain-actions";
export function DomainForm({operation,id,host}:{operation:"add"|"verify"|"remove";id?:string;host?:string}){
 const [state,action,pending]=useActionState(saveDomain,{error:"",success:""});
 return <form className="management-form" action={action} onSubmit={e=>{if(operation!=="add"&&!window.confirm((operation==="verify"?"تأیید مالکیت ":"حذف دامنه ")+host+" انجام شود؟"))e.preventDefault()}}>
 <input type="hidden" name="operation" value={operation}/>{id&&<input type="hidden" name="id" value={id}/>}
 {operation==="add"?<><label>دامنه یا زیردامنه<input name="host" dir="ltr" maxLength={253} required placeholder="media.example.com" autoComplete="off"/></label><p>فقط نام میزبان؛ بدون https، پورت یا مسیر.</p></>:<label className="permission-tile"><input type="checkbox" name="confirmed" required/>{operation==="verify"?"مالکیت دامنه را به‌صورت مستقل از طریق DNS و مجوز مالک بررسی کرده‌ام.":"از حذف اتصال دامنه و احتمال توقف دسترسی عمومی آگاه هستم."}</label>}
 <Button type="submit" disabled={pending||!!state.success}>{pending?"در حال ثبت…":operation==="add"?"ثبت دامنه":operation==="verify"?"ثبت تأیید مالکیت":"حذف اتصال دامنه"}</Button>{state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}</form>
}
