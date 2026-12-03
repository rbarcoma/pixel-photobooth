import {z} from 'zod';

const realText=z.string().trim().min(2).refine(value=>!/^\s*(todo|tbd|placeholder|your name|operator name|your company|replace.*|\[.*\])\s*$/i.test(value),'Use the actual public operator information.');
const email=z.union([z.literal(''),z.email().refine(value=>!/@(?:.*\.)?(?:example\.(?:com|org|net)|localhost)$|\.(?:invalid|example|test)$/i.test(value),'Use a working contact address, not an example domain.')]);
export const publicPolicySchema=z.object({
 serviceName:realText,
 operatorName:realText,
 country:realText,
 privacyEmail:email,
 instagramUrl:z.union([z.literal(''),z.url().refine(value=>{const url=new URL(value);return url.protocol==='https:'&&['instagram.com','www.instagram.com'].includes(url.hostname)&&url.pathname.length>1&&!url.username&&!url.password;},'Use an HTTPS Instagram profile URL.')]),
 policyUpdatedAt:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value=>{const time=Date.parse(`${value}T00:00:00Z`);return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===value;},'Use a valid policy revision date.'),
}).refine(value=>Boolean(value.privacyEmail||value.instagramUrl),{message:'Provide a monitored privacy/removal contact.',path:['privacyEmail']});
