SELECT l.id_livro, l.titulo FROM Livro AS l
WHERE EXISTS (SELECT 1 FROM Edicao AS e WHERE e.id_livro = l.id_livro AND e.idioma = %s)
ORDER BY l.titulo ASC, l.id_livro ASC;
