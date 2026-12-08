"use client";
import {useActionState,useState} from "react";
import {Button} from "@kian/ui";
import {saveLearning} from "../app/learning-actions";
export function LearningForm({kind,center,course,module,status,version}:{kind:"course"|"module"|"lesson"|"status";center?:string;course?:string;module?:string;status?:string;version?:string}){
 const [state,action,pending]=useActionState(saveLearning,{error:"",success:""});
 const [media,setMedia]=useState("Offline");
 return <form className="management-form" action={action} onSubmit={e=>{if(kind==="status"&&!window.confirm(status==="Published"?"دوره منتشر شود؟":"دوره بایگانی شود؟"))e.preventDefault()}}>
 <input type="hidden" name="operation" value={kind}/>{center&&<input type="hidden" name="center" value={center}/>}{course&&<input type="hidden" name="course" value={course}/>}{module&&<input type="hidden" name="module" value={module}/>}
 {kind==="status"?<><input type="hidden" name="status" value={status}/><input type="hidden" name="rowVersion" value={version}/></>:<label>عنوان<input name="title" required maxLength={300}/></label>}
 {kind==="course"&&<><label>توضیحات<textarea name="description" rows={4} maxLength={4000}/></label><label>زبان اصلی (کد فرهنگ)<input name="culture" defaultValue="fa-IR" required maxLength={32} dir="ltr"/></label></>}
 {(kind==="module"||kind==="lesson")&&<label>ترتیب نمایش<input name="position" type="number" min={1} max={1000} step={1} required defaultValue={1}/></label>}
 {kind==="lesson"&&<><label>نوع درس<select name="kind" value={media} onChange={e=>setMedia(e.target.value)}><option value="Offline">آفلاین / حضوری</option><option value="Audio">صوتی</option><option value="Video">تصویری</option></select></label>{media!=="Offline"&&<label>شناسه محتوای هم‌نوع از بانک رسانه<input name="contentId" dir="ltr" required maxLength={36} pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"/></label>}</>}
 <Button type="submit" disabled={pending||(kind==="status"&&!!state.success)}>{pending?"در حال ثبت…":kind==="status"?(status==="Published"?"انتشار دوره":"بایگانی دوره"):"ثبت"}</Button>{state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}</form>
}
