import {readPreferences} from "../../../lib/preferences";
import {headerInbox} from "../../../lib/notifications";
import {requireContext} from "../../../lib/session";
import {notFound} from "next/navigation";
import {modules} from "../../../components/modules";
import {Workspace} from "../../../components/workspace";
export default async function Page({params}:{params:Promise<{module:string}>}){
 const {module}=await params;
 if(!modules.some(m=>m.en.toLowerCase()===module))notFound();
 const {session,context}=await requireContext();
 return <Workspace preferences={await readPreferences()} notifications={await headerInbox(session,context.tenantId,context.modules)} account={session.displayName} access={context.roleHints} enabled={context.modules} moduleId={module}/>;
}
