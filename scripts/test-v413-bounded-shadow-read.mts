import assert from "node:assert/strict";
import {
 chunksV413,readExactByIdV413,readManyByKeysV413,
 V413_BATCH_SIZE,V413_MAX_SHADOW_EVENTS,V413_MAX_CANONICAL_ANSWERS,V413_MAX_PARALLEL_READS,
} from "../lib/learning/v413-bounded-shadow-read.ts";

const ids=(count:number)=>Array.from({length:count},(_,i)=>"id-"+i);
let tests=0;
const test=async(label:string,run:()=>Promise<void>|void)=>{
 try{await run();tests++;}catch(error){throw new Error("V4.13 pagination: "+label,{cause:error})}
};
await test("all 168 events fit seven-domain minimum, no lost pages",async()=>{
 const keys=ids(168),pages=chunksV413(keys);
 assert.equal(pages.length,Math.ceil(keys.length/V413_BATCH_SIZE));
 assert.deepEqual(pages.flat(),keys);
 const seen:string[][]=[];
 const rows=await readExactByIdV413(keys,async chunk=>{
   seen.push(chunk);
   return {data:chunk.map(id=>({id,content:id})),error:null};
 });
 assert.equal(seen.length,5);
 assert.deepEqual(rows.map(row=>row.id),keys);
});
await test("at max 600 immutable events, every page is retrieved",async()=>{
 const keys=ids(V413_MAX_SHADOW_EVENTS);
 const rows=await readExactByIdV413(keys,async chunk=>
   ({data:chunk.map(id=>({id})),error:null}));
 assert.equal(rows.length,600);
});
await test("out-of-bounds provenance key sets fail without truncation",()=>{
 assert.ok(V413_MAX_SHADOW_EVENTS<V413_MAX_CANONICAL_ANSWERS);
 assert.throws(()=>chunksV413(ids(V413_MAX_CANONICAL_ANSWERS+1)),
   /invalid or unbounded evidence keys/);
});
await test("a missing page row fails closed",async()=>{
 await assert.rejects(readExactByIdV413(ids(45),async chunk=>
   ({data:chunk.length===40?chunk.slice(1).map(id=>({id})):chunk.map(id=>({id})),error:null})),
   /missing evidence rows/);
});
await test("a forged extra row fails closed",async()=>{
 await assert.rejects(readExactByIdV413(["id-1"],async chunk=>
   ({data:[{id:chunk[0]},{id:"foreign"}],error:null})),
   /foreign or duplicated evidence row/);
});
await test("duplicate evidence identities fail before requests",async()=>{
 await assert.rejects(readExactByIdV413(["same","same"],async chunk=>
   ({data:chunk.map(id=>({id})),error:null})),
   /invalid or unbounded evidence keys/);
});
await test("data-service error does not cause partial result",async()=>{
 await assert.rejects(readExactByIdV413(ids(41),async chunk=>
   ({data:chunk.length===40?chunk.map(id=>({id})):null,error:chunk.length===40?null:new Error("API down")})),
   /evidence lookup unavailable/);
});
await test("one-to-many canonical reads retain all answers",async()=>{
 const keys=ids(60);
 const rows=await readManyByKeysV413(keys,async chunk=>
   ({data:chunk.flatMap(id=>[1,2,3].map(step=>({runId:id,step}))),error:null}));
 assert.equal(rows.length,180);
 assert.equal(new Set(rows.map(row=>row.runId)).size,60);
});
await test("oversized provenance result refuses implicit truncation",async()=>{
 await assert.rejects(readManyByKeysV413(["id"],async ()=>
   ({data:Array.from({length:951},(_,i)=>({id:String(i)})),error:null})),
   /unbounded provenance page/);
});
await test("bounded concurrency preserves evidence ordering",async()=>{
 const keys=ids(169);let active=0,maxActive=0;
 const rows=await readExactByIdV413(keys,async chunk=>{
  active++;maxActive=Math.max(maxActive,active);
  await new Promise(resolve=>setTimeout(resolve,chunk[0]==="id-0"?15:2));
  active--;
  return {data:chunk.map(id=>({id})),error:null};
 });
 assert.deepEqual(rows.map(x=>x.id),keys);
 assert.ok(maxActive>1 && maxActive<=V413_MAX_PARALLEL_READS);
});
await test("bounded provenance concurrency preserves all row data",async()=>{
 const keys=ids(131);let active=0,maxActive=0;
 const rows=await readManyByKeysV413(keys,async chunk=>{
  active++;maxActive=Math.max(maxActive,active);
  await new Promise(resolve=>setTimeout(resolve,chunk[0]==="id-0"?12:1));
  active--;
  return {data:chunk.flatMap(id=>[{id,type:"one"},{id,type:"two"}]),error:null};
 });
 assert.deepEqual(rows.flatMap((x,i)=>i%2===0?[x.id]:[]),keys);
 assert.ok(maxActive>1 && maxActive<=V413_MAX_PARALLEL_READS);
});
await test("errors in concurrent evidence batches remain fatal",async()=>{
 await assert.rejects(readExactByIdV413(ids(95),async chunk=>
   ({data:chunk[0]==="id-40"?null:chunk.map(id=>({id})),error:chunk[0]==="id-40"?new Error("db"):null})),
  /evidence lookup unavailable/);
});
console.log("PASS V4.13: "+tests+" pagination and data-integrity tests");
