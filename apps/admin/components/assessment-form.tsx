"use client";
import {useActionState} from "react";
import {Button} from "@kian/ui";
import {saveAssessment} from "../app/assessment-actions";
type Operation="create"|"question"|"copy"|"publish"|"issueCertificate"|"revokeCertificate";
export function AssessmentForm({operation,course,assessment,version,certificate,actor}:{operation:Operation;course?:string;assessment?:string;version?:string;certificate?:string;actor?:number}){
 const [state,action,pending]=useActionState(saveAssessment,{error:"",success:"",certificateId:undefined as string|undefined});
 return <form className="management-form" action={action} onSubmit={e=>{if(["publish","issueCertificate","revokeCertificate"].includes(operation)&&!window.confirm("عملیات تأیید شود؟"))e.preventDefault()}}>
 <input type="hidden" name="operation" value={operation}/>{course&&<input type="hidden" name="course" value={course}/>}{assessment&&<input type="hidden" name="assessment" value={assessment}/>}{version&&<input type="hidden" name="rowVersion" value={version}/>}{certificate&&<input type="hidden" name="certificate" value={certificate}/>}
 {operation==="create"&&<><label>عنوان آزمون<input name="title" required maxLength={300}/></label><label>حدنصاب قبولی (درصد)<input name="passPercent" type="number" min={1} max={100} defaultValue={70} required/></label><label>مدت آزمون (دقیقه)<input name="durationMinutes" type="number" min={0} max={180} defaultValue={30} required/></label><p>صفر یعنی بدون محدودیت زمانی. هر دانشجو فقط یک بار امکان ارسال پاسخ دارد.</p></>}
 {operation==="question"&&<><label>صورت سؤال<textarea name="prompt" required maxLength={2000}/></label>{Array.from({length:6},(_,i)=><label key={i}>گزینه {i+1}<input name={"option"+i} required={i<2} maxLength={300}/></label>)}<label>پاسخ صحیح<select name="correctIndex">{Array.from({length:6},(_,i)=><option key={i} value={i}>گزینه {i+1}</option>)}</select></label></>}
 {operation==="copy"&&<><label>شناسه آزمون مبدأ از همین دوره<input name="sourceAssessmentId" dir="ltr" maxLength={36} required/></label><label>شناسه سؤال مبدأ<input name="sourceQuestionId" dir="ltr" maxLength={36} required/></label></>}
 {operation==="issueCertificate"&&<>{actor!==undefined?<input type="hidden" name="actor" value={actor}/>:<label>شناسه دانشجو<input name="actor" inputMode="numeric" pattern="[1-9][0-9]{0,15}" required dir="ltr"/></label>}<label>زبان گواهینامه<input name="culture" defaultValue="fa-IR" required maxLength={32} dir="ltr"/></label><p>صدور گواهینامه مستلزم تکمیل تأییدشده انسانی است؛ صرف قبولی در آزمون کافی نیست.</p></>}
 {operation==="revokeCertificate"&&<label>دلیل ابطال<textarea name="reason" required maxLength={500}/></label>}
 <Button type="submit" disabled={pending||!!state.success}>{pending?"در حال ثبت…":operation==="publish"?"انتشار آزمون":operation==="issueCertificate"?"صدور گواهینامه":operation==="revokeCertificate"?"ابطال گواهینامه":"ثبت"}</Button>{state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}{state.certificateId&&<p>شناسه گواهینامه: <span dir="ltr" className="break-all">{state.certificateId}</span></p>}</form>
}
