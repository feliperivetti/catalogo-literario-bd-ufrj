import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Link,
  useSearchParams,
  useLocation,
} from "react-router-dom";
import {
  BookOpen,
  Search,
  SlidersHorizontal,
  Star,
  Users,
  Library,
  ListOrdered,
  X,
  ChevronLeft,
  ChevronDown,
  Globe,
  AlertCircle,
  RefreshCw,
  Menu,
  BookMarked,
} from "lucide-react";
import { dateLabel } from "./date.js";
import { rankingSelection, coverageLabel } from "./rankings.js";
import "./style.css";

const idioma = (x) =>
  ({
    por: "Português",
    eng: "Inglês",
    fre: "Francês",
    fra: "Francês",
    spa: "Espanhol",
    ger: "Alemão",
    deu: "Alemão",
    ita: "Italiano",
    tur: "Turco",
    dan: "Dinamarquês",
    dut: "Holandês",
    rus: "Russo",
    pol: "Polonês",
    kor: "Coreano",
    jpn: "Japonês",
    chi: "Chinês",
    swe: "Sueco",
    nor: "Norueguês",
    fin: "Finlandês",
    lat: "Latim",
  })[x] ||
  x ||
  "Não informado";
const categoria = (x) =>
  ({
    "hardcover-fiction": "Ficção · capa dura",
    "hardcover-nonfiction": "Não ficção · capa dura",
  })[x] || x;
const score = (x) =>
  x == null
    ? null
    : Number(x).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
const bookUrl = (id) => "/livro?id=" + encodeURIComponent(id);

function useApi(path) {
  const [state, setState] = useState({
    data: null,
    loading: true,
    error: null,
  });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!path) {
      setState({ path, data: null, loading: false, error: null });
      return;
    }
    const control = new AbortController();
    setState({ path, data: null, loading: true, error: null });
    fetch(path, { signal: control.signal })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok)
          throw new Error(d.error || "Não foi possível carregar os dados.");
        return d;
      })
      .then((data) => {
        if (!control.signal.aborted)
          setState({ path, data, loading: false, error: null });
      })
      .catch((e) => {
        if (e.name !== "AbortError")
          setState({ path, data: null, loading: false, error: e.message });
      });
    return () => control.abort();
  }, [path, version]);
  return {
    ...(state.path === path
      ? state
      : { data: null, loading: Boolean(path), error: null }),
    retry: () => setVersion((v) => v + 1),
  };
}

function Notice({ title, children, retry }) {
  return (
    <div className="notice">
      <AlertCircle size={26} />
      <h3>{title}</h3>
      <p>{children}</p>
      {retry && (
        <button className="button secondary" onClick={retry}>
          <RefreshCw size={16} />
          Tentar novamente
        </button>
      )}
    </div>
  );
}
function Loading({ cards = false }) {
  return cards ? (
    <div className="book-grid" aria-label="Carregando livros" aria-busy="true">
      {Array.from({ length: 8 }, (_, i) => (
        <div className="skeleton" key={i} />
      ))}
    </div>
  ) : (
    <div className="loading" role="status">
      <span />
      Buscando no catálogo…
    </div>
  );
}
function DataState({ state, children, cards = false }) {
  if (state.loading) return <Loading cards={cards} />;
  if (state.error)
    return (
      <Notice title="O catálogo está indisponível" retry={state.retry}>
        {state.error}
      </Notice>
    );
  // Consultas dependentes podem estar aguardando os filtros iniciais.
  if (state.data == null) return <Loading cards={cards} />;
  return children(state.data);
}

function Cover({ book, small = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [book.id_livro, book.capa]);
  const n =
    [...(book.id_livro || book.titulo || "")].reduce(
      (a, c) => a + c.charCodeAt(0),
      0,
    ) % 6;
  return (
    <div className={`cover tone-${n} ${small ? "small" : ""}`}>
      {book.capa && !failed ? (
        <img
          src={book.capa}
          alt={"Capa de " + book.titulo}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="type-cover" aria-label="Capa não disponível">
          <span className="cover-rule" />
          <BookOpen size={small ? 14 : 24} />
          <strong>{book.titulo}</strong>
          {!small && <span>{book.autores || "Obra do catálogo"}</span>}
          <span className="cover-rule" />
        </div>
      )}
    </div>
  );
}
function BookCard({ book }) {
  return (
    <Link to={bookUrl(book.id_livro)} className="book-card">
      <div className="cover-frame">
        <Cover book={book} />
        {book.avaliacao_media != null && Number(book.qtd_avaliacoes) > 0 && (
          <span className="rating">
            <Star size={13} fill="currentColor" />
            {score(book.avaliacao_media)}
          </span>
        )}
      </div>
      <h3>{book.titulo}</h3>
      <p>{book.autores || "Autoria não informada"}</p>
    </Link>
  );
}
function Grid({
  items,
  empty = "Experimente outro assunto, título ou idioma.",
}) {
  return items.length ? (
    <div className="book-grid">
      {items.map((b) => (
        <BookCard key={b.id_livro} book={b} />
      ))}
    </div>
  ) : (
    <Notice title="Nenhum livro encontrado">{empty}</Notice>
  );
}

function Layout() {
  const [menu, setMenu] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <>
      <a className="skip" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="header">
        <div className="header-inner">
          <Link className="brand" to="/">
            <span className="brand-icon">
              <BookOpen size={23} />
            </span>
            <span>
              entre<span className="brand-italic">linhas</span>
              <small>CATÁLOGO LITERÁRIO</small>
            </span>
          </Link>
          <button
            className="menu-toggle"
            aria-label="Abrir navegação"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <Menu />
          </button>
          <nav className={menu ? "open" : ""} aria-label="Principal">
            <NavLink to="/" end>
              <Library size={17} />
              Explorar
            </NavLink>
            <NavLink to="/rankings">
              <ListOrdered size={17} />
              Rankings
            </NavLink>
            <NavLink to="/autores">
              <Users size={17} />
              Autores
            </NavLink>
          </nav>
          <span className="academic">UFRJ · Banco de Dados I</span>
        </div>
      </header>
      <main id="conteudo">
        <Routes>
          <Route path="/" element={<Catalog />} />
          <Route path="/rankings" element={<Rankings />} />
          <Route path="/autores" element={<Authors />} />
          <Route path="/livro" element={<Detail />} />
          <Route
            path="*"
            element={
              <div className="container page">
                <Notice title="Página não encontrada">
                  <Link to="/">Voltar ao catálogo</Link>
                </Notice>
              </div>
            }
          />
        </Routes>
      </main>
      <footer>
        <div className="container footer-inner">
          <div>
            <Link className="footer-brand" to="/">
              entrelinhas
            </Link>
          </div>
          <div>
            <strong>Fontes de dados</strong>
            <p className="footer-sources">
              <a
                href="https://openlibrary.org/developers/api"
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Library
                <span className="sr-only"> (abre em nova aba)</span>
              </a>
              {" · "}
              <a
                href="https://developer.nytimes.com/docs/books-product/1/overview"
                target="_blank"
                rel="noopener noreferrer"
              >
                The New York Times Books API
                <span className="sr-only"> (abre em nova aba)</span>
              </a>
            </p>
            <small>
              Projeto acadêmico · UFRJ · ICP489 · 2026.2
              <br />O catálogo contém uma amostra das fontes; as quantidades se
              referem aos dados cadastrados.
            </small>
          </div>
        </div>
      </footer>
    </>
  );
}

function Catalog() {
  const [params, setParams] = useSearchParams();
  const mode = params.get("modo") || "todos";
  const term = params.get("termo") || "";
  const lang = params.get("idioma") || "";
  const [input, setInput] = useState(term);
  useEffect(() => setInput(term), [term]);
  const options = useApi("/api/opcoes");
  const summary = useApi("/api/resumo");
  const state = useApi(
    "/api/livros?" +
      new URLSearchParams({ modo: mode, termo: term, idioma: lang }),
  );
  const update = (patch) => {
    const next = { modo: mode, termo: term, idioma: lang, ...patch };
    Object.keys(next).forEach((k) => {
      if (!next[k]) delete next[k];
    });
    setParams(next);
  };
  const tabs = [
    ["todos", "Todos os livros"],
    ["assunto", "Por assunto"],
    ["idioma", "Por idioma"],
    ["avaliados", "Acima da média"],
  ];
  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <h1>Catálogo literário</h1>
            <p>Consulte livros, autores e listas de mais vendidos.</p>
            <div className="hero-links">
              <a className="button light" href="#catalogo">
                <Search size={17} />
                Explorar o catálogo
              </a>
              <Link className="hero-text-link" to="/rankings">
                Conhecer os rankings
              </Link>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <span className="art-circle" />
            {state.data?.items?.slice(0, 3).map((b, i) => (
              <div className={"hero-book hb-" + i} key={b.id_livro}>
                <Cover book={b} />
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="container">
        <div className="stats-strip">
          {[
            ["livros", "Livros no catálogo", BookOpen],
            ["autores", "Autores no catálogo", Users],
            ["edicoes", "Edições cadastradas", BookMarked],
            ["listas", "Listas de best-sellers", ListOrdered],
          ].map(([key, label, Icon]) => (
            <div key={key}>
              <span className="stat-icon">
                <Icon size={21} />
              </span>
              <span>
                <strong>{summary.data?.[key] ?? "—"}</strong>
                <small>{label}</small>
              </span>
            </div>
          ))}
        </div>
        <section className="catalog-section" id="catalogo">
          <div className="section-heading">
            <div>
              <h2>Livros</h2>
            </div>
          </div>
          <div className="tabs" role="group" aria-label="Forma de explorar">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                className={mode === key ? "selected" : ""}
                aria-pressed={mode === key}
                onClick={() =>
                  update({
                    modo: key,
                    termo: "",
                    idioma:
                      key === "idioma"
                        ? options.data?.idiomas?.includes("por")
                          ? "por"
                          : options.data?.idiomas?.[0] || ""
                        : "",
                  })
                }
              >
                {key === "avaliados" && <Star size={15} />} {label}
              </button>
            ))}
          </div>
          <div className="filter-bar">
            {mode === "todos" || mode === "assunto" ? (
              <form
                className="search-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  update({ termo: input });
                }}
              >
                <Search size={20} />
                <input
                  aria-label={
                    mode === "assunto"
                      ? "Pesquisar assunto"
                      : "Pesquisar título"
                  }
                  placeholder={
                    mode === "assunto"
                      ? "Busque um assunto…"
                      : "Busque um livro pelo título…"
                  }
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={150}
                />
                {input && (
                  <button
                    type="button"
                    className="clear"
                    aria-label="Limpar pesquisa"
                    onClick={() => {
                      setInput("");
                      update({ termo: "" });
                    }}
                  >
                    <X size={17} />
                  </button>
                )}
                <button className="button" type="submit">
                  Buscar
                </button>
              </form>
            ) : mode === "idioma" ? (
              <label className="select-control">
                <Globe size={19} />
                <span>Idioma de leitura</span>
                <select
                  value={lang}
                  onChange={(e) => update({ idioma: e.target.value })}
                  aria-label="Idioma de leitura"
                >
                  <option value="">Selecione um idioma</option>
                  {options.data?.idiomas?.map((x) => (
                    <option key={x} value={x}>
                      {idioma(x)}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} />
              </label>
            ) : (
              <div className="filter-explanation">
                <Star size={18} />
                <span>
                  Notas acima da média das obras avaliadas do catálogo. Apenas
                  livros com avaliações conhecidas.
                </span>
              </div>
            )}
          </div>
          {mode === "assunto" && !term && (
            <div className="suggestions">
              <span>Comece por um tema</span>
              {["fiction", "fantasy", "mystery", "history", "romance"].map(
                (t) => (
                  <button onClick={() => update({ termo: t })} key={t}>
                    {t}
                  </button>
                ),
              )}
            </div>
          )}
          <div className="result-heading">
            <span>
              {state.loading
                ? "Carregando coleção…"
                : state.error
                  ? "Coleção"
                  : `${state.data?.total || 0} ${(state.data?.total || 0) === 1 ? "livro encontrado" : "livros encontrados"}`}
              {term && (
                <>
                  {" "}
                  para <strong>“{term}”</strong>
                </>
              )}
            </span>
            <span>
              <SlidersHorizontal size={14} />
              {mode === "avaliados" ? "Maior avaliação" : "Ordem alfabética"}
            </span>
          </div>
          <DataState state={state} cards>
            {(data) => <Grid items={data.items} />}
          </DataState>
        </section>
        <aside className="collection-note">
          <BookOpen size={25} />
          <div>
            <strong>Sobre os dados</strong>
            <p>
              Este catálogo reúne uma amostra da Open Library e das listas do
              NYT. Os filtros consultam os dados cadastrados.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}

function Rankings() {
  const [params, setParams] = useSearchParams();
  const options = useApi("/api/opcoes");
  const { category, publications, publication, date, year, years } =
    rankingSelection(options.data, params.get("categoria"), params.get("data"));
  const state = useApi(
    category && date
      ? "/api/rankings?" +
          new URLSearchParams({ categoria: category, data: date })
      : null,
  );
  const chooseCategory = (value) => {
    const next = rankingSelection(options.data, value, date);
    setParams({ categoria: next.category, data: next.date });
  };
  const chooseDate = (value) => setParams({ categoria: category, data: value });
  const shortCategory = (value) =>
    value === "hardcover-fiction"
      ? "Ficção"
      : value === "hardcover-nonfiction"
        ? "Não ficção"
        : categoria(value);
  const shortDate = (value) =>
    new Date(value + "T12:00:00Z").toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      timeZone: "UTC",
    });
  return (
    <div className="container page rankings-page">
      <div className="page-intro ranking-intro">
        <div>
          <h1>Nas listas de mais vendidos</h1>
          <p>
            Explore os livros que entraram nas listas do The New York Times.
          </p>
        </div>
        <span className="nyt-source">
          The New York Times<small>Best Sellers · capa dura</small>
        </span>
      </div>
      {options.error ? (
        <Notice
          title="Não foi possível carregar as publicações"
          retry={options.retry}
        >
          {options.error}
        </Notice>
      ) : options.loading ? (
        <Loading />
      ) : !category ? (
        <Notice title="Ainda não há listas cadastradas">
          As publicações aparecerão aqui quando houver dados no banco.
        </Notice>
      ) : (
        <>
          <div className="ranking-controls">
            <fieldset className="ranking-categories">
              <legend>O que você quer ler?</legend>
              <div className="category-choices">
                {options.data.categorias.map((c) => (
                  <button
                    type="button"
                    key={c}
                    aria-pressed={category === c}
                    className="category-choice"
                    onClick={() => chooseCategory(c)}
                  >
                    {c === "hardcover-fiction" ? (
                      <BookOpen size={22} />
                    ) : (
                      <Library size={22} />
                    )}
                    <span>
                      <strong>{shortCategory(c)}</strong>
                      <small>
                        {c === "hardcover-fiction"
                          ? "Romances, contos e outras histórias"
                          : c === "hardcover-nonfiction"
                            ? "Biografias, história e ideias"
                            : "Livros em capa dura"}
                      </small>
                    </span>
                    <span className="choice-dot" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="publication-picker">
              <div className="publication-picker-heading">
                <h2>Data da lista</h2>
                <fieldset className="ranking-years">
                  <legend className="sr-only">Ano da publicação</legend>
                  {years.map((y) => (
                    <button
                      type="button"
                      key={y}
                      aria-pressed={year === y}
                      onClick={() =>
                        chooseDate(
                          publications.find((p) =>
                            p.data_publicacao.startsWith(y),
                          ).data_publicacao,
                        )
                      }
                    >
                      {y}
                    </button>
                  ))}
                </fieldset>
              </div>
              <div
                className="publication-dates"
                role="group"
                aria-label={`Publicações de ${year}`}
              >
                {publications
                  .filter((p) => p.data_publicacao.startsWith(year))
                  .map((p) => (
                    <button
                      type="button"
                      key={p.data_publicacao}
                      aria-pressed={date === p.data_publicacao}
                      className="publication-date"
                      onClick={() => chooseDate(p.data_publicacao)}
                    >
                      <strong>{shortDate(p.data_publicacao)}</strong>
                      <small>
                        {coverageLabel(p)}
                        {p.participantes != null && p.total_fonte != null
                          ? " livros"
                          : ""}
                      </small>
                    </button>
                  ))}
              </div>
            </div>
          </div>
          <DataState state={state}>
            {(data) => {
              const current = data.publicacao || publication;
              const expected = current?.total_fonte;
              const complete = expected != null && data.total === expected;
              return (
                <section
                  className="ranking-results"
                  aria-label="Livros da lista"
                >
                  <div className="ranking-results-heading">
                    <div>
                      <p className="ranking-edition">
                        {shortCategory(category)} · {dateLabel(date)}
                      </p>
                      <h2>
                        {data.total}{" "}
                        {data.total === 1
                          ? "livro no catálogo"
                          : "livros no catálogo"}
                      </h2>
                      {current?.data_vendas && (
                        <p className="ranking-sales">
                          Vendas de referência: {dateLabel(current.data_vendas)}
                        </p>
                      )}
                    </div>
                    <span
                      className={`coverage-badge ${complete ? "is-complete" : ""}`}
                    >
                      {complete
                        ? "Lista completa"
                        : expected == null
                          ? "Participantes disponíveis"
                          : `${data.total} de ${expected} participantes`}
                    </span>
                  </div>
                  {!complete && (
                    <p className="ranking-coverage-note">
                      <AlertCircle size={17} />
                      <span>
                        {expected == null
                          ? "Mostramos os livros desta lista disponíveis no catálogo."
                          : "Alguns participantes ainda não estão no catálogo."}{" "}
                        As posições originais do NYT são preservadas.
                      </span>
                    </p>
                  )}
                  <div className="ranking-list">
                    {data.items.length ? (
                      data.items.map((b) => (
                        <Link
                          key={b.id_livro}
                          className={`ranking-row ${b.posicao <= 3 ? "rank-leader" : ""}`}
                          to={bookUrl(b.id_livro)}
                        >
                          <span
                            className="position"
                            aria-label={`${b.posicao}º lugar`}
                          >
                            <small>POSIÇÃO</small>
                            {String(b.posicao).padStart(2, "0")}
                          </span>
                          <Cover book={b} small />
                          <div className="ranking-book">
                            <h3>{b.titulo}</h3>
                            <p>{b.autores || "Autoria não informada"}</p>
                          </div>
                          {b.avaliacao_media != null &&
                            b.qtd_avaliacoes > 0 && (
                              <span
                                className="rank-rating"
                                aria-label={`Avaliação ${score(b.avaliacao_media)} de 5`}
                              >
                                <Star size={15} />
                                {score(b.avaliacao_media)}
                                <small>Open Library</small>
                              </span>
                            )}
                          <span className="row-link">Ver livro</span>
                        </Link>
                      ))
                    ) : (
                      <Notice title="Sem participantes disponíveis">
                        Escolha outra data para explorar os livros já
                        disponíveis no catálogo.
                      </Notice>
                    )}
                  </div>
                  <p className="ranking-source-note">
                    Classificação: NYT Books. Informações das obras: Open
                    Library.
                  </p>
                </section>
              );
            }}
          </DataState>
        </>
      )}
    </div>
  );
}

function Authors() {
  const state = useApi("/api/autores");
  const [params, setParams] = useSearchParams();
  const chosen = params.get("id") || "";
  const [search, setSearch] = useState("");
  const [only, setOnly] = useState(false);
  const books = useApi(
    chosen ? "/api/autor/livros?" + new URLSearchParams({ id: chosen }) : null,
  );
  const selected = state.data?.items?.find((a) => a.id_autor === chosen);
  return (
    <div className="container page">
      <div className="page-intro">
        <h1>Autores</h1>
        <p>Autores e obras disponíveis no catálogo.</p>
      </div>
      <DataState state={state}>
        {(data) => {
          const filtered = data.items.filter(
            (a) =>
              a.nome.toLocaleLowerCase().includes(search.toLocaleLowerCase()) &&
              (!only || a.qtd_livros > 0),
          );
          return (
            <>
              <div className="author-summary">
                <div>
                  <strong>{data.items.length}</strong>
                  <span>autores no catálogo</span>
                </div>
                <div>
                  <strong>
                    {data.items.filter((a) => a.qtd_livros > 0).length}
                  </strong>
                  <span>com obras associadas</span>
                </div>
                <p>
                  As quantidades representam apenas os livros cadastrados, não a
                  produção completa dos autores.
                </p>
              </div>
              <div
                className={
                  "authors-layout" + (selected ? " has-selection" : "")
                }
              >
                <section>
                  <div className="author-tools">
                    <label className="inline-search">
                      <Search size={18} />
                      <input
                        aria-label="Buscar autor"
                        placeholder="Busque um autor…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </label>
                    <label className="checkbox">
                      <input
                        type="checkbox"
                        checked={only}
                        onChange={(e) => setOnly(e.target.checked)}
                      />
                      Somente com obras
                    </label>
                  </div>
                  <div className="author-list">
                    {filtered.map((a, i) => (
                      <button
                        key={a.id_autor}
                        aria-pressed={chosen === a.id_autor}
                        className={`author-row ${chosen === a.id_autor ? "chosen" : ""}`}
                        onClick={() => setParams({ id: a.id_autor })}
                      >
                        <span className={"initial initial-" + (i % 4)}>
                          {a.nome
                            .split(" ")
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((n) => n[0])
                            .join("")}
                        </span>
                        <span className="author-name">
                          <strong>{a.nome}</strong>
                          <small>
                            {a.qtd_livros
                              ? `${a.qtd_livros} ${a.qtd_livros === 1 ? "obra disponível" : "obras disponíveis"}`
                              : "Sem obras cadastradas"}
                          </small>
                        </span>
                        <span className="count-badge">{a.qtd_livros}</span>
                      </button>
                    ))}
                  </div>
                  {!filtered.length && (
                    <Notice title="Nenhum autor encontrado">
                      Experimente outro nome ou desative o filtro.
                    </Notice>
                  )}
                </section>
                <aside className="author-aside">
                  {selected ? (
                    <>
                      <span className="eyebrow dark">OBRAS NO CATÁLOGO</span>
                      <h2>{selected.nome}</h2>
                      <DataState state={books}>
                        {(b) =>
                          b.items.length ? (
                            <div className="mini-books">
                              {b.items.map((item) => (
                                <Link
                                  key={item.id_livro}
                                  to={bookUrl(item.id_livro)}
                                >
                                  <Cover book={item} small />
                                  <span>{item.titulo}</span>
                                </Link>
                              ))}
                            </div>
                          ) : (
                            <p className="muted">
                              Nenhuma obra cadastrada para este autor.
                            </p>
                          )
                        }
                      </DataState>
                    </>
                  ) : (
                    <>
                      <Users size={34} />
                      <p>Selecione um autor para ver seus livros.</p>
                      <div className="author-chart">
                        <strong>Mais obras na coleção</strong>
                        {data.items.slice(0, 5).map((a) => (
                          <div key={a.id_autor}>
                            <span>{a.nome}</span>
                            <div>
                              <i
                                style={{
                                  width:
                                    (a.qtd_livros /
                                      Math.max(1, data.items[0].qtd_livros)) *
                                      100 +
                                    "%",
                                }}
                              />
                            </div>
                            <b>{a.qtd_livros}</b>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </aside>
              </div>
            </>
          );
        }}
      </DataState>
    </div>
  );
}

function Detail() {
  const [params] = useSearchParams();
  const id = params.get("id") || "";
  const state = useApi("/api/livro?" + new URLSearchParams({ id }));
  const related = useApi(
    "/api/livro/relacionados?" + new URLSearchParams({ id }),
  );
  return (
    <div className="container page">
      <Link className="back-link" to="/">
        <ChevronLeft size={17} />
        Voltar ao catálogo
      </Link>
      <DataState state={state}>
        {(data) => {
          const b = data.livro;
          return (
            <>
              <section className="detail-top">
                <div className="detail-cover">
                  <Cover book={b} />
                </div>
                <div className="detail-copy">
                  <h1>{b.titulo}</h1>
                  <div className="detail-authors">
                    {data.autores.length
                      ? data.autores.map((a, i) => (
                          <React.Fragment key={a.id_autor}>
                            {i > 0 && ", "}
                            <Link
                              to={
                                "/autores?id=" + encodeURIComponent(a.id_autor)
                              }
                            >
                              {a.nome}
                            </Link>
                          </React.Fragment>
                        ))
                      : "Autoria não informada"}
                  </div>
                  <div className="detail-metrics">
                    {b.avaliacao_media != null && b.qtd_avaliacoes > 0 ? (
                      <span>
                        <Star size={18} fill="currentColor" />
                        <strong>{score(b.avaliacao_media)}</strong>
                        <small>
                          {b.qtd_avaliacoes}{" "}
                          {b.qtd_avaliacoes === 1 ? "avaliação" : "avaliações"}
                        </small>
                      </span>
                    ) : (
                      <span className="muted">Avaliação não disponível</span>
                    )}
                    <span>
                      <BookMarked size={18} />
                      <strong>{data.edicoes.length}</strong>
                      <small>
                        {data.edicoes.length === 1 ? "edição" : "edições"}
                      </small>
                    </span>
                  </div>
                  <div className="description">
                    <h2>Sobre a obra</h2>
                    <p>
                      {b.descricao ||
                        "A fonte não disponibiliza uma descrição para esta obra."}
                    </p>
                  </div>
                  {b.data_primeira_publicacao && (
                    <p className="source-date">
                      Primeira publicação:{" "}
                      {dateLabel(b.data_primeira_publicacao)}
                    </p>
                  )}
                  <div className="subject-tags">
                    {!data.assuntos.length && (
                      <p className="source-date">
                        Assuntos não cadastrados para esta obra.
                      </p>
                    )}
                    {data.assuntos.map((a) => (
                      <Link
                        key={a.id_assunto}
                        to={
                          "/?" +
                          new URLSearchParams({
                            modo: "assunto",
                            termo: a.nome,
                          })
                        }
                      >
                        {a.nome}
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
              <section className="editions-section">
                <div className="section-heading">
                  <div>
                    <h2>Edições no catálogo</h2>
                  </div>
                </div>
                {data.edicoes.length ? (
                  <div className="table-scroll">
                    <table>
                      <caption className="sr-only">
                        Edições de {b.titulo}
                      </caption>
                      <thead>
                        <tr>
                          <th>Idioma</th>
                          <th>Editora</th>
                          <th>Publicação</th>
                          <th>Páginas</th>
                          <th>ISBN</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.edicoes.map((e) => (
                          <tr key={e.isbn}>
                            <td>
                              <span className="language-pill">
                                {idioma(e.idioma)}
                              </span>
                            </td>
                            <td>{e.editoras || "Não informada"}</td>
                            <td>{dateLabel(e.data_publicacao)}</td>
                            <td>{e.qtd_paginas ?? "Não informado"}</td>
                            <td className="isbn">{e.isbn}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <Notice title="Nenhuma edição cadastrada">
                    Nenhuma edição cadastrada para esta obra.
                  </Notice>
                )}
              </section>
              <section className="related-section">
                <div className="section-heading">
                  <div>
                    <h2>Outros livros destes autores</h2>
                  </div>
                </div>
                <DataState state={related} cards>
                  {(r) => (
                    <Grid
                      items={r.items}
                      empty="Nenhum outro livro destes autores cadastrado."
                    />
                  )}
                </DataState>
              </section>
            </>
          );
        }}
      </DataState>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Layout />
  </BrowserRouter>,
);
