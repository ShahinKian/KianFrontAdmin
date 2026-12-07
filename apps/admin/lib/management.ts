import "server-only";
import {redirect} from "next/navigation";
import {api,guid,requireSession,type Session} from "./session";
export type ManagedTenant={publicId:string;name:string;isActive:boolean};
export type Center={publicId:string;name:string;description:string;vodType:number};
export function pageNumber(raw:unknown){const n=typeof raw==="string"?Number(raw):1;return Number.isInteger(n)&&n>=1&&n<=100000?n:1}
export async function platformSession(){const s=await requireSession();if(!s.roles.includes("Admin"))redirect("/");return s}
export async function array(s:Session,path:string){const r=await api(path,"GET",undefined,s.access);if(r.status===401)redirect("/renew");if(!r.ok)throw Error("Management API unavailable");const data:unknown=await r.json();if(!Array.isArray(data))throw Error("Invalid list");return data}
export async function managedTenants(s:Session,page:number,filter:string):Promise<ManagedTenant[]>{const data=await array(s,"/tenants/administration?page="+page+"&size=25"+(filter==="active"?"&active=true":filter==="inactive"?"&active=false":""));if(!data.every(x=>x&&guid(x.publicId)&&typeof x.name==="string"&&typeof x.isActive==="boolean"))throw Error("Invalid tenant list");return data}
export async function centers(s:Session,tenant:string,page:number):Promise<Center[]>{if(!guid(tenant))throw Error("Invalid tenant");const data=await array(s,"/tenants/"+tenant+"/centers?page="+page+"&size=25");if(!data.every(x=>x&&guid(x.publicId)&&typeof x.name==="string"&&typeof x.description==="string"&&Number.isInteger(x.vodType)))throw Error("Invalid center list");return data}

export type Member={userId:number;tenantRole:string;joinedAtDate:string|null};
export async function members(s:Session,tenant:string,page:number):Promise<Member[]>{if(!guid(tenant))throw Error("Invalid tenant");const data=await array(s,"/tenants/"+tenant+"/members?page="+page+"&size=25");if(!data.every(x=>x&&Number.isSafeInteger(x.userId)&&x.userId>0&&["Owner","Editor","Viewer"].includes(x.tenantRole)))throw Error("Invalid member list");return data}
export async function permissions(s:Session,tenant:string):Promise<string[]>{if(!guid(tenant))throw Error("Invalid tenant");const data=await array(s,"/tenants/"+tenant+"/access/permissions");if(!data.every(x=>typeof x==="string"))throw Error("Invalid permission list");return data}
export type AccessRole={id:string;name:string;permissions:{permission:string}[]};
export async function roles(s:Session,tenant:string):Promise<AccessRole[]>{if(!guid(tenant))throw Error("Invalid tenant");const data=await array(s,"/tenants/"+tenant+"/access/roles");if(!data.every(x=>x&&guid(x.id)&&typeof x.name==="string"&&Array.isArray(x.permissions)&&x.permissions.every((p:unknown)=>typeof (p as {permission?:unknown})?.permission==="string")))throw Error("Invalid role list");return data}

export type Assignment={id:string;roleId:string;userId:number;centerId:string|null};
export type Audit={id:string;actorId:number;action:string;resourceId:string;subjectUserId:number|null;createdUtc:string};
export async function assignments(s:Session,tenant:string,page:number):Promise<Assignment[]>{if(!guid(tenant))throw Error("Invalid tenant");const data=await array(s,"/tenants/"+tenant+"/access/assignments?page="+page+"&size=25");if(!data.every(x=>x&&guid(x.id)&&guid(x.roleId)&&Number.isSafeInteger(x.userId)&&x.userId>0&&(x.centerId===null||guid(x.centerId))))throw Error("Invalid assignment list");return data}
export async function audit(s:Session,tenant:string,page:number):Promise<Audit[]>{if(!guid(tenant))throw Error("Invalid tenant");const data=await array(s,"/tenants/"+tenant+"/access/audit?page="+page+"&size=25");if(!data.every(x=>x&&guid(x.id)&&guid(x.resourceId)&&Number.isSafeInteger(x.actorId)&&typeof x.action==="string"&&typeof x.createdUtc==="string"))throw Error("Invalid audit list");return data}
