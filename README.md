# Agent Cost Calculator

A tiny, dependency-free calculator for agent token costs, built with Factory Droid.
All styles and application code live in `index.html`. No build step, packages,
network requests, or live pricing feeds.

## Open

Double-click `index.html`, or open it with your browser's **File → Open** menu.
Enter token counts and USD prices per million tokens. The breakdown updates live.
The starting prices are examples, not current prices for any specific model.

## Math

Cached tokens are a subset of total input tokens, not an additional count:

- Uncached input: `(inputTokens - cachedTokens) / 1,000,000 × inputPrice`
- Output: `outputTokens / 1,000,000 × outputPrice`
- Cache: `cachedTokens / 1,000,000 × cachePrice`
- Total: sum of all three costs.

Counts must be non-negative safe integers; prices must be finite and non-negative.
Cached tokens cannot exceed input tokens. Invalid entries clear the estimate.
Costs use JavaScript floating-point arithmetic and display up to eight decimal
places in USD. This is an estimate, not a billing ledger.

## Test

With Node.js 18 or later, run `node --test test.mjs`.
The tests execute the actual math function embedded in `index.html`.
