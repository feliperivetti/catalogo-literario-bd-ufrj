# Banco do catálogo

Esta pasta contém a estrutura e os dados usados na aplicação. As nove tabelas mantêm o modelo físico da Parte 2; a população foi ampliada com dados reais da Open Library e das listas de mais vendidos do NYT.

| Arquivo | Conteúdo |
| --- | --- |
| `estrutura.sql` | Criação do banco `livraria`, tabelas, tipos, chaves e restrições |
| `dados.sql` | Carga completa dos 249 livros e dos registros associados |
| `validacao.sql` | COUNT e LIMIT 10 para cada tabela, além de verificações de consistência |

## Importar pelo Workbench

Use MySQL 8.0.16 ou superior; a restauração foi conferida no MySQL 8.4.13.

1. Abra a conexão do MySQL no Workbench.
2. Abra e execute `estrutura.sql`. A criação é recusada se já existir um banco chamado `livraria`.
3. Abra e execute `dados.sql` uma única vez, sobre as tabelas vazias criadas no passo anterior.
4. Execute `validacao.sql` e confira as contagens abaixo.
5. Configure `DB_NAME=livraria` no arquivo local `backend/.env` e use uma conta com permissão SELECT.

Pare no primeiro erro. Não repita a população sobre tabelas que já tenham dados. Se o nome `livraria` já estiver em uso, mantenha esse banco: escolha outro nome no CREATE DATABASE e no USE de todos os três SQLs, e informe esse nome em `DB_NAME` e nas permissões da conta.

## Contagens desta versão

| Tabela | Registros |
| --- | ---: |
| Autor | 235 |
| Livro | 249 |
| Edicao | 317 |
| Edicao_Editora | 326 |
| Assunto | 1366 |
| Escreve | 282 |
| Livro_Assunto | 2482 |
| Lista_Bestseller | 14 |
| Livro_Lista | 154 |

Total: 5425 registros. As 14 publicações correspondem a duas categorias (ficção e não ficção em capa dura) e sete datas. Um livro pode participar de várias publicações ou não ter participação em ranking.

As publicações de 25/10/2020 e 27/10/2024 possuem os 15 participantes em cada categoria. As de 2026 continuam parciais: as posições originais são mantidas e as correspondências não confirmadas ficam de fora. A cobertura de cada publicação aparece na aplicação; o total retornado pela fonte está documentado em `backend/dados/publicacoes_nyt.json`.

## Origem e campos ausentes

Os livros, autores, edições, editoras e assuntos vêm da Open Library. Categoria, datas e posição nas listas vêm do NYT Books. A associação entre as fontes exige uma correspondência comprovada de ISBN para edição e obra na Open Library. Não são criados livros fictícios para completar os rankings.

Datas bibliográficas permanecem textuais, pois a fonte também fornece anos e datas incompletas. Campos não informados continuam NULL. Quando a fonte não fornece assuntos, o livro pode existir sem vínculo em `Livro_Assunto`; não há um assunto artificial para preencher essa ausência. A contagem de livros sem assunto em `validacao.sql` é informativa.

Os INSERTs estão separados por tabela e por registro. Os textos usam codificação hexadecimal no SQL para preservar o conteúdo original; o MySQL exibe os valores como texto normal. Esses arquivos contêm os dados já coletados, sem chamadas de API. A aplicação consulta o MySQL e não precisa da chave NYT para navegar.

## Versão anterior

A versão anterior, com 43 livros, permanece no banco local original e em uma cópia de segurança local do repositório. Os arquivos desta pasta representam a versão ampliada. Para importar qualquer versão, use um banco vazio separado.

Os coletores, credenciais, caches e backups locais ficam fora do GitHub. A restauração desta versão foi comparada registro por registro com a base ampliada, incluindo as nove tabelas e as seis consultas da aplicação.
