SELECT l.id_livro, l.titulo, l.avaliacao_media, l.qtd_avaliacoes
FROM Livro AS l
WHERE l.avaliacao_media IS NOT NULL AND l.qtd_avaliacoes > 0
AND l.avaliacao_media > (SELECT AVG(l2.avaliacao_media) FROM Livro AS l2 WHERE l2.avaliacao_media IS NOT NULL AND l2.qtd_avaliacoes > 0)
ORDER BY l.avaliacao_media DESC, l.titulo ASC;
