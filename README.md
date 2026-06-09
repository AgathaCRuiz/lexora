# 🧠 Lexora

**Aprenda com inteligência.** Plataforma de estudos com flashcards, repetição espaçada (FSRS) e IA generativa.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.136-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python)](https://www.python.org/)
[![Groq](https://img.shields.io/badge/AI-Groq%20Llama%203.3-orange)](https://groq.com/)

---

## ✨ Funcionalidades

- 📚 **Decks e flashcards** — Crie, organize e estude com cartões personalizados
- 🧠 **Algoritmo FSRS** — Repetição espaçada de última geração (substitui o SM-2 do Anki)
- 🤖 **Tutor IA** — Chat com inteligência artificial contextualizado aos seus decks
- ✨ **Geração automática** — Crie flashcards a partir de texto ou upload de PDF
- 📊 **Analytics** — Dashboard com estatísticas de estudo, streaks e gráficos
- 🔐 **Autenticação JWT** — Login seguro com Argon2 + access/refresh tokens
- 🎨 **Design moderno** — Interface limpa e responsiva com Tailwind CSS

---

## 🏗️ Arquitetura

```
lexora/
├── src/                    # Frontend Next.js 16 (App Router)
│   ├── app/                # Rotas (login, dashboard, decks, estudo, tutor...)
│   ├── components/         # Componentes reutilizáveis
│   ├── lib/                # API client, stores (Zustand), hooks, utilitários
│   ├── config/             # Rotas e configuração do site
│   └── types/              # Tipos TypeScript do domínio
│
├── apps/api/               # Backend FastAPI (Python 3.13)
│   ├── app/
│   │   ├── api/v1/         # Routers (auth, decks, study, analytics, ai)
│   │   ├── core/           # Config, database, security (JWT, Argon2)
│   │   ├── models/         # SQLAlchemy ORM (PostgreSQL)
│   │   ├── schemas/        # Pydantic v2 (validação/serialização)
│   │   └── services/       # Lógica de negócio (auth, decks, FSRS, IA)
│   └── requirements.txt
│
├── public/                 # Assets estáticos
├── .env.example            # Variáveis de ambiente (frontend)
├── .gitignore
└── package.json
```

### Stack

| Camada | Tecnologia |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Backend | FastAPI, SQLAlchemy 2 (async), Pydantic v2 |
| Banco de dados | PostgreSQL (via Supabase ou local) |
| IA | Groq API — Llama 3.3 70B (OpenAI-compatible) |
| Estado | Zustand (auth), React Query (dados do servidor) |
| Algoritmo | FSRS v5 — Free Spaced Repetition Scheduler |
| Segurança | Argon2 (senhas), JWT (access + refresh tokens) |

---

## 🚀 Rodando localmente

### Pré-requisitos

- **Node.js** 20+
- **Python** 3.13+
- **PostgreSQL** 15+ (local ou [Supabase](https://supabase.com/))

### 1. Clone o repositório

```bash
git clone https://github.com/seu-usuario/lexora.git
cd lexora
```

### 2. Configure as variáveis de ambiente

```bash
# Frontend
cp .env.example .env

# Backend
cp apps/api/.env.example apps/api/.env
# Edite apps/api/.env com suas credenciais (database, GROQ_API_KEY, SECRET_KEY)
```

### 3. Backend

```bash
cd apps/api

# Crie o ambiente virtual
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Instale as dependências
pip install -r requirements.txt

# Inicie o servidor
uvicorn app.main:app --reload --port 8000
```

A API estará disponível em **http://localhost:8000**
- Swagger UI: http://localhost:8000/docs
- Health check: http://localhost:8000/health

### 4. Frontend

```bash
# Na raiz do projeto
npm install
npm run dev
```

O app estará disponível em **http://localhost:3000**

### 5. Crie sua conta

Acesse http://localhost:3000/register, crie uma conta e comece a estudar!

---

## 🔑 API Keys necessárias

### Groq (IA)

1. Crie uma conta em [console.groq.com](https://console.groq.com/)
2. Gere uma API key em **API Keys**
3. Adicione no `apps/api/.env`: `GROQ_API_KEY=gsk_...`

O modelo gratuito (`llama-3.3-70b-versatile`) tem limites generosos para uso pessoal.

### PostgreSQL

Você pode usar:
- **Local**: instale o PostgreSQL 15+ e configure `DATABASE_URL` no `.env`
- **[Supabase](https://supabase.com/)** (gratuito): crie um projeto e copie a connection string

---

## 📡 API Endpoints

### Auth
| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/api/v1/auth/register` | Criar conta |
| `POST` | `/api/v1/auth/login` | Login (retorna tokens) |
| `POST` | `/api/v1/auth/refresh` | Renovar access token |
| `GET` | `/api/v1/auth/me` | Dados do usuário logado |

### Decks
| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/v1/decks` | Listar meus decks |
| `POST` | `/api/v1/decks` | Criar deck |
| `GET` | `/api/v1/decks/{id}` | Detalhes do deck |
| `PATCH` | `/api/v1/decks/{id}` | Atualizar deck |
| `DELETE` | `/api/v1/decks/{id}` | Excluir deck |
| `GET` | `/api/v1/decks/{id}/cards` | Listar cards do deck |
| `GET` | `/api/v1/decks/{id}/due` | Cards pendentes para revisão |

### Study
| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/api/v1/study/review` | Registrar revisão de card |
| `POST` | `/api/v1/study/session` | Submeter sessão de estudo |

### AI
| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/api/v1/ai/generate/text` | Gerar flashcards a partir de texto |
| `POST` | `/api/v1/ai/generate/pdf` | Upload de PDF e geração de cards |

---

## 📝 Licença

MIT
