"use client";
import {useActionState} from "react";
import {renew,logout} from "../actions";
export default function Page(){const [state,action,pending]=useActionState(renew,{error:""});return <main className="auth-single"><section className="auth-card"><h1>تمدید نشست کاربری</h1><p>برای ادامه، نشست خود را تمدید کنید.</p><form action={action}>{state.error&&<p role="alert" className="auth-error">{state.error}</p>}<button className="auth-submit" disabled={pending}>{pending?"در حال تمدید…":"تمدید نشست"}</button></form><form action={logout}><button className="auth-secondary">خروج و ورود مجدد</button></form></section></main>}
