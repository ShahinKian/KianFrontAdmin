"use client";
export default function ErrorPage({reset}:{error:Error&{digest?:string};reset:()=>void}){return <main className="auth-single"><section className="auth-card"><h1>ارتباط با سرویس برقرار نشد</h1><p>تنظیمات اتصال و وضعیت بک‌اند را بررسی کنید.</p><button className="auth-submit" onClick={reset}>تلاش مجدد</button><a href="/login">بازگشت به ورود</a></section></main>}
