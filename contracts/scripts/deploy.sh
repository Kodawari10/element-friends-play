#!/usr/bin/env bash
# Element Friends: declare + deploy the ElementFriends contract with Starknet Foundry (sncast).
# Nothing is sent anywhere until YOU run this script with your own sncast account.
#
#   ./scripts/deploy.sh --account ef-deployer                  # Sepolia (default)
#   ./scripts/deploy.sh --network devnet --account devnet0 --accounts-file /tmp/devnet-accounts.json --yes
#
# Options
#   --account NAME         sncast account name (see: sncast account list)          [required]
#   --network NAME         sepolia | devnet | mainnet                               [sepolia]
#   --url URL              custom RPC url instead of the public --network provider
#   --accounts-file PATH   sncast accounts file                                     [sncast default]
#   --owner 0x..           contract owner (can call add_elements / add_recipes)     [the deploying account]
#   --base-uri STR         ERC-721 base URI for token metadata                      [""]
#   --no-write-config      don't write the address into ../js/starknet-config.js
#   --yes                  don't ask for confirmation
set -euo pipefail
cd "$(dirname "$0")/.."
NETWORK=sepolia; ACCOUNT=""; URL=""; ACCOUNTS_FILE=""; OWNER=""; BASE_URI=""; WRITE=1; YES=0
while [ $# -gt 0 ]; do
  case "$1" in
    --account) ACCOUNT="$2"; shift 2;;
    --network) NETWORK="$2"; shift 2;;
    --url) URL="$2"; shift 2;;
    --accounts-file) ACCOUNTS_FILE="$2"; shift 2;;
    --owner) OWNER="$2"; shift 2;;
    --base-uri) BASE_URI="$2"; shift 2;;
    --no-write-config) WRITE=0; shift;;
    --yes|-y) YES=1; shift;;
    -h|--help) sed -n 2,18p "$0"; exit 0;;
    *) echo "Unknown option $1" >&2; exit 2;;
  esac
done
[ -n "$ACCOUNT" ] || { echo "Missing --account (create one with: sncast account create --network sepolia --name ef-deployer)" >&2; exit 2; }
for t in scarb sncast node jq; do command -v $t >/dev/null || { echo "Missing tool: $t" >&2; exit 2; }; done
if [ "$NETWORK" = mainnet ] && [ $YES = 0 ]; then echo "⚠ mainnet costs real STRK." >&2; fi

ACC=(--account "$ACCOUNT"); [ -n "$ACCOUNTS_FILE" ] && ACC+=(--accounts-file "$ACCOUNTS_FILE")
NET=(--network "$NETWORK"); [ -n "$URL" ] && NET=(--url "$URL")

echo "• Checking the recipe table is in sync with js/data.js"
node ../scripts/gen-recipes.js --check
FP=$(jq -r .fingerprint <(node -e 'global.window={};require("../js/chain-ids.js");console.log(JSON.stringify(window.EF_CHAIN_IDS))'))

if [ -z "$OWNER" ]; then
  OWNER=$(sncast "${ACC[@]}" --json account list 2>/dev/null | jq -r --arg n "$ACCOUNT" '..|objects|select(has($n))|.[$n].address' | head -1 || true)
  [ -n "$OWNER" ] && [ "$OWNER" != null ] || { echo "Could not read the address of account '$ACCOUNT'; pass --owner 0x..." >&2; exit 2; }
fi
echo "• Network:  ${URL:-$NETWORK}"
echo "• Account:  $ACCOUNT"
echo "• Owner:    $OWNER"
echo "• Base URI: \"$BASE_URI\""
echo "• Table:    fingerprint $FP"
if [ $YES = 0 ]; then read -r -p "Declare and deploy now? This sends transactions paid by '$ACCOUNT'. [y/N] " a; [ "$a" = y ] || [ "$a" = Y ] || { echo "Cancelled."; exit 1; }; fi

echo "• Building"
scarb build >/dev/null

echo "• Declaring ElementFriends"
set +e
DECL=$(sncast "${ACC[@]}" --json --wait declare --contract-name ElementFriends "${NET[@]}" 2>&1)
set -e
CLASS_HASH=$(printf '%s\n' "$DECL" | jq -rs 'map(objects|.class_hash // empty)|first // empty' 2>/dev/null || true)
if [ -z "$CLASS_HASH" ]; then
  if printf '%s' "$DECL" | grep -qi "already declared"; then
    CLASS_HASH=$(sncast --json utils class-hash --contract-name ElementFriends | jq -rs 'map(objects|.class_hash // empty)|first')
    echo "  already declared"
  else echo "$DECL" >&2; echo "Declare failed." >&2; exit 1; fi
fi
echo "  class hash: $CLASS_HASH"

echo "• Deploying"
DEP=$(sncast "${ACC[@]}" --json --wait deploy --class-hash "$CLASS_HASH" --arguments "$OWNER, \"$BASE_URI\"" "${NET[@]}")
ADDR=$(printf '%s\n' "$DEP" | jq -rs 'map(objects|.contract_address // empty)|first')
TX=$(printf '%s\n' "$DEP" | jq -rs 'map(objects|.transaction_hash // empty)|first')
[ -n "$ADDR" ] && [ "$ADDR" != null ] || { echo "$DEP" >&2; echo "Deploy failed." >&2; exit 1; }
echo "  contract: $ADDR"
echo "  tx:       $TX"

echo "• Verifying on-chain table"
sleep 2
CFP=$(sncast --json call --contract-address "$ADDR" --function table_fingerprint "${NET[@]}" | jq -rs 'map(objects|.response // empty)|first' | tr -d '[] ' | sed 's/_[a-z0-9]*$//')
CNT=$(sncast --json call --contract-address "$ADDR" --function element_count "${NET[@]}" | jq -rs 'map(objects|.response // empty)|first' | tr -d '[] ' | sed 's/_[a-z0-9]*$//')
echo "  table_fingerprint = $CFP, element_count = $CNT"
[ "$((CFP))" = "$((FP))" ] || { echo "Fingerprint mismatch (expected $FP)!" >&2; exit 1; }

if [ $WRITE = 1 ]; then
  CFG=../js/starknet-config.js
  node -e '
    const fs=require("fs"),[f,addr,net]=process.argv.slice(1);let s=fs.readFileSync(f,"utf8");
    s=s.replace(/contractAddress:\s*["\x27][^"\x27]*["\x27]/, "contractAddress: \x27"+addr+"\x27");
    fs.writeFileSync(f,s);' "$CFG" "$ADDR" "$NETWORK"
  echo "• Wrote contractAddress into js/starknet-config.js"
  [ "$NETWORK" = sepolia ] || echo "  (note: config network/rpcUrl still point to Sepolia; edit them for $NETWORK)"
fi
echo "✦ Done! Element Friends lives at $ADDR"
