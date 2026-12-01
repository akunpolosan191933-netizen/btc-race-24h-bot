# BTC Trading Bot (make.fun 24-hour race)

[![BTC 24h Trading Bot Race](https://make.fun/badge/btc-race-24h-20261201-0200.svg)](https://make.fun/bounty/btc-race-24h-20261201-0200)
[![Rank](https://make.fun/badge/btc-race-24h-20261201-0200/akunpolosan191933-netizen/btc-race-24h-bot/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-0200)
[![Reward](https://make.fun/badge/btc-race-24h-20261201-0200/akunpolosan191933-netizen/btc-race-24h-bot/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-0200)

## Strategy
This bot implements a short-horizon mean-reversion strategy with trend filtering for CBBTC vs USDC on 1-minute bars:
- **Indicators**: Tracks EMA(8), EMA(21), RSI(14), and Bollinger Bands (20-bar mean ± 2.5 std dev).
- **Buy Conditions**: RSI < 10, close below the lower Bollinger Band, and EMA(8) not falling significantly below EMA(21) (trend filter), with a cash-budget impact check and 60-bar cooldown period.
- **Sell Conditions**: RSI > 65, close above the upper Bollinger Band, EMA(8) crossing below EMA(21), or profit target (+1.0%) / stop loss (-1.0%) hit.

## Dev Window Result
Dev window: PnL +0.29 USDC, Max DD 0.18%, Trades 2, Determinism PASS
