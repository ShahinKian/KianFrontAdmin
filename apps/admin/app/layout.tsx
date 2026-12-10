import {readPreferences} from "../lib/preferences";
import type {Metadata} from "next";
import "@fontsource-variable/vazirmatn";
import "@kian/ui/styles.css";
import "./globals.css";
export const metadata:Metadata={title:"Kian | admin",description:"Kian platform"};
export default async function Layout({children}:{children:React.ReactNode}){const p=await readPreferences();return <html lang={p.locale} dir={p.locale==="en-US"?"ltr":"rtl"}><body data-kian-product="admin">{children}</body></html>}
