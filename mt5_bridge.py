import os
import time
import requests
import MetaTrader5 as mt5

API_URL = os.getenv("MT5_API_URL", "https://votre-app.onrender.com/api/ticks")
BRIDGE_TOKEN = os.getenv("MT5_BRIDGE_TOKEN", "")
SYMBOLS = [
    "GainX 400",
    "GainX 800",
    "GainX 999",
    "GainX 1200",
    "PainX 400",
    "PainX 800",
    "PainX 999",
    "PainX 1200",
]

if not BRIDGE_TOKEN:
    raise RuntimeError("Définissez la variable d'environnement MT5_BRIDGE_TOKEN avant de lancer le script.")

if not mt5.initialize():
    raise RuntimeError(f"Erreur MT5 initialize: {mt5.last_error()}")

for sym in SYMBOLS:
    mt5.symbol_select(sym, True)

headers = {
    "Authorization": f"Bearer {BRIDGE_TOKEN}",
    "Content-Type": "application/json",
}

last_times = {}
print(f"Pont MT5 -> {API_URL} actif...")

try:
    while True:
        batch = []
        for sym in SYMBOLS:
            tick = mt5.symbol_info_tick(sym)
            if tick and tick.time_msc != last_times.get(sym):
                last_times[sym] = tick.time_msc
                batch.append({
                    "symbol": sym,
                    "bid": float(tick.bid),
                    "ask": float(tick.ask),
                    "time": int(tick.time_msc),
                })
        if batch:
            try:
                requests.post(API_URL, json={"ticks": batch}, headers=headers, timeout=3)
            except requests.RequestException as exc:
                print(f"Erreur d'envoi: {exc}")
        time.sleep(0.15)
finally:
    mt5.shutdown()
