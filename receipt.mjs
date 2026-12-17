export function buildReceipt({model,prompt,response,header=null,now=new Date()}){
  const choice=response?.choices?.[0];
  const lc=response?.lightchain??header??{};
  return {
    schema:"lcai-receipt/v1",
    created_at:now.toISOString(),
    network:{name:"Lightchain AI Mainnet",chain_id:9200,explorer:"https://mainnet.lightscan.app"},
    model:model||response?.model||null,
    prompt,
    answer:choice?.message?.content??choice?.delta?.content??response?.answer??null,
    job_id:lc.job_id??response?.job_id??response?.jobId??null,
    session_id:lc.session_id??response?.session_id??response?.sessionId??null,
    tx_hash:lc.tx_hash??response?.tx_hash??response?.txHash??response?.transaction_hash??null,
    worker:lc.worker??response?.worker??null,
    usage:response?.usage??null,
  };
}
// Parse an OpenAI-style SSE stream. The Lightchain metadata (job_id, tx_hash,
// worker) arrives in the top-level `lightchain` object of the last chunk
// (and in the x-lightchain response header).
export function parseStreamText(text){
  let answer="",lightchain=null,model=null,usage=null,id=null;
  for(const line of String(text).split(/\r?\n/)){
    if(!line.startsWith("data:")) continue;
    const data=line.slice(5).trim();
    if(!data||data==="[DONE]") continue;
    let chunk; try{chunk=JSON.parse(data);}catch{continue;}
    model=chunk.model??model; id=chunk.id??id;
    if(chunk.lightchain) lightchain=chunk.lightchain;
    if(chunk.usage) usage=chunk.usage;
    const delta=chunk.choices?.[0]?.delta?.content;
    if(typeof delta==="string") answer+=delta;
  }
  return {answer,lightchain,model,usage,id};
}
export function receiptToMarkdown(r){
  const tx=r.tx_hash?`[${r.tx_hash}](${r.network.explorer}/tx/${r.tx_hash})`:"(not returned by API)";
  return `# Lightchain proof-of-inference receipt\n\n- **Model:** ${r.model}\n- **Job ID:** ${r.job_id}\n- **Session ID:** ${r.session_id}\n- **Transaction:** ${tx}\n- **Chain:** ${r.network.name} (${r.network.chain_id})\n- **Created:** ${r.created_at}\n\n## Prompt\n\n${r.prompt}\n\n## Answer\n\n${r.answer}\n`;
}
export async function verifyTx(txHash,{rpc="https://rpc.mainnet.lightchain.ai",fetchFn=fetch}={}){
  if(!txHash) return {verified:false,reason:"no tx_hash in API response"};
  const res=await fetchFn(rpc,{method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({jsonrpc:"2.0",id:1,method:"eth_getTransactionReceipt",params:[txHash]})});
  const j=await res.json();
  const receipt=j?.result;
  if(!receipt) return {verified:false,reason:"receipt not found (yet)"};
  return {verified:receipt.status==="0x1",block_number:parseInt(receipt.blockNumber,16),status:receipt.status};
}
