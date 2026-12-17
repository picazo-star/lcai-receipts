import test from "node:test"; import assert from "node:assert/strict";
import {buildReceipt,parseStreamText,receiptToMarkdown,verifyTx} from "../receipt.mjs";
const mock={id:"chatcmpl-3619",job_id:3619,session_id:2888,model:"gemma4:e2b",
 tx_hash:"0x6f71e67961e0d3f22663cb81037d2fc8e70bccf56a26bfb66a3a06e9774b3ac8",
 choices:[{message:{content:"On-chain inference is transparent."}}]};
test("builds receipt from API response",()=>{
 const r=buildReceipt({model:"gemma4:e2b",prompt:"Why on-chain?",response:mock,now:new Date("2026-12-17T00:00:00Z")});
 assert.equal(r.job_id,3619); assert.equal(r.answer,"On-chain inference is transparent.");
 assert.match(receiptToMarkdown(r),/lightscan\.app\/tx\/0x6f71/);
});
test("reads lightchain object and x-lightchain header",()=>{
 const lc={job_id:"210974",session_id:"184887",tx_hash:"0xe150d3ce",worker:"0x884E"};
 const r=buildReceipt({model:"gemma4:e2b",prompt:"hi",response:{choices:[{message:{content:"verified"}}],lightchain:lc}});
 assert.equal(r.job_id,"210974"); assert.equal(r.tx_hash,"0xe150d3ce"); assert.equal(r.worker,"0x884E");
 const r2=buildReceipt({model:"gemma4:e2b",prompt:"hi",response:{choices:[{message:{content:"verified"}}]},header:lc});
 assert.equal(r2.job_id,"210974"); assert.equal(r2.session_id,"184887");
});
test("parses SSE stream, lightchain from last chunk",()=>{
 const sse=[
  'data: {"id":"chatcmpl-1","model":"gemma4:e2b","choices":[{"delta":{"content":"1, 2"}}]}',
  'data: {"id":"chatcmpl-1","model":"gemma4:e2b","choices":[{"delta":{"content":", 3"}}]}',
  'data: {"id":"chatcmpl-1","model":"gemma4:e2b","choices":[{"delta":{},"finish_reason":"stop"}],"lightchain":{"job_id":"210982","session_id":"184887","tx_hash":"0x02f335","worker":"0x884E"}}',
  "data: [DONE]",""].join("\n\n");
 const p=parseStreamText(sse);
 assert.equal(p.answer,"1, 2, 3"); assert.equal(p.lightchain.job_id,"210982");
 const r=buildReceipt({model:"gemma4:e2b",prompt:"count",response:{model:p.model,answer:p.answer,lightchain:p.lightchain}});
 assert.equal(r.answer,"1, 2, 3"); assert.equal(r.tx_hash,"0x02f335");
});
test("verifyTx reads receipt status",async()=>{
 const fetchFn=async()=>({json:async()=>({result:{status:"0x1",blockNumber:"0x1c"}})});
 assert.deepEqual(await verifyTx(mock.tx_hash,{fetchFn}),{verified:true,block_number:28,status:"0x1"});
 assert.equal((await verifyTx(null)).verified,false);
});
