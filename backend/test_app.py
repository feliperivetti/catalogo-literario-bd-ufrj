"""Integracao de leitura: exige o MySQL configurado em backend/.env."""

import unittest
from unittest.mock import patch
from mysql.connector import Error
from .app import app
from .db import query


class CatalogTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def get(self, path):
        response = self.client.get(path)
        self.assertEqual(response.status_code, 200, response.get_json())
        return response.get_json()

    def test_catalog_uses_mysql(self):
        data = self.get("/api/livros")
        self.assertEqual(
            data["total"], query("SELECT COUNT(*) AS n FROM Livro")[0]["n"]
        )
        self.assertEqual(len({b["id_livro"] for b in data["items"]}), data["total"])

    def test_q1_rankings(self):
        pubs = self.get("/api/opcoes")["publicacoes"]
        self.assertTrue(pubs)
        p = pubs[0]
        data = self.get(
            "/api/rankings?categoria="
            + p["nome_lista"]
            + "&data="
            + p["data_publicacao"]
        )
        expected = query(
            "SELECT id_livro,posicao FROM Livro_Lista WHERE nome_lista=%s AND data_publicacao=%s ORDER BY posicao",
            (p["nome_lista"], p["data_publicacao"]),
        )
        self.assertEqual(
            [(b["id_livro"], b["posicao"]) for b in data["items"]],
            [(b["id_livro"], b["posicao"]) for b in expected],
        )

    def test_publication_counts_and_source_totals(self):
        for p in self.get("/api/opcoes")["publicacoes"]:
            data = self.get("/api/rankings?categoria=" + p["nome_lista"] + "&data=" + p["data_publicacao"])
            self.assertEqual(p["participantes"], data["total"])
            self.assertEqual(data["publicacao"], p)
            if p["total_fonte"] is not None:
                self.assertLessEqual(data["total"], p["total_fonte"])
        self.assertIsNone(self.get("/api/rankings?categoria=ausente&data=2000-01-01")["publicacao"])

    def test_optional_subject_does_not_hide_a_book(self):
        rows = query("SELECT l.id_livro FROM Livro l WHERE NOT EXISTS (SELECT 1 FROM Livro_Assunto a WHERE a.id_livro=l.id_livro) LIMIT 1")
        if not rows:
            self.skipTest("Esta base nao possui obras sem assunto.")
        ident = rows[0]["id_livro"]
        detail = self.get("/api/livro?id=" + ident)
        self.assertEqual(detail["assuntos"], [])
        self.assertIn(ident, {b["id_livro"] for b in self.get("/api/livros")["items"]})

    def test_q2_preserves_zero_authors(self):
        data = self.get("/api/autores")["items"]
        expected = query(
            "SELECT COUNT(*) AS n FROM Autor a WHERE NOT EXISTS (SELECT 1 FROM Escreve e WHERE e.id_autor=a.id_autor)"
        )[0]["n"]
        self.assertEqual(sum(a["qtd_livros"] == 0 for a in data), expected)
        self.assertEqual(len(data), query("SELECT COUNT(*) AS n FROM Autor")[0]["n"])

    def test_q3_unique_subject_results(self):
        data = self.get("/api/livros?modo=assunto&termo=fiction")
        self.assertTrue(data["items"])
        self.assertEqual(data["total"], len({b["id_livro"] for b in data["items"]}))
        for b in data["items"]:
            self.assertTrue(
                query(
                    "SELECT 1 FROM Livro_Assunto la JOIN Assunto a ON a.id_assunto=la.id_assunto WHERE la.id_livro=%s AND a.nome LIKE %s",
                    (b["id_livro"], "%fiction%"),
                )
            )

    def test_q4_language_exists(self):
        data = self.get("/api/livros?modo=idioma&idioma=por")
        expected = query(
            "SELECT COUNT(DISTINCT id_livro) AS n FROM Edicao WHERE idioma='por'"
        )[0]["n"]
        self.assertEqual(data["total"], expected)
        self.assertEqual(data["total"], len({b["id_livro"] for b in data["items"]}))

    def test_q5_global_average(self):
        data = self.get("/api/livros?modo=avaliados")
        average = query(
            "SELECT AVG(avaliacao_media) AS n FROM Livro WHERE avaliacao_media IS NOT NULL AND qtd_avaliacoes>0"
        )[0]["n"]
        for b in data["items"]:
            self.assertGreater(b["avaliacao_media"], float(average))
            self.assertGreater(b["qtd_avaliacoes"], 0)
        expected = query(
            "SELECT COUNT(*) AS n FROM Livro WHERE qtd_avaliacoes>0 AND avaliacao_media>%s",
            (average,),
        )[0]["n"]
        self.assertEqual(data["total"], expected)

    def test_q6_shared_author_and_excludes_source(self):
        source = query(
            "SELECT id_livro FROM Escreve WHERE id_autor IN (SELECT id_autor FROM Escreve GROUP BY id_autor HAVING COUNT(*)>1) LIMIT 1"
        )[0]["id_livro"]
        data = self.get("/api/livro/relacionados?id=" + source)
        self.assertTrue(data["items"])
        for b in data["items"]:
            self.assertNotEqual(b["id_livro"], source)
            self.assertTrue(
                query(
                    "SELECT 1 FROM Escreve a JOIN Escreve b ON a.id_autor=b.id_autor WHERE a.id_livro=%s AND b.id_livro=%s",
                    (source, b["id_livro"]),
                )
            )

    def test_detail_and_dates(self):
        ident = self.get("/api/livros")["items"][0]["id_livro"]
        data = self.get("/api/livro?id=" + ident)
        self.assertEqual(data["livro"]["id_livro"], ident)
        self.assertIn("edicoes", data)
        self.assertIn("assuntos", data)
        self.assertIn("autores", data)

    def test_invalid_and_injection(self):
        self.assertEqual(self.client.get("/api/livros?modo=idioma").status_code, 400)
        self.assertEqual(
            self.client.get("/api/rankings?categoria=x&data=not-a-date").status_code,
            400,
        )
        self.assertEqual(self.client.get("/api/livro?id=invalid").status_code, 400)
        self.assertEqual(
            self.client.get("/api/livro?id=/works/OL99999999999999W").status_code, 404
        )
        self.assertEqual(
            self.get("/api/livros?termo=%27%20OR%201%3D1%20--")["total"], 0
        )
        self.assertEqual(
            self.client.get("/api/livros?termo=" + "a" * 151).status_code, 400
        )

    def test_database_failure_has_no_fake_data(self):
        with patch("backend.app.query", side_effect=Error("credenciais privadas")):
            response = self.client.get("/api/resumo")
        self.assertEqual(response.status_code, 503)
        self.assertNotIn("credenciais privadas", response.get_data(as_text=True))

    def test_only_select_granted(self):
        grants = " ".join(str(r) for r in query("SHOW GRANTS FOR CURRENT_USER"))
        self.assertIn("GRANT SELECT ON", grants)
        for right in ("INSERT", "UPDATE", "DELETE", "CREATE", "ALL PRIVILEGES"):
            self.assertNotIn(right, grants)


if __name__ == "__main__":
    unittest.main(verbosity=2)
