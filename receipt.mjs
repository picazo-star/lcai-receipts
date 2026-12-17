export function buildReceipt({model,prompt,response,now=new Date()}){
  const choice=response?.choices?.[0];
  return {
    schema:"lcai-receipt/v1",
    created_at:now.toISOString(),
    network:{name:"Lightchain AI Testnet",chain_id:8200,explorer:"https://testnet.lightscan.app"},
    model:model||response?.model||null,
    prompt,
    answer:choice?.message?.content??null,
    job_id:response?.job_id??response?.jobId??response?.id??null,
    session_id:response?.session_id??response?.sessionId??null,
    tx_hash:response?.tx_hash??response?.txHash??response?.transaction_hash??null,
    worker:response?.worker??null,
    usage:response?.usage??null,
  };
}
export function receiptToMarkdown(r){
  const tx=r.tx_hash?`[${r.tx_hash}](${r.network.explorer}/tx/${r.tx_hash})`:"(not returned by API)";
  return `# Lightchain proof-of-inference receipt\n\n- **Model:** ${r.model}\n- **Job ID:** ${r.job_id}\n- **Session ID:** ${r.session_id}\n- **Transaction:** ${tx}\n- **Chain:** ${r.network.name} (${r.network.chain_id})\n- **Created:** ${r.created_at}\n\n## Prompt\n\n${r.prompt}\n\n## Answer\n\n${r.answer}\n`;
}
export async function verifyTx(txHash,{rpc="https://rpc.testnet.lightchain.ai",fetchFn=fetch}={}){
  if(!txHash) return {verified:false,reason:"no tx_hash in API response"};
  const res=await fetchFn(rpc,{method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({jsonrpc:"2.0",id:1,method:"eth_getTransactionReceipt",params:[txHash]})});
  const j=await res.json();
  const receipt=j?.result;
  if(!receipt) return {verified:false,reason:"receipt not found (yet)"};
  return {verified:receipt.status==="0x1",block_number:parseInt(receipt.blockNumber,16),status:receipt.status};
}
