"use client";
import {useState,useTransition,useRef} from "react";
import {useRouter} from "next/navigation";
import {Button} from "@kian/ui";
import {manageCredential} from "../app/live-actions";
export function CredentialForm({channel,source,version,expires}:{channel:string;source:string;version:string;expires:string|null}){
 const router=useRouter();
 const [pending,start]=useTransition(),[state,setState]=useState({error:"",success:"",key:""});
 const [done,setDone]=useState(false);
 const formRef=useRef<HTMLFormElement>(null);
 return <details className="management-card"><summary>مدیریت کلید ورودی</summary><p>{expires?"انقضا (UTC): "+expires:"کلید ثبت نشده است."}</p>
 <form ref={formRef} className="management-form" onSubmit={e=>{e.preventDefault();if(pending||done)return;const submit=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;if(!submit)return;const data=new FormData(e.currentTarget);data.set("operation",submit.value);if(!window.confirm(submit.value==="revoke"?"کلید فعلی باطل شود؟":"کلید جدید صادر شود؟ کلید قبلی باطل خواهد شد."))return;setState({error:"",success:"",key:""});start(async()=>{try{const result=await manageCredential({error:"",success:"",key:""},data);setState(result);if(result.success)setDone(true)}catch{setState({error:"درخواست ناموفق بود.",success:"",key:""})}})}}>
 <input type="hidden" name="channel" value={channel}/><input type="hidden" name="source" value={source}/><input type="hidden" name="rowVersion" value={version}/>
 <label>اعتبار (روز)<input name="days" type="number" min={1} max={90} step={1} defaultValue={30} required/></label>
 <Button type="submit" value="rotate" disabled={pending||done}>{version?"تعویض کلید":"صدور کلید"}</Button>{version&&<Button type="submit" value="revoke" disabled={pending||done}>ابطال کلید</Button>}</form>
 {state.error&&<p role="alert">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}
 {state.key&&<div className="management-card"><p>کلید فقط در پاسخ صدور نمایش داده می‌شود. آن را در محل امن نگهداری کنید؛ در URL یا لاگ قرار ندهید.</p><input aria-label="کلید محرمانه" type="text" readOnly dir="ltr" value={state.key} autoComplete="off"/><Button onClick={()=>{setState(s=>({...s,key:""}));router.refresh()}}>پنهان کردن کلید و بازخوانی</Button></div>}
 {done&&!state.key&&<Button onClick={()=>{setState({error:"",success:"",key:""});router.refresh()}}>بازخوانی وضعیت</Button>}</details>
}
