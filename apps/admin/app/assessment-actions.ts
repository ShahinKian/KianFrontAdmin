"use server";
import {api,guid,requireContext} from "../lib/session";
import {revalidatePath} from "next/cache";
type State={error:string;success:string;certificateId?:string};
export async function saveAssessment(_:State,form:FormData):Promise<State>{
 const fail=(error:string)=>({error,success:""});
 const {session,context}=await requireContext();
 if(!(context.roleHints.owner||context.roleHints.platformAdmin)||context.modules.learning!==true||!guid(context.tenantId))return fail("دسترسی مجاز نیست.");
 const str=(k:string)=>{const v=form.get(k);return typeof v==="string"?v.trim():""};
 const integer=(k:string,min:number,max:number)=>{const v=str(k),n=Number(v);return /^\d+$/.test(v)&&Number.isSafeInteger(n)&&n>=min&&n<=max?n:NaN};
 const op=str("operation"),course=str("course"),assessment=str("assessment");
 let path="",method="POST",body:unknown;
 if(op==="revokeCertificate"){
 const certificate=str("certificate"),reason=str("reason");
 if(!guid(certificate)||!reason||reason.length>500)return fail("شناسه گواهینامه یا دلیل ابطال معتبر نیست.");
 path="/certificates/"+certificate+"/revoke";body={reason};
 }else{
 if(!guid(course))return fail("شناسه دوره معتبر نیست.");
 path="/courses/"+course+"/assessments";
 if(op==="create"){
 const title=str("title"),passPercent=integer("passPercent",1,100),durationMinutes=integer("durationMinutes",0,180);
 if(!title||title.length>300||!Number.isFinite(passPercent)||!Number.isFinite(durationMinutes))return fail("مشخصات آزمون معتبر نیست.");
 body={title,passPercent,durationMinutes};
 }else if(op==="issueCertificate"){
 const actor=str("actor"),culture=str("culture");
 if(!/^[1-9][0-9]{0,15}$/.test(actor)||!Number.isSafeInteger(Number(actor))||! /^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$/.test(culture)||culture.length>32)return fail("شناسه حساب یا زبان معتبر نیست.");
 path="/courses/"+course+"/certificates/"+actor;body={culture};
 }else{
 if(!guid(assessment))return fail("شناسه آزمون معتبر نیست.");
 path+="/"+assessment;
 if(op==="question"){
 const prompt=str("prompt"),options=Array.from({length:6},(_,i)=>str("option"+i)).filter(Boolean),correctIndex=integer("correctIndex",0,5);
 if(!prompt||prompt.length>2000||options.length<2||options.some(x=>x.length>300)||new Set(options).size!==options.length||!Number.isFinite(correctIndex)||correctIndex>=options.length)return fail("صورت سؤال، گزینه‌ها یا پاسخ صحیح معتبر نیست.");
 const raw=Array.from({length:6},(_,i)=>str("option"+i));
 if(raw.slice(0,options.length).some(x=>!x))return fail("گزینه‌ها باید بدون فاصله خالی وارد شوند.");
 path+="/questions";body={prompt,options,correctIndex};
 }else if(op==="copy"){
 const sourceAssessmentId=str("sourceAssessmentId"),sourceQuestionId=str("sourceQuestionId");
 if(!guid(sourceAssessmentId)||!guid(sourceQuestionId)||sourceAssessmentId===assessment)return fail("سؤال مبدأ معتبر نیست.");
 path+="/questions/copy";body={sourceAssessmentId,sourceQuestionId};
 }else if(op==="publish"){
 const rowVersion=str("rowVersion");
 if(!/^[A-Za-z0-9+/]{11}=$/.test(rowVersion))return fail("نسخه آزمون معتبر نیست.");
 path+="/publish";method="PUT";body={rowVersion};
 }else return fail("عملیات نامعتبر است.");
 }
 }
 let certificateId:string|undefined;
 try{const r=await api("/tenants/"+context.tenantId+"/learning"+path,method,body,session.access);
 if(!r.ok)return fail(r.status===409?"تداخل نسخه، وضعیت یا شرایط تکمیل دوره؛ اطلاعات را بازخوانی کنید.":r.status===400?"اطلاعات توسط سرور پذیرفته نشد.":"عملیات ناموفق بود؛ دسترسی و وضعیت را بررسی کنید.");
 if(op==="issueCertificate"){const x=await r.json();if(!guid(x.id)||x.courseId!==course||x.valid!==true)return fail("پاسخ صدور گواهینامه معتبر نیست.");certificateId=x.id;}
 }catch{return fail("پاسخ قطعی دریافت نشد؛ قبل از تکرار وضعیت را بررسی کنید.");}
 revalidatePath("/modules/learning/3");revalidatePath("/modules/learning/6");
 return {error:"",success:"عملیات با موفقیت ثبت شد.",certificateId};
}
