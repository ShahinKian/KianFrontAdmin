import {modules} from "./modules";
import type {Locale} from "../lib/localization";
type Copy=[string,string,string[]];
const en:Record<string,Copy>={
Tenants:["Tenants","Organizations and media centers",["Tenants","Media centers"]],
Access:["Users & access","Roles and permissions",["Users","Roles","Permissions","Role assignments","Security history"]],
Media:["Media center","Video, audio and series",["Content","Categories","Rights & publishing","Contributors","Protection & watermark","DRM packages","DRM queues"]],
Live:["Live streaming","Channels and schedules",["Channels","Schedule","Recordings","Control room"]],
Learning:["Learning","Courses, classes and exams",["Courses","Classes","Assessments","Learning paths","Sales & orders","Certificates"]],
Advertising:["Advertising","Campaigns and ads",["Campaigns","Advertisers","Categories","Ad policy","Contracts & production orders","Live ad reports"]],
Commerce:["Commerce","Subscriptions and invoices",["Plans","Subscriptions","Invoices","Markets","Regional pricing","Tax & coupons","Exchange rates"]],
Storage:["Media infrastructure","Files and storage",["Files","Processing","Storage"]],
Branding:["Portal design","Custom branding and templates",["Appearance","Pages","Domains"]],
Analytics:["Analytics","Reports and performance",["Executive dashboard","Playback quality"]],
Inbox:["Notifications","Messages and alerts",["Inbox","Send notification"]],
Settings:["Settings","Platform configuration",["Language & region","General settings"]]};
const ar:Record<string,Copy>={
Tenants:["إدارة العملاء","المؤسسات والمراكز الإعلامية",["العملاء","المراكز الإعلامية"]],
Access:["المستخدمون والصلاحيات","الأدوار والأذونات",["المستخدمون","الأدوار","الأذونات","تعيين الأدوار","سجل الأمان"]],
Media:["المركز الإعلامي","الفيديو والصوت والمسلسلات",["المحتوى","التصنيفات","الحقوق والنشر","فريق الإنتاج","الحماية والعلامة المائية","حزم DRM","قوائم معالجة DRM"]],
Live:["البث المباشر","القنوات والجداول",["القنوات","جدول البث","التسجيلات","غرفة التحكم"]],
Learning:["التعليم","الدورات والفصول والاختبارات",["الدورات","الفصول","الاختبارات","مسارات التعلم","المبيعات والطلبات","الشهادات"]],
Advertising:["الإعلانات","الحملات والإعلانات",["الحملات","المعلنون","تصنيفات الإعلانات","سياسة العرض","العقود وطلبات الإنتاج","تقارير البث المباشر"]],
Commerce:["الشؤون المالية","الاشتراكات والفواتير",["الخطط","الاشتراكات","الفواتير","الأسواق","التسعير الإقليمي","الضرائب والقسائم","أسعار الصرف"]],
Storage:["البنية الإعلامية","الملفات والتخزين",["الملفات","المعالجة","التخزين"]],
Branding:["تصميم البوابة","الهوية والقوالب المخصصة",["المظهر","الصفحات","النطاقات"]],
Analytics:["التحليلات","التقارير والأداء",["لوحة الإدارة","جودة التشغيل"]],
Inbox:["الإشعارات","الرسائل والتنبيهات",["صندوق الوارد","إرسال إشعار"]],
Settings:["الإعدادات","تهيئة المنصة",["اللغة والمنطقة","الإعدادات العامة"]]};
export function localizedModules(locale:Locale){return modules.map(m=>{const c=(locale==="en-US"?en:locale==="ar-SA"?ar:{})[m.en];return c?{...m,title:c[0],desc:c[1],sections:c[2]}:m})}
export function translate(locale:Locale,fa:string,en:string,ar:string){return locale==="en-US"?en:locale==="ar-SA"?ar:fa}
