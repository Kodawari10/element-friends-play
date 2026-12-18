# Element Friends on Starknet ✦

An **optional** on-chain layer for Element Friends. The game itself stays 100% offline and wallet-free;
this contract lets players mint their discovered friends as **soulbound ERC-721 collectibles** on Starknet.

> Nothing has been deployed by the build. You deploy it yourself, with your own account, using the steps below.

## What the contract does (`src/lib.cairo`, contract `ElementFriends`)

| | |
|---|---|
| **Recipe registry** | The generated recipe table (`src/recipes.cairo`) is what a **new** deploy bakes in. `discover(element, a, b)` only mints if `a + b = element` is a real recipe **and** the caller already owns both `a` and `b`. Water, Fire, Earth and Air are free (`discover(id, 0, 0)`). |
| **Collectibles** | Each discovery is an ERC-721 token (OpenZeppelin Cairo 4.0.1, name `Element Friends`, symbol `EFRIEND`). Tokens are **soulbound**: transfers revert with `EF: soulbound, not transferable`. |
| **Batch minting** | `discover_batch(steps)` mints many discoveries in one transaction, in order, skipping ones you already own (safe to retry). The game uses this. |
| **Legendary badges** | Dragon, Unicorn, Phoenix, Happiness and Universe emit a `LegendaryBadge` event; `legendary_count` / `has_legendary_badge`. |
| **Events** | `Discovered { player, element, token_id, ingredient_a, ingredient_b }`, `LegendaryBadge`, `RecipesAdded`, plus the standard ERC-721 `Transfer`. |
| **Stats** | `discovered_count`, `discoveries_of`, `player_count`, `leaderboard(offset, limit)` (the game sorts the top 10). |
| **World firsts** | The first player to mint each non-base friend is stored forever: `first_discoverer(element)` (zero if nobody yet), `world_firsts_of(player)`, `world_found_count()`, plus a `WorldFirst { player, element, world_found, player_firsts }` event (the game reads it from the receipt). |
| **Growing the game** | Owner-only, append-only: `add_elements(new_count, legendary)` and `add_recipes(recipes, fingerprint)`. Existing recipes can never be changed, so nobody's collection breaks. |
| **Drift check** | `table_fingerprint()` returns a hash of the recipe table; the game compares it to its own (`js/chain-ids.js`) and shows a note if they differ. |

Element numbers are fixed in `element_ids.json` (append-only lockfile). **Never edit `recipes.cairo`, `element_ids.json`,
`../js/chain-ids.js` or `tests/playthrough.cairo` by hand**; run the generator:

```bash
node ../scripts/gen-recipes.js          # regenerate from ../js/data.js
node ../scripts/gen-recipes.js --check  # CI: fails if anything is stale
```

## Build and test (no network needed)

Tools: [Scarb](https://docs.swmansion.com/scarb/) **2.18.0** and [Starknet Foundry](https://foundry-rs.github.io/starknet-foundry/) **0.64.1**
(`curl -L https://raw.githubusercontent.com/software-mansion/starkup/main/starkup.sh | sh` installs both).

```bash
cd contracts
scarb build     # -> target/dev/element_friends_ElementFriends.contract_class.json
snforge test    # includes a full playthrough of every friend
```

Optional end-to-end test against a **local** devnet (deploys with `scripts/deploy.sh`, then plays in headless Chrome with a test wallet):

```bash
starknet-devnet --seed 42 --port 5050 &     # https://github.com/starknet-io/starknet-devnet (v0.10.1)
cd ../tests && npm install && npm run test:devnet
```

## Deploy to Sepolia testnet (you run this)

You need: Scarb 2.18, sncast 0.64.1, `node` and `jq`, and **a Sepolia account with some test STRK** (free, no real money).

1. **Create a deployer account** (stored in `~/.starknet_accounts/`; keep it private):
   ```bash
   sncast account create --network sepolia --name ef-deployer
   ```
   It prints the account address and an estimated deploy fee.
2. **Fund it with Sepolia STRK** from the faucet: <https://starknet-faucet.vercel.app/>. Paste the address from step 1.
3. **Deploy the account contract:**
   ```bash
   sncast account deploy --network sepolia --name ef-deployer
   ```
   *Alternative:* use your existing Ready (formerly Argent X) or Braavos **testnet** account instead of steps 1–3:
   `sncast account import --network sepolia --name ef-deployer --address 0xYOUR_ADDRESS --type ready --private-key-file ./key.txt`
   (use `--type braavos` for Braavos; export the private key from the wallet's settings. Only do this with a testnet account.)
4. **Declare and deploy Element Friends:**
   ```bash
   cd contracts
   ./scripts/deploy.sh --account ef-deployer
   # options: --owner 0x… (default: the deploying account), --base-uri "https://…/meta/" (token metadata),
   #          --url <your RPC>, --no-write-config, --yes
   ```
   The script checks the recipe table is up to date, builds, declares (it reuses the class if it's already declared),
   deploys with `constructor(owner, base_uri)`, checks `table_fingerprint` on-chain, and **writes the address into
   `../js/starknet-config.js`**.
5. **Publish the game** (any static host). Players on Sepolia can now press **Mint on Starknet**. Check the contract at
   `https://sepolia.voyager.online/contract/<address>`.

Rough cost: declaring the class and the constructor (which stores 154 recipes, about 95M L2 gas) are the expensive parts. On Sepolia
this is free test STRK. A player minting all 160 friends uses about 500M L2 gas, which the game splits into chunks of 30 per transaction
(`batchSize` in the config).

### Same thing by hand with sncast

```bash
scarb build
sncast --account ef-deployer declare --network sepolia --contract-name ElementFriends
#   -> class_hash 0x…
sncast --account ef-deployer deploy --network sepolia --class-hash 0xCLASS_HASH \
       --arguments '0xOWNER_ADDRESS, "https://example.com/element-friends/meta/"'
#   -> contract_address 0x…
sncast call --network sepolia --contract-address 0xCONTRACT --function table_fingerprint   # expect 0x68bee696
```

### Alternative: starkli

```bash
starkli declare target/dev/element_friends_ElementFriends.contract_class.json \
        --network sepolia --account ~/.starkli/account.json --keystore ~/.starkli/keystore.json
starkli deploy 0xCLASS_HASH 0xOWNER_ADDRESS bytearray:str:https://example.com/element-friends/meta/ \
        --network sepolia --account ~/.starkli/account.json --keystore ~/.starkli/keystore.json
```
(starkli is in maintenance mode and its newest release may lag behind the Sepolia RPC version; sncast is the tested route.)

## When the game gets new friends

1. Add elements and recipes to `js/data.js` as usual, then run `node scripts/gen-recipes.js`. New elements get the next numbers.
   Removing an element is refused, because it would break existing tokens.
2. Prefer **appending** on the contract players already use. A fresh deploy (`deploy.sh`) is a new address: soulbound tokens stay on the old one, and the game would have to point `contractAddress` at the new one. `add_elements` / `add_recipes` keep the same address and can never change an existing recipe.
   ```bash
   # new count, then the new legendary ids (Dream 214, Wish 215, Harmony 216)
   sncast --account ef-deployer invoke --network sepolia --contract-address 0xCONTRACT \
          --function add_elements --arguments '216_u16, array![214_u16, 215_u16, 216_u16].span()'
   # then add_recipes with only the new rows (result > 160 in src/recipes.cairo) and fingerprint 0x4ec42c83
   ```
   (The new fingerprint is printed by `gen-recipes.js` and stored in `js/chain-ids.js`.)

### Minting the 56 friends added on 2026-10-26

The game now has **216 friends / 230 recipes**, fingerprint **`0x4ec42c83`**. The contract **already live on Sepolia** (`0x018dddbcb447db0dc705e8587f425c64e5921c306f121fa47275cc486c5f6545`) still has the previous table: fingerprint **`0x7d680f26`**, friends **1–160**, 174 recipes. That table is baked in at deploy time. Regenerating `src/recipes.cairo` does **not** change it.

You do **not** need to redeploy for the original 160. Their ids and recipes are unchanged, and the game still mints them against that address. Friends **161–216** (including the new legendaries Dream 214, Wish 215 and Harmony 216) are not on the contract yet. The game shows **✦ Minting coming soon** for them and will not send a mint that the contract would reject.

To turn those buttons into real mints, **append** as the owner (same address, no redeploy):

1. `add_elements(216, [214, 215, 216])` so the new count and the three new legendaries are registered.
2. `add_recipes` with **only the new rows** (every `Recipe` in `src/recipes.cairo` whose `result` is greater than 160) and fingerprint `0x4ec42c83`.

Re-adding a recipe that is already stored is a no-op. Passing a different result for an old pair reverts, so the original 174 cannot be edited. After both calls, `table_fingerprint` is `0x4ec42c83` and `element_count` is 216. The game notices on the next sync and offers Mint on Starknet for the new friends too.

`src/recipes.cairo`, `element_ids.json`, `../js/chain-ids.js` and `tests/playthrough.cairo` are the **full** table, so `snforge test` and a brand-new deploy stay in step with the game. A brand-new deploy would mint all 216 immediately, but it would be a different contract from the one players already use. This batch was not deployed.

## Cartridge + StarkZap (player-facing wallet)

The game uses [StarkZap](https://docs.starknet.io/build/starkzap/overview) **only for Cartridge onboarding**. Ready and Braavos still use the lighter get-starknet-core path.

### What players approve (session policies)

When a player taps **Play with Cartridge**, StarkZap calls:

```ts
await sdk.onboard({
  strategy: OnboardStrategy.Cartridge,
  cartridge: {
    policies: [
      { target: CONTRACT_ADDRESS, method: "discover" },
      { target: CONTRACT_ADDRESS, method: "discover_batch" },
    ],
  },
  feeMode: { type: "paymaster" },  // "sponsored" is a deprecated alias
  deploy: "if_needed",
});
```

Policies are limited to the Element Friends mint entrypoints (configured in `js/starknet-config.js` → `cartridge.methods`). Matching calls can be sponsored by Cartridge’s session paymaster after the player approves once.

### Fee modes

| Mode | Meaning |
|------|---------|
| `{ type: "paymaster" }` | Preferred — Cartridge/AVNU covers gas for policy-matching calls |
| `"sponsored"` | Deprecated alias for the above (still accepted by StarkZap) |
| `"user_pays"` | Fallback if sponsorship / SNIP-9 isn’t available for that account |

The game tries paymaster first and falls back to `user_pays` automatically (same pattern as the Flappy Bird StarkZap example).

### What you must set up

1. **Deploy the contract** (steps above) and put the address in `js/starknet-config.js`.
2. **Cartridge** — no API key is required for the default Controller popup on Sepolia. For production mainnet sponsorship, create a Cartridge team / paymaster budget in the [Cartridge dashboard](https://cartridge.gg/) and optionally set a `cartridge.preset` that resolves policies for your chain.
3. **Optional AVNU paymaster** — if you want AVNU sponsorship for non-Cartridge wallets, set `cartridge.paymaster: { nodeUrl, headers }` (API key from the [AVNU portal](https://app.avnu.fi/)) on the StarkZap config. Extension wallets (Ready / Braavos) still pay their own fees unless you add a separate paymaster flow for them.
4. Rebuild the vendor bundle after dependency changes: `cd web3 && npm install && npm run build`.

HTTPS is required for Cartridge (passkeys / Controller popup), same as the Flappy Bird demo.
