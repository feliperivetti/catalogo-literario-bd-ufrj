SELECT l.id_livro, l.titulo, ll.posicao, lb.data_vendas
FROM Livro AS l
INNER JOIN Livro_Lista AS ll ON ll.id_livro = l.id_livro
INNER JOIN Lista_Bestseller AS lb ON lb.nome_lista = ll.nome_lista AND lb.data_publicacao = ll.data_publicacao
WHERE lb.nome_lista = %s AND lb.data_publicacao = %s
ORDER BY ll.posicao ASC;
