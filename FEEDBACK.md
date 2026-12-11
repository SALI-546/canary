# Feedback on the CoinGecko API

From building Canary, which turns CoinGecko's on-chain data into a plain-English safety verdict for Solana's long tail. Figures were measured on 10 and 11 December 2026 on the Analyst plan.

## What made Canary possible

- **`/tokens/{address}/info` is the best endpoint we used.** Mint and freeze authority, holder distribution, developer holdings, trust score and launchpad status in one call. The whole verdict rests on it.
- **`new_pools` is fast.** The first page held pools 20 to 30 seconds old.
- **`megafilter` saved us a database.** Picking "pools between $1k and $10k, at least a day old, most traded first" is one request.
- **`tx_from_address` in the trades endpoint** gave us recent buyers, so we could simulate a real sale from a wallet that holds the token. We didn't expect to be able to do that.

## What we'd fix first

### 1. `is_honeypot` never answers on Solana

It was `"unknown"` for all 103 tokens we recorded, all 32 newborns and all 40 top gainers. It's the question users care about most. If detection doesn't cover Solana yet, the docs should say so. We got around it by asking Jupiter for a live sale price, and a "last known sale" signal from your own trade data would work for everyone.

### 2. Emptied pools top the gainers

Sorting `megafilter` by 24-hour change, with at least 100 trades, returned 40 tokens. 31 had less than $1,000 in their pool, one of them showing +178,000,000%. Filtering by reserve hides them, but the more useful product is a flag: `liquidity_removed: true`, or the pool's peak reserve next to its current one.

### 3. The first pools listed for USDC are fake

`/tokens/{USDC}/pools` starts with "MONERO / USDC" and "GRAM / USDC", the second claiming $9.9 billion in reserves. The inflated side is the unknown token, priced by its own pool. Counting only the verified side of a pair in `reserve_in_usd` would remove them.

### 4. Scam factories earn trust scores above 80

Of 156 busy tokens we checked on 11 December, 18 have thirty top wallets that hold the exact same amount. [One](https://www.geckoterminal.com/solana/tokens/pAQkvqWRPAiDc2ipJYpmHitKkYQTkUKFERas52kpump) scored 83 with 100 out of 100 for its pool, because it had $2.8 million in it and nobody owned much. Fifteen minutes after we measured it, the pool was emptied. Three more tokens of this family that we were watching were emptied within a day.

Your holder data already catches it: when `21_40` is exactly twice `11_20`, all thirty wallets hold the same. We now use that check, and it would fit well inside `gt_score`.

### 5. Holder data is missing where it matters most

`holders.distribution_percentage` was empty for 31 of 32 newborns and 37 of 40 top gainers. In our 103 recorded tokens it was empty for 18 and above 100% for 4. A `null` with a reason ("not indexed yet", "too few holders") would let apps say something true.

### 6. A token's total and its own pool disagree

We compared `total_reserve_in_usd` from `/tokens/multi` with `reserve_in_usd` of the same token's top pool, for 173 tokens on 11 December. For 53 of them the pool claimed more than three times the token's total. For 18 the total was 0 while the pool reported tens of thousands of dollars and thousands of trades that day. One pool claimed $2.6 billion against a token total of $17.

Prices can disagree too. For one token the pool's `base_token_price_usd` was $0.00022 while `/tokens/{address}` said $1.23.

The token total often looks like the honest figure, but we couldn't tell when to believe it, so Canary only uses it for tokens you both list and verify. Documenting how each figure is computed would let apps pick the right one.

## Smaller things

- **Types differ within one response.** `top_10` is a string (`"31.3592"`) and `developer_holding_percentage` is a number (`0.0`).
- **`pool_created_at` is the only age.** It dates the pool, so a two-year-old token with a new pool looks newborn. A token-level date would fix it.
- **Quote tokens look inverted.** When a token is the quote side, its price changes are the other token's. A `token=` option on the pools endpoint, like the one for OHLCV, would prevent a common mistake.
- **Some names arrive HTML-encoded**, with `&amp;` inside.
- **Occasional 408s** on on-chain endpoints. One retry always worked for us.
