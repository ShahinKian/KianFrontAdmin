import {readPreferences} from "../lib/preferences";
import {headerInbox} from "../lib/notifications";
import {requireContext} from "../lib/session";
import {Workspace} from "../components/workspace";
export default async function Home(){const {session,context}=await requireContext();return <Workspace preferences={await readPreferences()} notifications={await headerInbox(session,context.tenantId,context.modules)} account={session.displayName} access={context.roleHints} enabled={context.modules}/>}
