"""API de leitura. Todas as respostas de catalogo sao obtidas do MySQL."""

import logging
import json
from datetime import date, datetime
from decimal import Decimal
from pathlib import Path
from flask import Flask, jsonify, request, send_from_directory
from mysql.connector import Error as MySQLError
from .db import query, saved

FRONTEND = Path(__file__).resolve().parents[1] / "frontend/dist"
app = Flask(__name__, static_folder=None)
app.json.ensure_ascii = False


def normalize(value):
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    if isinstance(value, dict):
        return {k: normalize(v) for k, v in value.items()}
    if isinstance(value, list):
        return [normalize(v) for v in value]
    return value


def respond(value):
    return jsonify(normalize(value))


def text_arg(name, default="", maximum=150):
    val = request.args.get(name, default).strip()
    if len(val) > maximum:
        raise ValueError(f"O campo {name} deve ter ate {maximum} caracteres.")
    return val


def work_id():
    value = text_arg("id", maximum=50)
    if not value.startswith("/works/OL") or not value.endswith("W"):
        raise ValueError("Identificador de obra invalido.")
    return value


def enrich(rows):
    if not rows:
        return rows
    ids = list(dict.fromkeys(r["id_livro"] for r in rows))
    marks = ",".join(["%s"] * len(ids))
    details = query(
        f"""SELECT l.id_livro,l.descricao,l.avaliacao_media,l.qtd_avaliacoes,l.data_primeira_publicacao,
      (SELECT GROUP_CONCAT(DISTINCT a.nome ORDER BY a.nome SEPARATOR ', ') FROM Escreve e JOIN Autor a ON a.id_autor=e.id_autor WHERE e.id_livro=l.id_livro) AS autores,
      (SELECT ed.capa FROM Edicao ed WHERE ed.id_livro=l.id_livro AND ed.capa IS NOT NULL AND ed.capa<>'' ORDER BY ed.isbn LIMIT 1) AS capa
      FROM Livro l WHERE l.id_livro IN ({marks})""",
        ids,
    )
    by_id = {r["id_livro"]: r for r in details}
    for ident, detail in by_id.items():
        filename = Path(ident).name + ".jpg"
        if (FRONTEND.parent / "public/capas" / filename).is_file():
            detail["capa"] = "/capas/" + filename
    return [{**by_id.get(row["id_livro"], {}), **row} for row in rows]


@app.errorhandler(ValueError)
def bad_request(exc):
    return respond({"error": str(exc)}), 400


@app.errorhandler(MySQLError)
def unavailable(exc):
    logging.error("Falha MySQL codigo=%s", getattr(exc, "errno", "desconhecido"))
    return respond(
        {
            "error": "Nao foi possivel acessar o MySQL. Confira se o banco esta ligado e a configuracao local foi preenchida.",
            "code": "database_unavailable",
        }
    ), 503


@app.get("/api/health")
def health():
    result = query("SELECT DATABASE() AS banco, VERSION() AS versao")
    return respond({"status": "ok", **result[0]})


@app.get("/api/resumo")
def summary():
    return respond(
        query("""SELECT (SELECT COUNT(*) FROM Livro) AS livros,
      (SELECT COUNT(*) FROM Autor) AS autores,(SELECT COUNT(*) FROM Edicao) AS edicoes,
      (SELECT COUNT(*) FROM Lista_Bestseller) AS listas,(SELECT COUNT(*) FROM Livro_Lista) AS participacoes""")[
            0
        ]
    )


def publications(category=None, published=None):
    # O total da fonte vem das respostas coletadas; a contagem vem do MySQL em uso.
    provenance = json.loads((Path(__file__).parent / "dados/publicacoes_nyt.json").read_text(encoding="utf-8"))
    totals = {(p["nome_lista"], p["data_publicacao"]): p["total_fonte"] for p in provenance}
    where = "WHERE b.nome_lista=%s AND b.data_publicacao=%s" if category is not None else ""
    rows = query(
        f"""SELECT b.nome_lista,b.data_publicacao,b.data_vendas,COUNT(ll.id_livro) AS participantes
        FROM Lista_Bestseller b
        LEFT JOIN Livro_Lista ll ON ll.nome_lista=b.nome_lista AND ll.data_publicacao=b.data_publicacao
        {where}
        GROUP BY b.nome_lista,b.data_publicacao,b.data_vendas
        ORDER BY b.data_publicacao DESC,b.nome_lista""",
        (category, published) if category is not None else (),
    )
    for row in rows:
        row["total_fonte"] = totals.get((row["nome_lista"], row["data_publicacao"].isoformat()))
    return rows


@app.get("/api/opcoes")
def options():
    return respond(
        {
            "idiomas": [
                r["idioma"]
                for r in query(
                    "SELECT DISTINCT idioma FROM Edicao WHERE idioma IS NOT NULL AND idioma<>'' ORDER BY idioma"
                )
            ],
            "categorias": [
                r["nome_lista"]
                for r in query(
                    "SELECT DISTINCT nome_lista FROM Lista_Bestseller ORDER BY nome_lista"
                )
            ],
            "publicacoes": publications(),
            "assuntos": query(
                "SELECT id_assunto,nome FROM Assunto ORDER BY nome LIMIT 250"
            ),
        }
    )


@app.get("/api/livros")
def books():
    mode = text_arg("modo", "todos")
    term = text_arg("termo")
    lang = text_arg("idioma", maximum=50)
    if mode == "assunto":
        rows = saved("03_assuntos.sql", ("%" + term + "%",))
        source = 3
    elif mode == "idioma":
        if not lang:
            raise ValueError("Escolha um idioma.")
        rows = saved("04_idiomas.sql", (lang,))
        source = 4
    elif mode == "avaliados":
        rows = saved("05_avaliados.sql")
        source = 5
    elif mode == "todos":
        rows = query(
            "SELECT id_livro,titulo FROM Livro WHERE titulo LIKE %s ORDER BY titulo,id_livro",
            ("%" + term + "%",),
        )
        source = None
    else:
        raise ValueError("Modo de consulta invalido.")
    return respond({"items": enrich(rows), "total": len(rows), "consulta": source})


@app.get("/api/rankings")
def rankings():
    category = text_arg("categoria", maximum=100)
    published = text_arg("data", maximum=10)
    if not category or not published:
        raise ValueError("Escolha a categoria e a publicacao.")
    date.fromisoformat(published)
    rows = saved("01_rankings.sql", (category, published))
    publication = publications(category, published)
    return respond({"items": enrich(rows), "total": len(rows), "consulta": 1,
                    "publicacao": publication[0] if publication else None})


@app.get("/api/autores")
def authors():
    return respond({"items": saved("02_autores.sql"), "consulta": 2})


@app.get("/api/autor/livros")
def author_books():
    author = text_arg("id", maximum=50)
    if not author.startswith("/authors/"):
        raise ValueError("Autor invalido.")
    rows = query(
        "SELECT l.id_livro,l.titulo FROM Livro l JOIN Escreve e ON e.id_livro=l.id_livro WHERE e.id_autor=%s ORDER BY l.titulo,l.id_livro",
        (author,),
    )
    return respond({"items": enrich(rows), "total": len(rows)})


@app.get("/api/livro")
def detail():
    ident = work_id()
    rows = query("SELECT * FROM Livro WHERE id_livro=%s", (ident,))
    if not rows:
        return respond({"error": "Livro nao encontrado."}), 404
    return respond(
        {
            "livro": enrich(rows)[0],
            "autores": query(
                "SELECT a.id_autor,a.nome FROM Autor a JOIN Escreve e ON e.id_autor=a.id_autor WHERE e.id_livro=%s ORDER BY a.nome",
                (ident,),
            ),
            "assuntos": query(
                "SELECT a.id_assunto,a.nome FROM Assunto a JOIN Livro_Assunto la ON la.id_assunto=a.id_assunto WHERE la.id_livro=%s ORDER BY a.nome",
                (ident,),
            ),
            "edicoes": query(
                "SELECT e.*, (SELECT GROUP_CONCAT(ee.editora ORDER BY ee.editora SEPARATOR '; ') FROM Edicao_Editora ee WHERE ee.isbn=e.isbn) AS editoras FROM Edicao e WHERE e.id_livro=%s ORDER BY e.idioma,e.isbn",
                (ident,),
            ),
        }
    )


@app.get("/api/livro/relacionados")
def related():
    ident = work_id()
    rows = saved("06_relacionados.sql", (ident, ident))
    return respond({"items": enrich(rows), "total": len(rows), "consulta": 6})


@app.get("/")
@app.get("/<path:path>")
def frontend(path=""):
    if path.startswith("api/"):
        return respond({"error": "Rota nao encontrada."}), 404
    target = FRONTEND / path
    if target.is_file() and FRONTEND.resolve() in target.resolve().parents:
        return send_from_directory(FRONTEND, path)
    if (FRONTEND / "index.html").exists():
        return send_from_directory(FRONTEND, "index.html")
    return respond(
        {"message": "Backend pronto. Inicie o frontend ou gere o build React."}
    )


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
