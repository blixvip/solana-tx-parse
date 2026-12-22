#!/usr/bin/env node
// solana-tx-parse <signature...> [--json] [--rpc <url>]
import { parseTransaction, parseTransactions, formatSummary, PUBLIC_RPC } from "../src/index.js";

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const value = (name) => { const i = args.indexOf(name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const json = flag("--json"), logs = flag("--logs"), help = flag("-h") || flag("--help");
const rpcUrl = value("--rpc") || process.env.SOLANA_RPC_URL || PUBLIC_RPC;
const signatures = args;
if (help || signatures.length === 0) {
  console.log(`solana-tx-parse: a Solana transaction, in words

  solana-tx-parse <signature>          readable summary: fee, status, programs, balance changes, transfers, swaps
  solana-tx-parse <signature> --json   the full parsed result as JSON
  solana-tx-parse <signature> --logs   include the program logs (with --json)
  solana-tx-parse <sig1> <sig2> ...    several signatures, one at a time (500 ms apart); --json prints an array.
                                       A failing signature is reported and the others still run; exit code 1 if any failed.

  --rpc <url> or SOLANA_RPC_URL        your RPC (default: ${PUBLIC_RPC}, rate limited)

  Made by Blix, the Solana memecoin terminal: https://blixvip.com   Discord: https://discord.gg/grokbot`);
  process.exit(help ? 0 : 1);
}
if (signatures.length === 1) {
  try {
    const p = await parseTransaction(signatures[0], { rpcUrl, includeLogs: logs });
    console.log(json ? JSON.stringify(p, null, 2) : formatSummary(p));
  } catch (e) {
    console.error(`${e.name}: ${e.message}`);
    process.exit(1);
  }
} else {
  const results = await parseTransactions(signatures, { rpcUrl, includeLogs: logs, concurrency: 1, delayMs: 500 });
  if (json) {
    console.log(JSON.stringify(results.map((r) => (r.ok ? r.tx : { signature: r.signature, error: { name: r.error.name, message: r.error.message } })), null, 2));
  } else {
    const ok = results.filter((r) => r.ok);
    if (ok.length) console.log(ok.map((r) => formatSummary(r.tx)).join("\n\n"));
  }
  for (const r of results.filter((x) => !x.ok)) console.error(`${r.signature}: ${r.error.name}: ${r.error.message}`);
  if (results.some((r) => !r.ok)) process.exit(1);
}