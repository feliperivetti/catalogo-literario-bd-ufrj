# Entrelinhas · Catálogo literário

Aplicação do Trabalho Final de Banco de Dados I (ICP489/UFRJ, 2026.2). React apresenta os resultados; Flask executa consultas parametrizadas no MySQL. A interface permite explorar os dados, sem cadastrar, editar ou excluir registros.

## Abrir nesta máquina

Abra **`abrir.cmd`** nesta pasta e acesse **http://127.0.0.1:5000**. Mantenha a janela aberta; Ctrl+C encerra a aplicação.

Foi preparado um **MySQL 8.4 separado, na porta 3307**, com `livraria` restaurado dos SQLs reais do trabalho. O servidor anterior e `openlibrary_parte2` foram preservados. A restauração é um retrato dos arquivos disponíveis, não uma cópia verificada do estado atual do servidor anterior, cuja senha não estava disponível.

As senhas geradas ficam somente em `backend/.env` (conta de leitura) e `.runtime/mysql-admin.json` (administração da instância separada). Esses arquivos e os arquivos internos do MySQL são ignorados pelo Git. Não compartilhe esses arquivos nem a chave NYT.

## As seis consultas na aplicação

| Consulta | Onde usar | Finalidade |
| --- | --- | --- |
| 1 | Rankings | Escolher categoria e publicação das listas do NYT |
| 2 | Autores | Contar obras, incluindo autores sem obras associadas |
| 3 | Explorar → Por assunto | Buscar temas sem repetir livros |
| 4 | Explorar → Por idioma | Buscar obras com alguma edição no idioma escolhido |
| 5 | Explorar → Acima da média | Encontrar notas acima da média da amostra |
| 6 | Livro → Outros livros destes autores | Descobrir obras com autores em comum |

Há busca por título, detalhes, assuntos clicáveis, edições e um gráfico de obras por autor. Mapeamento técnico: [docs/consultas.md](docs/consultas.md).

## Dados incluídos

| Tabela | Registros incluídos |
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

São 5425 registros nas nove tabelas, incluindo 249 livros e 154 participações em 14 publicações do NYT. A carga completa está em `database/dados.sql`, e as instruções de restauração e origem estão em [database/README.md](database/README.md). Não há registros inventados para preencher a interface.

O catálogo é uma amostra. Autores sem obras associadas continuam visíveis, e as contagens não representam a produção completa de cada autor. Datas textuais e valores NULL permanecem conforme as fontes. Livros podem não ter assunto cadastrado ou participação em ranking. O grupo deve refletir a participação opcional de Livro–Assunto na revisão do modelo conceitual e do relatório.

Nos rankings, a aplicação apresenta a quantidade disponível e mantém as posições originais. O total de participantes retornado pela fonte fica em `backend/dados/publicacoes_nyt.json`, com URL pública e data de coleta; esse arquivo não popula tabelas. Os coletores continuam fora do repositório.

Nesta máquina, a ampliação continua em `livraria_teste` (prévia na porta 5001), e o banco original `livraria`, com 43 livros, permanece preservado. Os SQLs publicados agora reproduzem a base ampliada em uma instalação nova; substituir os arquivos não altera bancos já existentes.

## Instalar em outra máquina

Requisitos: Python 3.10+, Node.js 20.19+ ou 22.12+ e MySQL 8.0.16+ (recomendado 8.4).

1. Clone o repositório e entre na pasta.
2. Prepare as dependências:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
cd frontend
npm ci
npm run build
cd ..
```

3. Se já tiver o banco da Parte 2, use-o sem recriá-lo: informe o nome real em `DB_NAME`, inclusive `openlibrary_parte2` se for o caso.
4. Se não tiver dados, abra no Workbench e execute, **um por vez, parando no primeiro erro**: `database/estrutura.sql`, `database/dados.sql`, `database/validacao.sql`. Os scripts criam `livraria` e recusam criar um banco já existente. Não repita a população sobre dados existentes.
5. Recomenda-se uma conta apenas de leitura. Um administrador pode criá-la no Workbench, substituindo a senha abaixo por uma escolhida localmente:

```sql
CREATE USER 'catalogo'@'localhost' IDENTIFIED BY 'SUBSTITUA_POR_SUA_SENHA_LOCAL';
GRANT SELECT ON livraria.* TO 'catalogo'@'localhost';
```

6. Copie `backend/.env.example` para `backend/.env` e preencha host, porta, banco, usuário e senha. A senha do MySQL não é a chave NYT. A porta usual é 3306; 3307 é a instância separada desta máquina.
7. Abra `abrir.cmd` ou execute `.\.venv\Scripts\python.exe -m backend.app`. Acesse http://127.0.0.1:5000.

No macOS/Linux, use `python3 -m venv .venv` e `.venv/bin/python` nos comandos equivalentes. Configure seu servidor MySQL normalmente; os atalhos Windows não são necessários.

### Desenvolver a interface

Terminal 1: `.\.venv\Scripts\python.exe -m backend.app`.

Terminal 2, em `frontend/`: `npm run dev`. Abra http://127.0.0.1:5173. O Vite encaminha `/api` para Flask. Depois das alterações, `npm run build` atualiza a interface servida na porta 5000. `npx prettier --write src` formata os arquivos React e CSS.

As SQLs ficam em `backend/consultas/`. `%s` indica parâmetros do conector Python, passados separadamente da consulta. Não cole esses marcadores literalmente no Workbench.

## Verificar

Com MySQL e `backend/.env` configurados:

```powershell
.\.venv\Scripts\python.exe -m unittest backend.test_app -v
cd frontend
npm run build
```

Os testes leem o MySQL e conferem as seis consultas, autores sem obras, livros distintos, média global, autores compartilhados, parâmetros inválidos, falha de conexão e permissões SELECT. Exigem a conta de leitura e uma base com listas e autores com mais de uma obra. Não inserem nem apagam dados.

`GET /api/health` confirma banco e versão em uso. Para conferir os filtros de rankings, execute `node --test src/rankings.test.js` em `frontend/`. Se a conexão falha, a interface informa o erro e permite tentar novamente, sem substituir a consulta por dados de demonstração.

## Capas e apresentação sem internet

Há 34 capas reais guardadas em `frontend/public/capas/`. São imagens referenciadas nas edições do banco. Quando não há capa, um bloco tipográfico mostra o título verdadeiro.

Para atualizar o cache opcional: `.\.venv\Scripts\python.exe -m backend.cache_covers`, seguido de `npm run build` em `frontend/`. O comando só baixa imagens já referenciadas do domínio de capas da Open Library, sem alterar as tabelas.

Depois do build, com o MySQL ligado, as consultas e as capas locais funcionam sem conexão às APIs. A chave NYT não é necessária para navegar na amostra. Os direitos das capas e textos continuam pertencendo aos respectivos responsáveis; o projeto acadêmico não concede licença comercial sobre esse material.

## Estrutura

```text
backend/consultas/   seis consultas parametrizadas
backend/app.py      API e entrega do frontend compilado
backend/db.py       conexão MySQL
backend/manage.py   cópia para banco novo ou restauração em instância nova
backend/test_app.py testes com MySQL
database/           estrutura, população e validação da amostra
frontend/src/       React e estilos
frontend/public/    capas locais
docs/               mapa técnico das consultas
abrir.cmd           atalho Windows
iniciar.ps1         inicialização local
```

`backend.manage copy-database` é opcional para copiar a origem para um destino novo, com acesso de administrador. Recusa destino existente e não renomeia nem apaga a origem. `restore-isolated` destina-se exclusivamente a uma instância nova inicializada sem senha, em loopback; não recupera senha de um servidor existente. Se uma carga falhar, revise o destino parcial antes de continuar.

O servidor embutido do Flask é usado para demonstração local. Hospedagem pública exige configuração de implantação própria; veja a [documentação do Flask](https://flask.palletsprojects.com/en/stable/deploying/index.html). A aplicação ainda não está hospedada na internet.

## Referências técnicas

- [Open Library](https://openlibrary.org/developers/api)
- [NYT Books API](https://developer.nytimes.com/docs/books-product/1/overview)
- [Parâmetros do MySQL Connector/Python](https://dev.mysql.com/doc/connector-python/en/connector-python-api-mysqlcursor-execute.html)
- [React](https://react.dev/) e [Flask](https://flask.palletsprojects.com/)

O grupo deve compreender e revisar o funcionamento e registrar o apoio de IA na declaração da Parte 4, preservando as declarações anteriores. A elaboração do modelo conceitual e a redação acadêmica do relatório continuam a cargo do grupo.
