"""Cache opcional das capas ja referenciadas no banco; nao altera dados MySQL."""

import json
import time
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from .db import query

TARGET = Path(__file__).resolve().parents[1] / "frontend/public/capas"


def main():
    TARGET.mkdir(parents=True, exist_ok=True)
    rows = query(
        "SELECT id_livro,MIN(capa) AS capa FROM Edicao WHERE capa LIKE 'https://covers.openlibrary.org/%%' GROUP BY id_livro"
    )
    saved = 0
    failed = []
    for row in rows:
        url = row["capa"]
        key = Path(row["id_livro"]).name
        if urlparse(url).hostname != "covers.openlibrary.org":
            continue
        target = TARGET / (key + ".jpg")
        if target.exists():
            saved += 1
            continue
        try:
            with urlopen(
                Request(url, headers={"User-Agent": "CatalogoLiterarioUFRJ/1.0"}),
                timeout=15,
            ) as response:
                data = response.read(2_000_001)
                if (
                    len(data) > 2_000_000
                    or len(data) < 200
                    or not data.startswith(b"\xff\xd8")
                ):
                    raise ValueError("Capa JPEG ausente")
            target.write_bytes(data)
            saved += 1
        except Exception:
            failed.append(key)
        time.sleep(0.4)
    print(json.dumps({"capas_locais": saved, "indisponiveis": failed}))


if __name__ == "__main__":
    main()
