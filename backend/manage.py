"""Copiar banco existente sem modifica-lo ou restaurar os SQLs reais fornecidos."""

import argparse
import json
import os
import re
from pathlib import Path
import secrets
import mysql.connector
from .db import config, ROOT

TABLES = [
    "Autor",
    "Livro",
    "Edicao",
    "Edicao_Editora",
    "Assunto",
    "Escreve",
    "Livro_Assunto",
    "Lista_Bestseller",
    "Livro_Lista",
]


def checked_name(name):
    if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", name):
        raise ValueError("Nome de banco invalido")
    return name


def counts(cur):
    result = {}
    for t in TABLES:
        cur.execute(f"SELECT COUNT(*) FROM `{t}`")
        result[t] = cur.fetchone()[0]
    return result


def copy_database():
    source = checked_name(os.getenv("DB_SOURCE", "openlibrary_parte2"))
    target = checked_name(os.getenv("DB_NAME", "livraria"))
    if source == target:
        raise SystemExit("Origem e destino devem ser distintos.")
    conn = mysql.connector.connect(**config(False))
    cur = conn.cursor()
    cur.execute("SHOW DATABASES LIKE %s", (target,))
    if cur.fetchone():
        raise SystemExit("Destino ja existe; nenhuma alteracao executada.")
    cur.execute(f"USE `{source}`")
    before = counts(cur)
    definitions = []
    for table in TABLES:
        cur.execute(f"SHOW CREATE TABLE `{table}`")
        definitions.append(cur.fetchone()[1])
    cur.execute(
        f"CREATE DATABASE `{target}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
    )
    cur.execute(f"USE `{target}`")
    for ddl in definitions:
        cur.execute(ddl)
    for table in TABLES:
        cur.execute(
            f"INSERT INTO `{target}`.`{table}` SELECT * FROM `{source}`.`{table}`"
        )
    after = counts(cur)
    if before != after:
        conn.rollback()
        raise SystemExit(
            "Contagens divergentes; revisar destino parcial. Origem preservada."
        )
    conn.commit()
    print(
        json.dumps(
            {"origem": source, "destino": target, "contagens": after},
            ensure_ascii=False,
        )
    )
    conn.close()


def restore(directory, port):
    # Somente para uma instancia NOVA inicializada sem senha, em loopback.
    conn = mysql.connector.connect(
        host="127.0.0.1", port=port, user="root", password="", charset="utf8mb4"
    )
    cur = conn.cursor()
    cur.execute("SHOW DATABASES LIKE %s", ("livraria",))
    if cur.fetchone():
        raise SystemExit(
            "livraria ja existe; restauracao recusada para preservar dados."
        )
    for filename in [
        "01_estrutura.sql",
        "02_populacao_preservada.sql",
        "03_populacao_nyt.sql",
    ]:
        content = (
            (directory / filename)
            .read_text(encoding="utf-8")
            .replace("openlibrary_parte2", "livraria")
        )
        # Os arquivos gerados usam valores hexadecimais; nao contem ';' em literais.
        content = "\n".join(
            line for line in content.splitlines() if not line.lstrip().startswith("--")
        )
        for statement in content.split(";"):
            if statement.strip():
                cur.execute(statement)
    conn.commit()
    actual = counts(cur)
    expected = {
        "Autor": 63,
        "Livro": 43,
        "Edicao": 111,
        "Edicao_Editora": 113,
        "Assunto": 157,
        "Escreve": 44,
        "Livro_Assunto": 206,
        "Lista_Bestseller": 10,
        "Livro_Lista": 33,
    }
    if actual != expected:
        raise SystemExit(
            "A carga nao corresponde ao snapshot esperado; revisar antes de usar."
        )
    password = secrets.token_urlsafe(32)
    rootpass = secrets.token_urlsafe(40)
    private = ROOT.parents[0] / ".runtime"
    private.mkdir(exist_ok=True)
    # Persistir antes de alterar contas evita perder acesso se o disco falhar.
    (private / "mysql-admin.json").write_text(
        json.dumps(
            {"host": "127.0.0.1", "port": port, "user": "root", "password": rootpass}
        ),
        encoding="utf-8",
    )
    values = dict(
        DB_HOST="127.0.0.1",
        DB_PORT=str(port),
        DB_USER="catalogo",
        DB_PASSWORD=password,
        DB_NAME="livraria",
        DB_SOURCE="openlibrary_parte2",
    )
    (ROOT / ".env").write_text(
        "\n".join(f"{k}={v}" for k, v in values.items()) + "\n", encoding="utf-8"
    )
    cur.execute("CREATE USER 'catalogo'@'localhost' IDENTIFIED BY %s", (password,))
    cur.execute("GRANT SELECT ON livraria.* TO 'catalogo'@'localhost'")
    cur.execute("ALTER USER 'root'@'localhost' IDENTIFIED BY %s", (rootpass,))
    report = {
        "modo": "MySQL isolado restaurado dos SQLs reais; nao e copia do estado atual do servidor antigo",
        "porta": port,
        "banco": "livraria",
        "contagens": actual,
        "credenciais": "Geradas e salvas apenas em arquivos locais ignorados pelo Git.",
    }
    (private / "restauracao.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(report, ensure_ascii=False))
    conn.close()


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("action", choices=["copy-database", "restore-isolated"])
    p.add_argument("--sql-dir", type=Path, default=ROOT.parents[0] / "database")
    p.add_argument("--port", type=int, default=3307)
    a = p.parse_args()
    if a.action == "copy-database":
        copy_database()
    else:
        restore(a.sql_dir, a.port)
