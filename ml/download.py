"""Baixa a base PhysioNet/CinC Challenge 2019 (sepse) do espelho público na AWS.
Licença CC BY 4.0 — Reyna et al., 2019, doi:10.13026/v64v-d857
Uso: python -I ml/download.py ml/data/raw
"""
import sys, os, re, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor

BUCKET = "https://physionet-open.s3.amazonaws.com/"
PREFIX = "challenge-2019/1.0.0/training/"
out = sys.argv[1]

def list_keys():
    keys, token = [], None
    while True:
        q = {"list-type": "2", "prefix": PREFIX}
        if token:
            q["continuation-token"] = token
        xml = urllib.request.urlopen(BUCKET + "?" + urllib.parse.urlencode(q), timeout=60).read().decode()
        keys += [k for k in re.findall(r"<Key>([^<]+)</Key>", xml) if k.endswith(".psv")]
        m = re.search(r"<NextContinuationToken>([^<]+)</NextContinuationToken>", xml)
        if not m:
            return keys
        token = m.group(1)

def fetch(key):
    dest = os.path.join(out, key.split("/")[-2] + "_" + key.split("/")[-1])
    if os.path.exists(dest):
        return
    for _ in range(3):
        try:
            data = urllib.request.urlopen(BUCKET + key, timeout=60).read()
            with open(dest, "wb") as f:
                f.write(data)
            return
        except Exception:
            pass
    print("falhou", key)

keys = list_keys()
print(len(keys), "arquivos")
with ThreadPoolExecutor(64) as ex:
    list(ex.map(fetch, keys))
print("ok", len(os.listdir(out)))
