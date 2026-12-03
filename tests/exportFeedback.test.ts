import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isActionCancelled,requiresShareConfirmation,shareImage} from '../src/lib/exportFeedback';
import {showPrintPreview} from '../src/lib/printPreview';

const file=new File(['photo'],'memory.png',{type:'image/png'});
test('native sharing completes only after the share promise resolves',async()=>{
 let resolve!:()=>void;let sent:ShareData|undefined;
 const action=shareImage({canShare:()=>true,share:data=>{sent=data;return new Promise<void>(done=>{resolve=done;});}},file);
 let finished=false;void action.then(()=>{finished=true;});
 await Promise.resolve();assert.equal(finished,false);assert.deepEqual(sent?.files,[file]);
 resolve();assert.equal(await action,'shared');
});
test('canceling native sharing is silent; genuine failures stay errors',async()=>{
 assert.equal(await shareImage({canShare:()=>true,share:async()=>{throw new DOMException('Canceled','AbortError');}},file),'cancelled');
 const error=new DOMException('Permission denied','NotAllowedError');
 await assert.rejects(shareImage({share:async()=>{throw error;}},file),error);
 assert.equal(isActionCancelled(null),false);assert.equal(isActionCancelled(Error('Failure')),false);
});
test('unsupported image sharing does not initiate a share or silently download a file',async()=>{
 let invoked=false;
 assert.equal(await shareImage({canShare:()=>false,share:async()=>{invoked=true;}},file),'unsupported');
 assert.equal(invoked,false);
 assert.equal(await shareImage({},file),'unsupported');
 assert.equal(requiresShareConfirmation('Win32'),true);
 assert.equal(requiresShareConfirmation('MacIntel'),false);
});

function previewFixture(){
 const events=new EventTarget();
 const print=new EventTarget(),confirm=Object.assign(new EventTarget(),{hidden:true}),close=new EventTarget();
 const image={src:'',onload:null as (()=>void)|null};let prints=0,closed=false,confirmed=0;
 const tab={
  document:{open(){},write(){},close(){},getElementById:(id:string)=>({print,confirm,close})[id],querySelector:()=>image},
  addEventListener:events.addEventListener.bind(events),
  get closed(){return closed;},focus(){},print(){prints++;},close(){closed=true;},
 } as unknown as Window;
 showPrintPreview(tab,'data:image/png;base64,photo',()=>{confirmed++;});
 return {events,print,confirm,close,image,get prints(){return prints;},get closed(){return closed;},get confirmed(){return confirmed;}};
}
test('closing or canceling print preview never produces a success confirmation',()=>{
 const f=previewFixture();f.image.onload!();assert.equal(f.prints,1);
 // Browsers fire this event on both Print and Cancel.
 f.events.dispatchEvent(new Event('afterprint'));assert.equal(f.confirmed,0);
 f.close.dispatchEvent(new Event('click'));assert.equal(f.closed,true);assert.equal(f.confirmed,0);
});
test('a print success requires an explicit confirmation and fires once',()=>{
 const f=previewFixture();f.confirm.dispatchEvent(new Event('click'));assert.equal(f.confirmed,0);
 f.events.dispatchEvent(new Event('afterprint'));
 assert.equal(f.confirm.hidden,false);assert.equal(f.confirmed,0);
 f.confirm.dispatchEvent(new Event('click'));f.confirm.dispatchEvent(new Event('click'));
 assert.equal(f.confirmed,1);assert.equal(f.closed,true);
});
