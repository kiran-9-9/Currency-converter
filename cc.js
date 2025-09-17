'use strict';

const amountInput = document.getElementById('amount-input');
const form = document.getElementById('converter-form');
const fromSelect = document.getElementById('from-select');
const toSelect = document.getElementById('to-select');
const resultEl = document.getElementById('result');
const swapBtn = document.getElementById('swap-btn');
const fromFlag = document.getElementById('from-flag');
const toFlag = document.getElementById('to-flag');

// Minimal currency list for demo; can be extended easily
const SUPPORTED_CURRENCIES = ['USD', 'INR', 'EUR', 'AUD', 'GBP', 'JPY', 'CAD', 'CNY'];

// Mapping currency -> ISO 3166-1 alpha-2 country for flagsapi.com
const CURRENCY_TO_COUNTRY = {
    USD: 'US',
    INR: 'IN',
    EUR: 'EU',
    AUD: 'AU',
    GBP: 'GB',
    JPY: 'JP',
    CAD: 'CA',
    CNY: 'CN',
};

function populateSelectOptions(select) {
    const current = select.value || null;
    select.innerHTML = '';
    SUPPORTED_CURRENCIES.forEach(code => {
        const opt = document.createElement('option');
        opt.value = code;
        opt.textContent = code;
        select.appendChild(opt);
    });
    if (current && SUPPORTED_CURRENCIES.includes(current)) {
        select.value = current;
    }
}

function updateFlag(imgEl, currencyCode){
    const country = CURRENCY_TO_COUNTRY[currencyCode] || 'US';
    imgEl.src = `https://flagsapi.com/${country}/flat/64.png`;
    imgEl.alt = `${currencyCode} flag`;
}

function setLoading(isLoading){
    if(isLoading){
        resultEl.textContent = 'Fetching latest rate…';
    }
}

function isOnline(){
    return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
}

function timeout(ms){
    return new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));
}

async function fetchJson(url, options = {}, ms = 8000){
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), ms);
    try{
        const res = await fetch(url, { ...options, signal: controller.signal });
        if(!res.ok){
            throw new Error(`HTTP ${res.status}`);
        }
        return await res.json();
    } finally {
        clearTimeout(id);
    }
}

// Providers (no key required): try in order until one works
async function providerExchangerateHost(from, to){
    const data = await fetchJson(`https://api.exchangerate.host/convert?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&amount=1`);
    if(typeof data.result === 'number'){ return data.result; }
    throw new Error('exchangerate.host bad result');
}

async function providerFrankfurter(from, to){
    // https://www.frankfurter.app/docs/
    // For same-currency, api returns 1. We still guard earlier.
    const data = await fetchJson(`https://api.frankfurter.app/latest?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
    if(data && data.rates && typeof data.rates[to] === 'number'){
        return data.rates[to];
    }
    throw new Error('frankfurter bad result');
}

async function providerERAPI(from, to){
    // https://www.exchangerate-api.com/docs/free (open.er-api.com)
    const data = await fetchJson(`https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`);
    if(data && data.result === 'success' && data.rates && typeof data.rates[to] === 'number'){
        return data.rates[to];
    }
    if(data && data.rates && typeof data.rates[to] === 'number'){
        return data.rates[to];
    }
    throw new Error('er-api bad result');
}

const PROVIDERS = [providerExchangerateHost, providerFrankfurter, providerERAPI];

async function fetchRate(from, to){
    if(from === to){
        return 1;
    }
    let lastError = null;
    for(const p of PROVIDERS){
        try{
            return await Promise.race([p(from, to), timeout(8000)]);
        }catch(err){
            lastError = err;
            // try next provider
        }
    }
    throw lastError || new Error('All providers failed');
}

async function convert(){
    const amount = Number(amountInput.value || '1');
    const from = fromSelect.value;
    const to = toSelect.value;

    if(!Number.isFinite(amount) || amount <= 0){
        resultEl.textContent = 'Enter a valid amount (> 0).';
        return;
    }

    if(!isOnline()){
        resultEl.textContent = 'You appear to be offline. Check your connection.';
        return;
    }

    setLoading(true);
    try{
        const rate = await fetchRate(from, to);
        const converted = amount * rate;
        resultEl.textContent = `${amount.toLocaleString(undefined, {maximumFractionDigits: 2})} ${from} = ${converted.toLocaleString(undefined, {maximumFractionDigits: 2})} ${to}`;
    }catch(err){
        console.error(err);
        resultEl.textContent = 'Failed to fetch rate. Please try again in a moment.';
    }
}

function swapCurrencies(){
    const from = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = from;
    updateFlag(fromFlag, fromSelect.value);
    updateFlag(toFlag, toSelect.value);
    convert();
}

// Event bindings
fromSelect.addEventListener('change', () => { updateFlag(fromFlag, fromSelect.value); convert(); });
toSelect.addEventListener('change', () => { updateFlag(toFlag, toSelect.value); convert(); });
swapBtn.addEventListener('click', swapCurrencies);
form.addEventListener('submit', (e) => { e.preventDefault(); convert(); });

// Initialize
(function init(){
    populateSelectOptions(fromSelect);
    populateSelectOptions(toSelect);

    updateFlag(fromFlag, fromSelect.value || 'USD');
    updateFlag(toFlag, toSelect.value || 'INR');

    convert();
})();
