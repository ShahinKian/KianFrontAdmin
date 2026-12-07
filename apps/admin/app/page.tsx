import {requireContext} from "../lib/session";
import {Workspace} from "../components/workspace";
export default async function Home(){const {session,context}=await requireContext();return <Workspace account={session.displayName} access={context.roleHints} enabled={context.modules}/>}
