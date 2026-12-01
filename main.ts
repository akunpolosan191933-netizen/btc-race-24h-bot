import { runBars, type BarsState } from './vendor/makefun-bars.ts';

let ema8: number = 0;
let ema21: number = 0;
let prevEma8: number = 0;
let prevEma21: number = 0;
let countCloses: number = 0;
let sum8: number = 0;
let sum21: number = 0;

let avgGain: number = 0;
let avgLoss: number = 0;
let rsiCount: number = 0;
let prevCloseForRsi: number = 0;

const closes20: number[] = [];
let cooldown: number = 0;

runBars({
  onBatch(state: BarsState, batch: any) {
    const bar = state.latest.get('CBBTC');
    if (!bar) {
      return [];
    }
    const close = Number(bar.c);

    countCloses++;
    if (countCloses <= 8) {
      sum8 += close;
      if (countCloses === 8) {
        ema8 = sum8 / 8;
      }
    } else {
      prevEma8 = ema8;
      ema8 = prevEma8 + (close - prevEma8) * (2 / (8 + 1));
    }

    if (countCloses <= 21) {
      sum21 += close;
      if (countCloses === 21) {
        ema21 = sum21 / 21;
      }
    } else {
      prevEma21 = ema21;
      ema21 = prevEma21 + (close - prevEma21) * (2 / (21 + 1));
    }
    if (countCloses <= 8) {
      prevEma8 = ema8;
    }
    if (countCloses <= 21) {
      prevEma21 = ema21;
    }

    if (rsiCount === 0) {
      prevCloseForRsi = close;
      rsiCount = 1;
    } else {
      const diff = close - prevCloseForRsi;
      prevCloseForRsi = close;
      const gain = diff > 0 ? diff : 0;
      const loss = diff < 0 ? -diff : 0;

      if (rsiCount <= 14) {
        avgGain += gain;
        avgLoss += loss;
        if (rsiCount === 14) {
          avgGain /= 14;
          avgLoss /= 14;
        }
        rsiCount++;
      } else {
        avgGain = (avgGain * 13 + gain) / 14;
        avgLoss = (avgLoss * 13 + loss) / 14;
      }
    }

    let rsi = 50;
    if (rsiCount > 14 && avgLoss > 0) {
      const rs = avgGain / avgLoss;
      rsi = 100 - (100 / (1 + rs));
    } else if (rsiCount > 14 && avgLoss === 0) {
      rsi = 100;
    }

    closes20.push(close);
    if (closes20.length > 20) {
      closes20.shift();
    }

    let bbLower = close;
    let bbUpper = close;
    if (closes20.length === 20) {
      let sum = 0;
      for (let i = 0; i < 20; i++) {
        sum += closes20[i];
      }
      const bbMean = sum / 20;
      let varianceSum = 0;
      for (let i = 0; i < 20; i++) {
        const d = closes20[i] - bbMean;
        varianceSum += d * d;
      }
      const stdDev = Math.sqrt(varianceSum / 20);
      bbLower = bbMean - 2.5 * stdDev;
      bbUpper = bbMean + 2.5 * stdDev;
    }

    if (cooldown > 0) {
      cooldown--;
    }

    if (state.warmingUp) {
      return [];
    }

    const pos = state.positions.get('CBBTC');

    if (pos && pos.qty > 0n) {
      const costPrice = Number(pos.cost) * 1e7 / Number(pos.qty);
      const pnlPct = (close - costPrice) / costPrice;
      const emaCrossedBelow = prevEma8 >= prevEma21 && ema8 < ema21;

      const shouldSell =
        rsi > 65 ||
        close > bbUpper ||
        emaCrossedBelow ||
        pnlPct >= 0.01 ||
        pnlPct <= -0.01;

      if (shouldSell) {
        cooldown = 60;
        return [
          {
            side: 'sell',
            symbol: 'CBBTC',
            qty: pos.qty,
            max_slippage_bps: 100
          }
        ];
      }
    }

    if (!pos || pos.qty === 0n) {
      if (cooldown === 0 && countCloses >= 21 && rsiCount > 14 && closes20.length === 20) {
        const notFallingKnife = ema8 >= ema21 * (1 - 0.0015);
        const oversold = rsi < 10;
        const belowLower = close < bbLower;

        if (oversold && belowLower && notFallingKnife) {
          let cashToSpend = state.cash;
          const minBuyUnits = 1000000n;
          if (cashToSpend >= minBuyUnits) {
            let targetQuote = cashToSpend;
            try {
              let impact = state.impactBps('CBBTC', targetQuote);
              while (impact !== null && impact > 10n && targetQuote > minBuyUnits) {
                targetQuote = (targetQuote * 9n) / 10n;
                impact = state.impactBps('CBBTC', targetQuote);
              }
            } catch (e) {
              // fallback
            }

            if (targetQuote >= minBuyUnits) {
              return [
                {
                  side: 'buy',
                  symbol: 'CBBTC',
                  notional_quote_units: targetQuote,
                  max_slippage_bps: 100
                }
              ];
            }
          }
        }
      }
    }

    return [];
  }
});
