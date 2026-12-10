export type Group="all"|"operations"|"business"|"platform";
const groups:Record<Exclude<Group,"all">,readonly string[]>={operations:["Media","Live","Learning","Storage"],business:["Advertising","Commerce","Analytics"],platform:["Tenants","Access","Branding","Inbox","Settings"]};
export const groupOf=(id:string):Group=>Object.entries(groups).find(([,ids])=>ids.includes(id))?.[0] as Group??"platform";
export function normalizeSearch(v:string){return v.normalize("NFKC").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[\u064b-\u065f\u0670]/g,"").replace(/\u200c/g," ").toLowerCase().trim()}
export function matchesSearch(query:string,fields:string[]){return normalizeSearch(query).split(/\s+/).filter(Boolean).every(t=>normalizeSearch(fields.join(" ")).includes(t))}
export function sectionVisible(id:string,index:number,admin:boolean,enabled:Record<string,boolean>){return !(id==="Tenants"&&index===0&&!admin)&&!(id==="Access"&&index===0&&!admin)&&!(id==="Access"&&index>0&&enabled.accessControl!==true)&&!(id==="Inbox"&&index===1&&!admin)}
