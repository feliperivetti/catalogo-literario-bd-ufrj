SELECT DISTINCT l.id_livro, l.titulo
FROM Livro AS l
INNER JOIN Livro_Assunto AS la ON la.id_livro = l.id_livro
INNER JOIN Assunto AS assunto ON assunto.id_assunto = la.id_assunto
WHERE assunto.nome LIKE %s
ORDER BY l.titulo ASC, l.id_livro ASC;
