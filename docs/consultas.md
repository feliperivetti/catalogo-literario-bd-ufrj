# Mapa técnico das consultas da Parte 3

Este arquivo documenta a implementação, sem substituir a seção de consultas do relatório.

| Nº | Arquivo em `backend/consultas/` | Endpoint | Parâmetros |
| --- | --- | --- | --- |
| 1 | `01_rankings.sql` | `/api/rankings` | categoria, data da publicação |
| 2 | `02_autores.sql` | `/api/autores` | nenhum |
| 3 | `03_assuntos.sql` | `/api/livros?modo=assunto` | termo, envolvido em `%` pelo backend |
| 4 | `04_idiomas.sql` | `/api/livros?modo=idioma` | código do idioma, como `por` |
| 5 | `05_avaliados.sql` | `/api/livros?modo=avaliados` | nenhum |
| 6 | `06_relacionados.sql` | `/api/livro/relacionados` | id da obra atual nas duas posições |

1. **Rankings:** usa ambas as partes da chave de Lista_Bestseller (nome e data de publicação). Não mistura publicações nem confunde data de vendas com data da lista. Preserva a posição original.
2. **Autores:** LEFT JOIN mantém autores sem registros em Escreve; COUNT(DISTINCT e.id_livro) resulta em zero nesses casos. O filtro opcional de autores com obras não altera o resultado base.
3. **Assuntos:** dois INNER JOINs e DISTINCT sobre id/título impedem repetição por vários assuntos correspondentes. A pesquisa parcial segue a collation do MySQL; `%` e `_` mantêm o significado de curingas do LIKE.
4. **Idiomas:** EXISTS verifica pelo menos uma edição correspondente, sem repetir a obra quando há várias edições.
5. **Avaliações:** compara cada nota com AVG das notas conhecidas de obras com quantidade de avaliações maior que zero. É média simples entre obras, sem ponderar por quantidade de avaliações. A condição de elegibilidade é igual dentro e fora da subconsulta. A interface ordena por nota decrescente; a ordenação anterior do exercício era por título, com o mesmo conjunto de livros.
6. **Relacionados:** EXISTS verifica um autor compartilhado e exclui a obra atual. Não calcula similaridade de conteúdo ou recomendação personalizada.

Os arquivos não têm LIMIT 10, que era uma instrução de exibição de evidências da Parte 3. A aplicação exibe os resultados completos da amostra pequena. Uma expansão considerável exigirá paginação e revisão de desempenho.

## Caminho dos dados

```text
Filtro → React → GET /api/... → Flask → arquivo SQL + parâmetros
    → MySQL → JSON → cartões, listas e tabelas React
```

`backend.db.saved()` lê o arquivo SQL e chama `cursor.execute(sql, params)`. Os valores ficam separados do comando. A conta desta máquina possui apenas SELECT em livraria.

Leituras auxiliares buscam capas, autores, detalhes, edições, opções dos filtros e totais. Elas complementam a apresentação e não substituem as seis consultas.

## Conferência manual

- Buscar título conhecido e inexistente; o segundo deve mostrar estado vazio.
- Assunto `fiction`: 18 obras distintas no retrato inicial.
- Idioma Português: oito obras no retrato inicial.
- Acima da média: 15 obras avaliadas no retrato inicial.
- Rankings de Ficção/capa dura em 25/10/2026: cinco obras, nas posições 5, 6, 11, 12 e 15. Alterar categoria e publicação.
- Autores: 63 no total, 39 com obras. Selecionar também um sem obras.
- Matt Dinniman: quatro obras; This Inevitable Ruin mostra três outras na seção de relacionados.
- Livro sem nota/descrição: conferir mensagens de informação ausente.
- Recarregar diretamente `/autores`, `/rankings` e uma URL de livro.

Os números descrevem a restauração dos arquivos SQL, não uma consulta atual às APIs nem uma auditoria do estado atual do banco anterior.
