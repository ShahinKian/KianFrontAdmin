import {headerInbox} from "../lib/notifications";
import {requireContext} from "../lib/session";
import {Workspace} from "../components/workspace";
export default async function Home(){const {session,context}=await requireContext();return <Workspace notifications={await headerInbox(session,context.tenantId,context.modules)} account={session.displayName} access={context.roleHints} enabled={context.modules}/>}
