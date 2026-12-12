# Canary

**Your token says $1,000. What would you really get?**

Canary checks any Solana token and answers in one plain sentence, with a bird. A singing bird means the checks found nothing alarming. A shivering bird means it's risky. A bird hanging upside down means don't touch.

**[Open Canary](https://askcanary.vercel.app)** · **[Watch the demo](https://www.youtube.com/watch?v=dS8v2Bh453g)** · no account, no wallet, nothing to install

![Canary's home page: a token listed at $1,000 that really sells for 8 cents](docs/home.png)

Built from scratch in December 2026 for the CoinGecko API × Superteam Solana hackathon, Consumer Apps track.

## The problem

A token's price is only its last trade. Selling takes real money from a shared pot called a pool. When that pot is empty, the price stays on screen, the chart can even keep climbing, and nobody can pay you.

This is normal on the long tail. When we looked on 10 December 2026, 31 of the 40 biggest Solana gainers had less than $1,000 in their pool.

Price sites show the price. Canary tries to sell.

## What you can do with it

| | |
|---|---|
| **Check a token** | One sentence and one color, then the reasons: who can create more, who can lock yours, whether its owners look real, how much money is in the pool. |
| **Sell test** | Type an amount and see the cash you'd get right now. "Prove it on Solana" runs that sale through Solana itself, in simulation. |
| **Spot copies** | Search "USDC" and find the one original among ten look-alikes that claim to hold billions. |
| **Check a wallet** | What a wallet's 20 most valuable tokens would really sell for, next to what the prices claim. |
| **Explore** | New tokens minutes after birth, trending, top gainers and most traded, each one already checked. |
| **Track record** | Our verdicts, recorded on Solana before anyone knew how they'd turn out, misses included. |

| A token whose developer emptied the pool | Ten fake USDCs and the real one |
|---|---|
| ![A red verdict](docs/token.png) | ![The original USDC above its copies](docs/copies.png) |

## Run it yourself

You need Node 22 or newer and a CoinGecko API key on the Analyst plan.

```bash
git clone https://github.com/SALI-546/canary.git
cd canary
npm install
cp .env.example .env      # then paste your key after COINGECKO_API_KEY=
npm run dev               # open http://localhost:3000
```

Two more settings in `.env` are optional. `SOLANA_RPC_URL` takes a free Helius address and makes "Prove it on Solana" steadier. Leave `JUPITER_API_KEY` empty.

```bash
npm test                  # the verdict rules
npm run lint
```

## How the CoinGecko API is used

CoinGecko is the product's eyes. Every verdict is built from its data, and nothing is shown for a token CoinGecko doesn't know.

| Endpoint | What Canary does with it |
|---|---|
| `/onchain/networks/solana/new_pools` | New tokens, sampled at about 1, 4 and 9 minutes old |
| `/onchain/networks/solana/trending_pools` | Trending |
| `/onchain/pools/megafilter` (Analyst) | Top gainers and most traded. It also picks the tokens in our track record, by pool size and age |
| `/onchain/networks/solana/tokens/{address}/info` | **The verdict**: mint and freeze authority, holder distribution, fake crowds, developer holdings, honeypot flag, trust score, launchpad status |
| `/onchain/networks/solana/tokens/{address}` and `/tokens/multi` | Price, supply and pool size for one token or a whole wallet |
| `/onchain/networks/solana/tokens/{address}/pools` | The token's main pool |
| `/onchain/networks/solana/pools/{pool}/ohlcv` | Charts |
| `/onchain/networks/solana/pools/{pool}/trades` | Latest trades, and recent buyers to simulate a sale from |
| `/onchain/search/pools`, `/search`, `/coins/{id}` | Search. The last two tell the original from its copies |
| `/simple/price` | The SOL price |

The key stays on the server. Browsers only talk to Canary's own routes. Those cache every answer and cap what one visitor, and one server instance, can spend. All of it is in [lib/coingecko.ts](lib/coingecko.ts) and [lib/api.ts](lib/api.ts).

## How Solana is used

- **Real sales, simulated.** "Prove it on Solana" finds a wallet that holds the token, builds the actual Jupiter sale from it, and runs it with `simulateTransaction` against the live chain. Canary shows the USDC that arrived and the block. The transaction has no signature, so it can never be sent. See [lib/prove.ts](lib/prove.ts).
- **Wallets.** Balances come from `getTokenAccountsByOwner`, for both token programs. Connecting uses the Wallet Standard, reads the public address and stops there. No code in this repository asks a visitor for a signature.
- **A record nobody can edit.** Every batch of verdicts is hashed and the hash is written in a Solana memo. If we changed a verdict afterwards, the hashes would no longer match.

Check the first batch yourself:

```bash
shasum -a 256 public/ledger/2026-12-10T1841.json
```

Compare it with the memo in [this transaction](https://solscan.io/tx/5aNqpyWy3MNuMkgh9CjJYi7xaYpo3ZzE4YMqUogaLjt47sD7VzQabxftmbbRGnkXXKhhq6rMBxHDgsKz6jE2eAHp).

## How the verdict works

One serious problem is enough for a red bird, and so are two medium ones. A missing value is never treated as good news. The full rules are in [lib/verdict.ts](lib/verdict.ts).

Official tokens, the ones CoinGecko both lists and has verified, get two allowances. Issuer controls alone don't count against them, because USDC or a tokenized stock keeps them by design. And they aren't judged on one quiet pool: Canary counts the money across all their pools.

| Bird | When |
|---|---|
| 🔴 Hanging | Known honeypot · under $1,000 in the pool · developer holds half or more · top 10 wallets hold over 90% · 30 top wallets hold the exact same amount · $100 sells for under $50, or nobody will buy it · down 80% or more · the team can create more and the pool is nearly empty |
| 🟢 Singing | Nobody can create more or lock yours · at least $25,000 in the pool · trading for over a day · top 10 wallets under 45% · developer under 10% · a live sale that pays at least $80 for $100 · verified by CoinGecko with a trust score of 40 or more, or listed there with 60 or more |
| 🟡 Shivering | Everything in between, and anything too new to know |

A list would need one live quote per row, so lists run the sell test only on tokens about to be called green. A token's own page always runs it, which is why a shivering bird in a list can hang upside down on its page.

The rules are versioned, now at version 5, and every recorded batch says which version judged it.

## Does it work?

On 10 December 2026 we asked what $100 of 127 tokens would really sell for and compared that with verdicts made from CoinGecko data alone, using the first version of our rules. Five had to be left out.

| Bird | Tokens | Paid $90 or more | $50 to $90 | Under $50 | No buyer |
|---|---|---|---|---|---|
| 🟢 | 11 | 11 | 0 | 0 | 0 |
| 🟡 | 64 | 52 | 4 | 0 | 8 |
| 🔴 | 47 | 18 | 4 | 14 | 11 |

- Every token that paid less than half its price was already red.
- 18 red tokens still sold fine that day. Canary would rather warn you too often.
- 8 yellow tokens had no buyer at all. Most new tokens can't be judged yet, which is why they aren't green.
- In 71 of 73 simulated sales, the cash that arrived was within 1% of the quote.

### The birds that fooled us

Three of those 11 singing birds were worth almost nothing by the next morning, although they had passed every check: nobody could create more, the pool held up to $2 million, ownership was spread out, and the one we could still read had a trust score of 83.

They came from a family of tokens whose top wallets hold the exact same amount, which is what one person with thousands of wallets looks like. CoinGecko's holder data gives it away: when wallets 21 to 40 hold exactly twice as much as wallets 11 to 20, all thirty hold the same.

![A token with $2.8 million in its pool and a red verdict, because its owners look fake](docs/fake-crowd.png)

That picture is from 05:44 UTC on 11 December. The token still had $2.8 million in its pool, and the new rule had turned it red fifteen minutes earlier. At 05:45 the pool was emptied: the price went from $1.91 to $0.0005 in five minutes.

Canary now checks for that. On 11 December we took 156 busy tokens. Our old rules called 25 of them clean, and 14 of those had a fake crowd ([data](public/proof-fake-crowds.json)). All 14 are red now, and only tokens CoinGecko has verified or lists can be green.

One run proves little, so Canary keeps recording new batches on Solana and checking them 1, 6 and 24 hours later. Results, misses included, are on the [track record](https://askcanary.vercel.app/proof) page.

## Limits

- A quote can change in seconds, and no check catches every trap. A singing bird isn't advice to buy.
- Sale quotes come from Jupiter. When one looks bad, Canary checks it against a sale ten times bigger, because its router sometimes picks a terrible path for a small amount. A token traded somewhere Jupiter doesn't look shows "no buyer".
- The request limits are held in memory, per server instance. They stop one visitor or one burst from draining the API quota, not a coordinated attack. A public launch would need a shared counter.
- The live site runs on the Analyst plan CoinGecko granted for the hackathon, through 31 December 2026. After that it needs a paid key.
- A wallet check prices the first 300 tokens it finds, tests the 20 most valuable, and leaves out SOL itself.

## Code

Next.js 16, React 19 and TypeScript, with plain CSS and no database. `app/` holds the pages and API routes, `components/` the interface, `lib/` the verdict and data, `scripts/` the experiments and the on-chain recorder, `data/` the raw results.

Our notes on the API are in [FEEDBACK.md](FEEDBACK.md).

Data by [CoinGecko API](https://www.coingecko.com/en/api). Quotes by [Jupiter](https://jup.ag). Icons by [Phosphor](https://phosphoricons.com). Font: [Figtree](https://fonts.google.com/specimen/Figtree), SIL Open Font License.

[MIT licence](LICENSE)
