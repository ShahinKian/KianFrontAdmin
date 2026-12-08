import "server-only";
import {cookies} from "next/headers";
import {preferences,defaults} from "./localization";
export async function readPreferences(){try{const raw=(await cookies()).get("kian-admin-locale")?.value;return raw&&raw.length<=512?preferences(JSON.parse(raw)):defaults}catch{return defaults}}
