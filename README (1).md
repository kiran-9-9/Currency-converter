# Currency Converter

A simple, responsive currency converter using vanilla JavaScript, fetching real-time exchange rates from `exchangerate.host`.

## Features
- Select From/To currencies (with country flags)
- Swap currencies
- Validate amount and show conversion with latest rate
- Clean responsive UI

## Getting Started
1. Open `cc.html` in a modern browser.
2. Enter an amount, choose currencies, and click "Get exchange rate".
3. Use the swap button to flip currencies.

No build tools or server needed.

## Files
- `cc.html` – markup and script/style links
- `cc.css` – styles
- `cc.js` – logic to fetch and display rates

## Notes
- Rates are fetched from `https://api.exchangerate.host/convert` (no API key required).
- Flags served by `https://flagsapi.com/` based on currency-to-country mapping.
- Extend `SUPPORTED_CURRENCIES` in `cc.js` to add more currencies.

## License
MIT
