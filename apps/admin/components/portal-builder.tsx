"use client";
import {useActionState,useState} from "react";
import {Button} from "@kian/ui";
import {savePortal} from "../app/portal-actions";
export type Theme={primary:string;secondary:string;accent:string;background:string;foreground:string};
export type PortalSettings={title:string;logoKey:string;seoDescription:string;theme:Theme;rowVersion?:string};
export type Block={type:"Hero"|"Catalog"|"Live"|"Text"|"Banner";title?:string;text?:string};
export type PortalPage={id:string;slug:string;title:string;published:boolean;layout:Block[]};
const names:Record<Block["type"],string>={Hero:"نمای شاخص",Catalog:"فهرست محتوا",Live:"پخش زنده",Text:"متن",Banner:"بنر"};
export const defaultTheme:Theme={primary:"#2563eb",secondary:"#334155",accent:"#f59e0b",background:"#f8fafc",foreground:"#0f172a"};
function Preview({title,theme,blocks=[]}:{title:string;theme:Theme;blocks?:Block[]}){
 return <section aria-label="پیش‌نمایش شماتیک پورتال" style={{background:theme.background,color:theme.foreground,border:"1px solid "+theme.secondary,borderRadius:16,overflow:"hidden"}}>
 <header style={{background:theme.primary,color:"#fff",padding:16}}><strong>{title||"نام پورتال"}</strong><p>خانه · محتوا · پخش زنده</p></header>
 <div style={{display:"grid",gap:12,padding:16}}>{(blocks.length?blocks:[{type:"Hero",title:"به پورتال خوش آمدید",text:"پیش‌نمایش رنگ و چیدمان"},{type:"Catalog",title:"محتوای منتخب"}] as Block[]).map((b,i)=><div key={i} style={{padding:18,border:"1px solid "+theme.secondary,borderRadius:12,background:b.type==="Hero"?theme.secondary:b.type==="Banner"?theme.accent:theme.background,color:b.type==="Hero"?"#fff":theme.foreground}}><small>{names[b.type]}</small><h3>{b.title||names[b.type]}</h3>{b.text&&<p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{b.text}</p>}{(b.type==="Catalog"||b.type==="Live")&&<div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8}}>{[1,2,3].map(n=><div key={n} style={{background:theme.primary,borderRadius:8,height:42,opacity:.75}}/>)}</div>}</div>)}</div><footer style={{padding:16,background:theme.secondary,color:"#fff"}}>پابرگ نمونه · {title}</footer></section>
}
export function ThemeBuilder({tenant,value}:{tenant:string;value:PortalSettings}){
 const [state,action,pending]=useActionState(savePortal,{error:"",success:""});
 const [theme,setTheme]=useState(value.theme),[title,setTitle]=useState(value.title);
 return <section className="management-card"><h2>هویت بصری پورتال</h2><form action={action} className="management-form" onSubmit={e=>{if(!window.confirm("تنظیمات ظاهر پورتال ذخیره شود؟"))e.preventDefault()}}>
 <input type="hidden" name="operation" value="theme"/>{value.rowVersion&&<input type="hidden" name="rowVersion" value={value.rowVersion}/>}
 <label>عنوان برند<input name="title" value={title} onChange={e=>setTitle(e.target.value)} required maxLength={200}/></label>
 <label>کلید لوگوی موجود در فضای ذخیره‌سازی<input name="logoKey" dir="ltr" defaultValue={value.logoKey} maxLength={500} placeholder={"tenants/"+tenant+"/..."}/></label><p>این فرم فایل لوگو را بارگذاری نمی‌کند.</p>
 <label>توضیحات SEO<textarea name="seoDescription" defaultValue={value.seoDescription} maxLength={500} rows={4}/></label>
 <div className="permission-grid">{(Object.keys(defaultTheme) as (keyof Theme)[]).map((k,i)=><label className="permission-tile" key={k}>{["اصلی","ثانویه","تأکیدی","پس‌زمینه","متن"][i]}<input aria-label={k} type="color" name={k} value={theme[k]} onChange={e=>setTheme(t=>({...t,[k]:e.target.value}))}/><span dir="ltr">{theme[k]}</span></label>)}</div>
 <Button type="submit" disabled={pending||!!state.success}>{pending?"در حال ثبت…":"ذخیره ظاهر"}</Button>{state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}</form>
 <h2>پیش‌نمایش زنده رنگ‌بندی</h2><Preview title={title} theme={theme}/><p className="management-hint">پیش‌نمایش شماتیک است؛ سربرگ و پابرگ مستقل قابل ذخیره نیستند.</p></section>
}
export function PageBuilder({value,theme,brand}:{value?:PortalPage;theme:Theme;brand:string}){
 const [state,action,pending]=useActionState(savePortal,{error:"",success:""});
 const [blocks,setBlocks]=useState<Block[]>(value?.layout??[]),[title,setTitle]=useState(value?.title??""),[published,setPublished]=useState(value?.published??false);
 function move(i:number,d:number){setBlocks(a=>{const j=i+d;if(j<0||j>=a.length)return a;const b=[...a];[b[i],b[j]]=[b[j],b[i]];return b})}
 function edit(i:number,field:"title"|"text",v:string){setBlocks(a=>a.map((b,j)=>j===i?{...b,[field]:v}:b))}
 return <section className="management-card"><h2>{value?"ویرایش صفحه":"صفحه جدید"}</h2><form className="management-form" action={action} onSubmit={e=>{if(!window.confirm(published?"صفحه با وضعیت منتشرشده ذخیره شود؟":"پیش‌نویس ذخیره شود؟"))e.preventDefault()}}>
 <input type="hidden" name="operation" value="page"/><input type="hidden" name="layout" value={JSON.stringify(blocks)}/>
 <label>عنوان صفحه<input name="title" required maxLength={200} value={title} onChange={e=>setTitle(e.target.value)}/></label><label>نشانی صفحه<input name="slug" required maxLength={100} pattern="[a-zA-Z0-9-]+" dir="ltr" defaultValue={value?.slug??"home"} readOnly={!!value}/></label>
 <div className="permission-grid">{(Object.keys(names) as Block["type"][]).map(type=><Button key={type} type="button" disabled={blocks.length>=100} onClick={()=>setBlocks(a=>[...a,{type,title:names[type],text:""}])}>افزودن {names[type]}</Button>)}</div>
 {blocks.map((b,i)=><article className="tile" key={i}><h3>{i+1}. {names[b.type]}</h3><div className="permission-grid"><Button type="button" disabled={i===0} onClick={()=>move(i,-1)}>بالا</Button><Button type="button" disabled={i===blocks.length-1} onClick={()=>move(i,1)}>پایین</Button><Button type="button" onClick={()=>setBlocks(a=>a.filter((_,j)=>i!==j))}>حذف</Button></div><label>عنوان بخش<input value={b.title??""} maxLength={200} onChange={e=>edit(i,"title",e.target.value)}/></label><label>متن بخش<textarea value={b.text??""} maxLength={2000} onChange={e=>edit(i,"text",e.target.value)}/></label></article>)}
 <label className="permission-tile"><input type="checkbox" name="published" checked={published} onChange={e=>setPublished(e.target.checked)}/> منتشرشده</label><p>ذخیره صفحه موجود جایگزین نسخه قبلی می‌شود؛ API صفحه کنترل نسخه هم‌زمان ندارد. برای ایجاد صفحه، نشانی استفاده‌نشده انتخاب کنید.</p>
 <Button type="submit" disabled={pending||!!state.success||JSON.stringify(blocks).length>64000}>{pending?"در حال ثبت…":"ذخیره صفحه"}</Button>{state.error&&<p role="alert" className="management-error">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}</form>
 <h2>پیش‌نمایش صفحه: {title}</h2><Preview title={brand} theme={theme} blocks={blocks}/><p>محتوای پویا در پیش‌نمایش نمونه است؛ نتیجه نهایی به رندر پورتال عمومی وابسته است.</p></section>
}
