# Entrelinhas

Trabalho de Banco de Dados I — UFRJ. Catálogo literário com React, Flask e MySQL.

## Rodar localmente

Requisitos: Python 3.10+, Node.js 20.19+ ou 22.12+ e MySQL 8.0.16+.

Com o MySQL ligado, importe pelo Workbench `database/estrutura.sql` e depois
`database/dados.sql`, em um banco novo. Para conferir a carga, execute
`database/validacao.sql`. Se já tiver o banco, use o nome dele na configuração.

Crie `backend/.env` com os dados da sua conexão:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=sua_senha
DB_NAME=livraria
```

Na pasta do projeto, instale as dependências e gere a interface:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
cd frontend
npm ci
npm run build
cd ..
.\.venv\Scripts\python.exe -m backend.app
```

Abra http://127.0.0.1:5000. Encerre com Ctrl+C.
Para alterar a interface, rode `npm run dev` em `frontend/` com o backend ligado
e acesse http://127.0.0.1:5173.
