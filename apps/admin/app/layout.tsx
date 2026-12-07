import type {Metadata} from "next";
import "@fontsource-variable/vazirmatn";
import "@kian/ui/styles.css";
import "./globals.css";
export const metadata:Metadata={title:"Kian | admin",description:"Kian platform"};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="fa" dir="rtl"><body>{children}</body></html>}
