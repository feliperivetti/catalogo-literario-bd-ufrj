import { test } from "node:test";
import assert from "node:assert/strict";
import { rankingSelection, coverageLabel } from "./rankings.js";

const options = {
  categorias: ["fiction", "nonfiction"],
  publicacoes: [
    {
      nome_lista: "fiction",
      data_publicacao: "2024-10-27",
      participantes: 15,
      total_fonte: 15,
    },
    {
      nome_lista: "fiction",
      data_publicacao: "2026-10-25",
      participantes: 12,
      total_fonte: 15,
    },
    {
      nome_lista: "nonfiction",
      data_publicacao: "2024-10-27",
      participantes: 15,
      total_fonte: 15,
    },
  ],
};
test("abre a publicação mais recente e ordena os anos", () => {
  const result = rankingSelection(options);
  assert.equal(result.date, "2026-10-25");
  assert.deepEqual(result.years, ["2026", "2024"]);
});
test("preserva links válidos e a data ao trocar de categoria", () => {
  assert.equal(
    rankingSelection(options, "nonfiction", "2024-10-27").date,
    "2024-10-27",
  );
  assert.equal(rankingSelection(options, "fiction", "2024-10-27").year, "2024");
});
test("parâmetros inválidos usam uma publicação existente da categoria", () => {
  assert.equal(
    rankingSelection(options, "inexistente", "1900-01-01").date,
    "2026-10-25",
  );
  assert.equal(
    rankingSelection(options, "nonfiction", "2026-10-25").date,
    "2024-10-27",
  );
});
test("base vazia não gera uma consulta inválida", () => {
  assert.equal(rankingSelection(null).date, "");
  assert.equal(
    rankingSelection({ categorias: [], publicacoes: [] }).category,
    "",
  );
});
test("cobertura desconhecida não inventa um total", () => {
  assert.equal(coverageLabel({ participantes: 3 }), "3 livros");
  assert.equal(coverageLabel({ participantes: 0, total_fonte: 15 }), "0 de 15");
  assert.equal(coverageLabel(), "");
});
