"use client";
import {useActionState} from "react";
import {Button} from "@kian/ui";
import {addSchedule} from "../app/live-actions";
export type ScheduleEntry={id:string;title:string;startUtc:string;endUtc:string};
export function ScheduleStudio({center,channel,items,unavailable}:{center:string;channel:string;items:ScheduleEntry[];unavailable:boolean}){
 const [state,action,pending]=useActionState(addSchedule,{error:"",success:""});
 return <section className="management-card"><h2>جدول پخش ۲۴ ساعت آینده</h2><p className="management-hint">تمام زمان‌ها بر اساس UTC هستند. برنامه‌های هم‌پوشان توسط سرور رد می‌شوند.</p>
 {unavailable?<p role="alert">دریافت جدول پخش ممکن نیست.</p>:<><div className="studio-grid">{items.map(x=><article className="tile" key={x.id}><h2>{x.title}</h2><p>شروع: <time dir="ltr" dateTime={x.startUtc}>{new Date(x.startUtc).toISOString().slice(0,16).replace("T"," ")}</time></p><p>پایان: <time dir="ltr" dateTime={x.endUtc}>{new Date(x.endUtc).toISOString().slice(0,16).replace("T"," ")}</time></p></article>)}</div>{!items.length&&<p>برنامه‌ای در این بازه ثبت نشده است.</p>}</>}
 <form className="management-form" action={action}><h2>افزودن برنامه</h2><input type="hidden" name="center" value={center}/><input type="hidden" name="channel" value={channel}/>
 <label>عنوان برنامه<input name="title" required maxLength={200}/></label>
 <label>شروع (UTC)<input name="startUtc" type="datetime-local" dir="ltr" required/></label>
 <label>پایان (UTC)<input name="endUtc" type="datetime-local" dir="ltr" required/></label>
 {state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}
 <Button type="submit" disabled={pending||unavailable}>{pending?"در حال ثبت…":"ثبت برنامه"}</Button></form></section>
}
