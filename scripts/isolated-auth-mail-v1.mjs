import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
assert.equal(process.env.GITHUB_ACTIONS,'true');
const origin='http://127.0.0.1:54324';
export async function readIsolatedEmailV1(email, predicate = () => true) {
 const mailbox=email.split('@')[0];
 for(let n=0;n<100;n++){
  const response=await fetch(origin+'/api/v1/messages');
  if(response.ok){
   const listing=await response.json();
   for(const item of listing.messages ?? []){
    if(!(item.To??[]).some(to=>to.Address===email))continue;
    const message=await (await fetch(origin+'/api/v1/message/'+encodeURIComponent(item.ID))).json();
    const body=message.HTML || message.Text || '';
    if(predicate(body))return body;
   }
  }else{
   const listing=await (await fetch(origin+'/api/v1/mailbox/'+encodeURIComponent(mailbox))).json();
   for(const item of [...listing].reverse()){
    const message=await (await fetch(origin+'/api/v1/mailbox/'+encodeURIComponent(mailbox)+'/'+encodeURIComponent(item.id))).json();
    const body=message.body?.html || message.body?.text || '';
    if(predicate(body))return body;
   }
  }
  await delay(200);
 }
 throw Error('Isolated email not received');
}
export function isolatedConfirmationUrlV1(body) {
 const encoded=body.match(/https?:[^\s"<>]+\/auth\/v1\/verify\?[^\s"<>]+/)?.[0];
 assert.ok(encoded,'Actual Auth verification link required');
 const url=new URL(encoded.replaceAll('&amp;','&'));
 assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'54321');return url.href;
}
