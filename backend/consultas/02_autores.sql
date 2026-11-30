SELECT a.id_autor, a.nome, COUNT(DISTINCT e.id_livro) AS qtd_livros
FROM Autor AS a LEFT JOIN Escreve AS e ON a.id_autor = e.id_autor
GROUP BY a.id_autor, a.nome ORDER BY qtd_livros DESC, a.nome ASC;
