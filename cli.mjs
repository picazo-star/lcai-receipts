#!/usr/bin/env node
import {writeFile} from "node:fs/promises";
import {buildReceipt,receiptToMarkdown,verifyTx} from "./receipt.mjs";
const args=process.argv.slice(2);
const get=(f,d)=>{const i=args.indexOf(f);return i>=0?args[i+1]:d;};
const prompt=args.filter(a=>!a.startsWith("--")&&a!==get("--model")&&a!==get("--out")).join(" ");
if(!prompt||args.includes("--help")){console.log('Usage: LIGHTCHAIN_API_KEY=... lcai-receipts "your prompt" [--model gemma4:e2b] [--out receipt]');process.exit(prompt?0:1);}
const key=process.env.LIGHTCHAIN_API_KEY;
if(!key){console.error("Set LIGHTCHAIN_API_KEY (never commit it).");process.exit(1);}
const model=get("--model","gemma4:e2b");
const base=process.env.LIGHTCHAIN_API_BASE||"https://chat-api.mainnet.lightchain.ai";
const res=await fetch(`${base}/v1/chat/completions`,{method:"POST",
  headers:{"content-type":"application/json",authorization:`Bearer ${key}`},
  body:JSON.stringify({model,messages:[{role:"user",content:prompt}]})});
if(!res.ok){console.error(`API HTTP ${res.status}: ${await res.text()}`);process.exit(1);}
let header=null;try{header=JSON.parse(res.headers.get("x-lightchain"));}catch{}
const receipt=buildReceipt({model,prompt,response:await res.json(),header});
receipt.verification=await verifyTx(receipt.tx_hash);
const out=get("--out","receipt");
await writeFile(`${out}.json`,JSON.stringify(receipt,null,2)+"\n");
await writeFile(`${out}.md`,receiptToMarkdown(receipt));
console.log(receiptToMarkdown(receipt));
console.log(`Saved ${out}.json and ${out}.md — verified: ${receipt.verification.verified}`);
