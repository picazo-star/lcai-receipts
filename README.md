# lcai-receipts

Proof-of-inference receipts for Lightchain models. Sends a prompt to a live
Lightchain model through the OpenAI-compatible Developer API, captures the
job ID and transaction hash, verifies the transaction on-chain, and exports
a receipt as JSON + Markdown — ready to paste into a README, demo, or
program submission instead of a screenshot.

## Install

Requires Node.js 18+. No dependencies.

```bash
git clone <repo-url> && cd lcai-receipts
cp .env.example .env   # put your own key in LIGHTCHAIN_API_KEY, never commit it
```

## Use

```bash
LIGHTCHAIN_API_KEY=... node cli.mjs "Explain on-chain inference in one sentence" --model gemma4:e2b --out receipt
```

Models seen live on testnet: `gemma4:e2b`, `llama3-8b`.
Output: `receipt.json` (schema `lcai-receipt/v1`) and `receipt.md`, plus an
on-chain verification result from `eth_getTransactionReceipt`.

See `examples/sample-receipt.md` for the shape of a real receipt.

## Test

```bash
npm test   # mocked API/RPC responses, no key needed
```

## Status

Built for the Build with Lightchain program (Chain track). MIT license.
