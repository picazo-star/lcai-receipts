#!/usr/bin/env node
import {writeFile} from "node:fs/promises";
import {buildReceipt,parseStreamText,receiptToMarkdown,verifyTx} from "./receipt.mjs";
const args=process.argv.slice(2);
const get=(f,d)=>{const i=args.indexOf(f);return i>=0?args[i+1]:d;};
const stream=args.includes("--stream");
const prompt=args.filter(a=>!a.startsWith("--")&&a!==get("--model")&&a!==get("--out")).join(" ");
if(!prompt||args.includes("--help")){
  console.log("Usage: LIGHTCHAIN_API_KEY=... node cli.mjs [--stream] [--model MODEL] [--out NAME] \"your prompt\"");
  process.exit(prompt?0:1);
}
const key=process.env.LIGHTCHAIN_API_KEY;
if(!key){console.error("Set LIGHTCHAIN_API_KEY (never commit it).");process.exit(1);}
const model=get("--model","gemma4:e2b");
const base=process.env.LIGHTCHAIN_API_BASE||"https://chat-api.mainnet.lightchain.ai";
const res=await fetch(`${base}/v1/chat/completions`,{method:"POST",
  headers:{"content-type":"application/json",authorization:`Bearer ${key}`},
  body:JSON.stringify({model,stream,messages:[{role:"user",content:prompt}]})});
if(!res.ok){console.error(`API HTTP ${res.status}: ${await res.text()}`);process.exit(1);}
let header=null;try{header=JSON.parse(res.headers.get("x-lightchain"));}catch{}
let response;
if(stream){
  // Print tokens as they arrive, keep the raw SSE for the receipt.
  const decoder=new TextDecoder(); let raw="",printed=0;
  for await(const part of res.body){
    raw+=decoder.decode(part,{stream:true});
    const {answer}=parseStreamText(raw);
    if(answer.length>printed){process.stdout.write(answer.slice(printed));printed=answer.length;}
  }
  process.stdout.write("\n\n");
  const parsed=parseStreamText(raw);
  response={model:parsed.model,answer:parsed.answer,lightchain:parsed.lightchain,usage:parsed.usage};
}else{
  response=await res.json();
}
const receipt=buildReceipt({model,prompt,response,header});
receipt.verification=await verifyTx(receipt.tx_hash);
const out=get("--out","receipt");
await writeFile(`${out}.json`,JSON.stringify(receipt,null,2)+"\n");
await writeFile(`${out}.md`,receiptToMarkdown(receipt));
console.log(receiptToMarkdown(receipt));
console.log(`Saved ${out}.json and ${out}.md — verified: ${receipt.verification.verified}`);
