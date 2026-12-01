USE livraria;
SELECT VERSION() AS versao, DATABASE() AS banco, @@sql_mode AS modo;

SELECT COUNT(*) AS total_autor FROM Autor;
SELECT * FROM Autor ORDER BY id_autor LIMIT 10;

SELECT COUNT(*) AS total_livro FROM Livro;
SELECT * FROM Livro ORDER BY id_livro LIMIT 10;

SELECT COUNT(*) AS total_edicao FROM Edicao;
SELECT * FROM Edicao ORDER BY isbn LIMIT 10;

SELECT COUNT(*) AS total_edicao_editora FROM Edicao_Editora;
SELECT * FROM Edicao_Editora ORDER BY isbn, editora LIMIT 10;

SELECT COUNT(*) AS total_assunto FROM Assunto;
SELECT * FROM Assunto ORDER BY id_assunto LIMIT 10;

SELECT COUNT(*) AS total_escreve FROM Escreve;
SELECT * FROM Escreve ORDER BY id_autor, id_livro LIMIT 10;

SELECT COUNT(*) AS total_livro_assunto FROM Livro_Assunto;
SELECT * FROM Livro_Assunto ORDER BY id_livro, id_assunto LIMIT 10;

SELECT COUNT(*) AS total_lista_bestseller FROM Lista_Bestseller;
SELECT * FROM Lista_Bestseller ORDER BY nome_lista, data_publicacao LIMIT 10;

SELECT COUNT(*) AS total_livro_lista FROM Livro_Lista;
SELECT * FROM Livro_Lista ORDER BY nome_lista, data_publicacao, id_livro LIMIT 10;

-- Estas verificacoes devem retornar ZERO linhas.
SELECT * FROM Livro_Lista WHERE posicao < 1;
SELECT nome_lista,data_publicacao,posicao,COUNT(*) FROM Livro_Lista GROUP BY nome_lista,data_publicacao,posicao HAVING COUNT(*) > 1;
SELECT ll.* FROM Livro_Lista ll LEFT JOIN Livro l ON l.id_livro=ll.id_livro LEFT JOIN Lista_Bestseller b ON b.nome_lista=ll.nome_lista AND b.data_publicacao=ll.data_publicacao WHERE l.id_livro IS NULL OR b.nome_lista IS NULL;
-- Verificacoes de consistencia da carga; devem retornar ZERO linhas.
SELECT l.id_livro FROM Livro l WHERE NOT EXISTS (SELECT 1 FROM Escreve e WHERE e.id_livro=l.id_livro);
SELECT e.isbn FROM Edicao e WHERE NOT EXISTS (SELECT 1 FROM Edicao_Editora p WHERE p.isbn=e.isbn);
SELECT b.nome_lista,b.data_publicacao FROM Lista_Bestseller b WHERE NOT EXISTS (SELECT 1 FROM Livro_Lista ll WHERE ll.nome_lista=b.nome_lista AND ll.data_publicacao=b.data_publicacao);

-- Informativo: ausencia de assunto na fonte nao invalida uma obra.
SELECT COUNT(*) AS livros_sem_assunto FROM Livro l WHERE NOT EXISTS (SELECT 1 FROM Livro_Assunto a WHERE a.id_livro=l.id_livro);
