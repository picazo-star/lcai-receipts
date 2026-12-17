import test from "node:test"; import assert from "node:assert/strict";
import {buildReceipt,receiptToMarkdown,verifyTx} from "../receipt.mjs";
const mock={id:"chatcmpl-3619",job_id:3619,session_id:2888,model:"gemma4:e2b",
 tx_hash:"0x6f71e67961e0d3f22663cb81037d2fc8e70bccf56a26bfb66a3a06e9774b3ac8",
 choices:[{message:{content:"On-chain inference is transparent."}}]};
test("builds receipt from API response",()=>{
 const r=buildReceipt({model:"gemma4:e2b",prompt:"Why on-chain?",response:mock,now:new Date("2026-12-17T00:00:00Z")});
 assert.equal(r.job_id,3619); assert.equal(r.answer,"On-chain inference is transparent.");
 assert.match(receiptToMarkdown(r),/lightscan\.app\/tx\/0x6f71/);
});
test("verifyTx reads receipt status",async()=>{
 const fetchFn=async()=>({json:async()=>({result:{status:"0x1",blockNumber:"0x1c"}})});
 assert.deepEqual(await verifyTx(mock.tx_hash,{fetchFn}),{verified:true,block_number:28,status:"0x1"});
 assert.equal((await verifyTx(null)).verified,false);
});
