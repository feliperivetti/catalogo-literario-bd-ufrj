SELECT l.id_livro, l.titulo FROM Livro AS l
WHERE l.id_livro <> %s AND EXISTS (
 SELECT 1 FROM Escreve AS e INNER JOIN Escreve AS origem ON origem.id_autor = e.id_autor
 WHERE e.id_livro = l.id_livro AND origem.id_livro = %s
) ORDER BY l.titulo ASC, l.id_livro ASC;
