# lcai-receipts

Proof-of-inference receipts for Lightchain models. Sends a prompt to a live
Lightchain model through the OpenAI-compatible Developer API, captures the
job ID and transaction hash, verifies the transaction on-chain, and exports
a receipt as JSON + Markdown — ready to paste into a README, demo, or
program submission instead of a screenshot.

## Features

- Any Lightchain model (`gemma4:e2b`, `llama3-8b`, `qwen3-coder-next`,
  `glm-4.7-flash`, and more)
- Streaming mode (`--stream`): tokens print live; the `lightchain` object
  (job_id, tx_hash, worker) is read from the last SSE chunk
- Reads `job_id`, `session_id`, `tx_hash`, `worker` from the top-level
  `lightchain` response object, falling back to the `x-lightchain` header
- On-chain verification via `eth_getTransactionReceipt` on Lightchain
  mainnet (chain 9200)
- Zero dependencies, Node.js 18+

## Install

```bash
git clone https://github.com/picazo-star/lcai-receipts && cd lcai-receipts
cp .env.example .env   # put your own key in LIGHTCHAIN_API_KEY, never commit it
```

## Use

```bash
export LIGHTCHAIN_API_KEY=your_key_here

# Basic receipt (default model gemma4:e2b)
node cli.mjs "Why does verifiable AI matter?"

# Pick a model and output name
node cli.mjs --model llama3-8b --out my-receipt "In one sentence, why does verifiable AI inference matter?"

# Streaming: tokens print as they arrive, receipt still verified
node cli.mjs --stream --model glm-4.7-flash "Name three benefits of on-chain AI"
```

Output: `<name>.json` (schema `lcai-receipt/v1`, including a `verification`
object with block number) and `<name>.md`, plus the receipt printed to stdout
ending with `verified: true/false`.

Default API base is mainnet (`https://chat-api.mainnet.lightchain.ai`); set
`LIGHTCHAIN_API_BASE=https://chat-api.testnet.lightchain.ai` for testnet keys.

## Examples (real, verified on mainnet 2026-12-17)

- `examples/live-receipt.md` — gemma4:e2b, job 210974
- `examples/llama3-8b-receipt.md` — llama3-8b, job 210985
- `examples/qwen3-coder-next-receipt.md` — qwen3-coder-next, job 210989
- `examples/glm-4.7-flash-stream-receipt.md` — glm-4.7-flash, streaming, job 210993

Each example has a matching `.json` with the full receipt and verification.

## How verification works

Per the Lightchain docs ("Verifying an Answer"), every inference returns a
`lightchain` object — in the response body, the `x-lightchain` header, or
the last chunk when streaming — containing `job_id`, `session_id`, `tx_hash`
and `worker`. lcai-receipts captures all three sources, then checks the
transaction receipt on `https://rpc.mainnet.lightchain.ai` and reports
`verified: true` only when the on-chain status is success.

## Test

```bash
npm test   # mocked API/RPC/SSE responses, no key needed
```

## Status

Built for the Build with Lightchain program (Chain track). MIT license.
