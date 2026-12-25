#!/usr/bin/env python3
"""Gera src/data/pokedex.json e src/data/sprites.json: a Pokédex que vai dentro do app.

Só precisa rodar de novo quando saírem Pokémon novos (aumente TOTAL):
    pip install pillow
    python3 scripts/gerar_pokedex.py

Fonte: repositórios oficiais da PokeAPI no GitHub (os mesmos dados de pokeapi.co).
"""
import base64
import csv
import io
import json
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

TOTAL = 1025  # depois do 1025 vêm só formas alternativas
RAW = "https://raw.githubusercontent.com/PokeAPI"
OUT = Path(__file__).resolve().parent.parent / "src" / "data"


def download(url: str) -> bytes:
    for attempt in range(4):
        try:
            return urllib.request.urlopen(url, timeout=60).read()
        except OSError:
            if attempt == 3:
                raise


def table(name: str) -> list[dict]:
    text = download(f"{RAW}/pokeapi/master/data/v2/csv/{name}.csv").decode("utf-8")
    return list(csv.DictReader(io.StringIO(text)))


def build_dex() -> dict:
    types = {r["id"]: r["identifier"] for r in table("types")}
    abilities = {r["id"]: r["identifier"] for r in table("abilities")}
    dex = {r["id"]: [r["identifier"], [], int(r["height"]), int(r["weight"]), [], [], ""]
           for r in table("pokemon") if int(r["id"]) <= TOTAL}
    for r in sorted(table("pokemon_types"), key=lambda r: int(r["slot"])):
        if r["pokemon_id"] in dex:
            dex[r["pokemon_id"]][1].append(types[r["type_id"]])
    for r in sorted(table("pokemon_abilities"), key=lambda r: int(r["slot"])):
        if r["pokemon_id"] in dex and abilities[r["ability_id"]] not in dex[r["pokemon_id"]][4]:
            dex[r["pokemon_id"]][4].append(abilities[r["ability_id"]])
    for r in sorted(table("pokemon_stats"), key=lambda r: int(r["stat_id"])):
        if r["pokemon_id"] in dex:
            dex[r["pokemon_id"]][5].append(int(r["base_stat"]))
    first = {}  # descrição em inglês da versão mais antiga (a PokeAPI não tem português)
    for r in table("pokemon_species_flavor_text"):
        key, version = r["species_id"], int(r["version_id"])
        if r["language_id"] == "9" and (key not in first or version < first[key][0]):
            first[key] = (version, r["flavor_text"])
    for key, row in dex.items():
        row[6] = re.sub(r"\s+", " ", re.sub("\u00ad\\s*", "", first[key][1])).strip()

    rows = [dex[str(i)] for i in range(1, TOTAL + 1)]
    # tipos e habilidades se repetem muito: a lista guarda só a posição de cada um
    type_list = sorted({t for r in rows for t in r[1]})
    ability_list = sorted({a for r in rows for a in r[4]})
    for r in rows:
        r[1] = [type_list.index(t) for t in r[1]]
        r[4] = [ability_list.index(a) for a in r[4]]
    species = table("pokemon_species")
    groups = {name: [int(r["id"]) for r in species if r[f"is_{name}"] == "1" and int(r["id"]) <= TOTAL]
              for name in ("legendary", "mythical", "baby")}
    return {"types": type_list, "abilities": ability_list, "groups": groups, "rows": rows}


def sprite(number: int) -> str:
    """Sprite sem as margens transparentes, em WebP sem perda."""
    img = Image.open(io.BytesIO(download(f"{RAW}/sprites/master/sprites/pokemon/{number}.png"))).convert("RGBA")
    out = io.BytesIO()
    img.crop(img.getbbox()).save(out, "WEBP", lossless=True, method=6)
    return base64.b64encode(out.getvalue()).decode()


def save(name: str, data) -> None:
    path = OUT / name
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{path.name}: {path.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    save("pokedex.json", build_dex())
    with ThreadPoolExecutor(12) as pool:
        save("sprites.json", list(pool.map(sprite, range(1, TOTAL + 1))))
