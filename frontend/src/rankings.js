export function rankingSelection(options, categoryParam, dateParam) {
  const categories = options?.categorias || [];
  const category = categories.includes(categoryParam)
    ? categoryParam
    : categories[0] || "";
  const publications = (options?.publicacoes || [])
    .filter((p) => p.nome_lista === category)
    .sort((a, b) => b.data_publicacao.localeCompare(a.data_publicacao));
  const publication =
    publications.find((p) => p.data_publicacao === dateParam) ||
    publications[0];
  const date = publication?.data_publicacao || "";
  return {
    category,
    publications,
    publication,
    date,
    year: date.slice(0, 4),
    years: [...new Set(publications.map((p) => p.data_publicacao.slice(0, 4)))],
  };
}

export function coverageLabel(publication) {
  if (publication?.participantes == null) return "";
  return publication.total_fonte == null
    ? `${publication.participantes} livros`
    : `${publication.participantes} de ${publication.total_fonte}`;
}
