import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import Legal from '../src/pages/Legal';
import {CookieBanner} from '../src/components/Shell';
import {policyContent,policyUpdatedLabel,type PolicyPage} from '../src/content/legal';
import {STORAGE_NOTICE_KEY,STORAGE_NOTICE_EVENT,acknowledgeStorageNotice,hasStorageAcknowledgement,resetStorageAcknowledgement} from '../src/lib/storageNotice';
import {publicPolicySchema} from '../scripts/policy-config';
import {SESSION_SECONDS} from '../server/config';
import site from '../src/config/publicSite.json';

const valid={serviceName:'Photo Booth',operatorName:'Test Operator',country:'Philippines',privacyEmail:'privacy@real-company.org',instagramUrl:'',policyUpdatedAt:'2026-12-03'};
test('publication validation requires a real operator, country and monitored contact configuration',()=>{
 assert.equal(publicPolicySchema.safeParse(valid).success,true);
 for(const change of [{operatorName:''},{country:''},{privacyEmail:''},{privacyEmail:'privacy@example.com'},{privacyEmail:'me@sample.test'},{operatorName:'YOUR NAME'},{policyUpdatedAt:'2026-02-30'}]){
  assert.equal(publicPolicySchema.safeParse({...valid,...change}).success,false,JSON.stringify(change));
 }
 assert.equal(publicPolicySchema.safeParse({...valid,privacyEmail:'',instagramUrl:'https://www.instagram.com/real-profile'}).success,true);
 assert.equal(publicPolicySchema.safeParse({...valid,instagramUrl:'javascript:alert(1)'}).success,false);
});
test('each public policy renders working section links, shared dates and policy navigation without demo/operator notices',()=>{
 assert.equal(publicPolicySchema.safeParse(site).success,true,'The actual publication configuration must pass validation.');
 for(const page of ['privacy','terms','cookies'] as PolicyPage[]){
  const markup=renderToStaticMarkup(createElement(MemoryRouter,null,createElement(Legal,{page})));
  assert.ok(!/starter policy|sample policy|demo deployment|Note for website operators|Before production/i.test(markup));
  assert.ok(markup.includes(policyUpdatedLabel));assert.ok(markup.includes('id="contact"'));
  assert.ok(markup.includes(site.operatorName));assert.ok(markup.includes(site.country));
  assert.ok(markup.includes(`href="mailto:${site.privacyEmail}"`));assert.ok(markup.includes(site.instagramUrl));
  for(const section of policyContent[page]){
   assert.ok(markup.includes(`id="${section.id}"`));assert.ok(markup.includes(`href="#${section.id}"`));
  }
  for(const route of ['/privacy','/terms','/cookies'])assert.ok(markup.includes(`href="${route}"`));
  if(page==='cookies'){assert.ok(markup.includes('<table>'));assert.ok(markup.includes('pixel-booth-session'));assert.ok(markup.includes('pixel-booth-cookie-choice'));}
 }
 assert.equal(SESSION_SECONDS/86400,365);
});
function memoryStorage(){
 const entries=new Map<string,string>();
 return {entries,getItem:(key:string)=>entries.get(key)??null,setItem:(key:string,value:string)=>{entries.set(key,value);},removeItem:(key:string)=>{entries.delete(key);}};
}
test('storage acknowledgement persists, accepts past choices, and resets only its own key',()=>{
 const storage=memoryStorage();const provider=()=>storage;
 assert.equal(hasStorageAcknowledgement(provider),false);
 acknowledgeStorageNotice(provider);assert.equal(hasStorageAcknowledgement(provider),true);
 for(const value of ['essential','preferences']){storage.setItem(STORAGE_NOTICE_KEY,value);assert.equal(hasStorageAcknowledgement(provider),true);}
 storage.setItem('pixel-booth-session','preserve-owner');resetStorageAcknowledgement(provider);
 assert.equal(hasStorageAcknowledgement(provider),false);assert.equal(storage.getItem('pixel-booth-session'),'preserve-owner');
});
test('blocked or unavailable local storage never crashes the notice or reset',()=>{
 const blocked=()=>{throw new DOMException('Storage blocked','SecurityError');};
 assert.equal(hasStorageAcknowledgement(blocked),false);assert.equal(acknowledgeStorageNotice(blocked),false);
 assert.doesNotThrow(()=>resetStorageAcknowledgement(blocked));
 const markup=renderToStaticMarkup(createElement(MemoryRouter,null,createElement(CookieBanner)));
 assert.ok(markup.includes('Got it'));assert.ok(!markup.includes('Allow preferences'));assert.equal((markup.match(/<button /g)??[]).length,1);
});
test('resetting the notice notifies the mounted app without reloading a photo session',()=>{
 const original=Object.getOwnPropertyDescriptor(globalThis,'window');const target=new EventTarget();let notices=0;
 target.addEventListener(STORAGE_NOTICE_EVENT,()=>{notices++;});
 Object.defineProperty(globalThis,'window',{value:target,configurable:true});
 try{resetStorageAcknowledgement(()=>memoryStorage());assert.equal(notices,1);}
 finally{if(original)Object.defineProperty(globalThis,'window',original);else Reflect.deleteProperty(globalThis,'window');}
});
