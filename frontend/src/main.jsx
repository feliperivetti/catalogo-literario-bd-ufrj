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
const dateLabel = (x) =>
  x
    ? new Date(x.slice(0, 10) + "T12:00:00").toLocaleDateString("pt-BR")
    : "Não informada";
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
      setState({ data: null, loading: false, error: null });
      return;
    }
    const control = new AbortController();
    setState({ data: null, loading: true, error: null });
    fetch(path, { signal: control.signal })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok)
          throw new Error(d.error || "Não foi possível carregar os dados.");
        return d;
      })
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((e) => {
        if (e.name !== "AbortError")
          setState({ data: null, loading: false, error: e.message });
      });
    return () => control.abort();
  }, [path, version]);
  return { ...state, retry: () => setVersion((v) => v + 1) };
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
      <span className="card-link">Conhecer o livro</span>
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
          <span className="academic">
            Literatura, dados e descobertas<span>UFRJ · Banco de Dados I</span>
          </span>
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
            <p>Um catálogo para explorar. Uma leitura para descobrir.</p>
          </div>
          <div>
            <strong>Fontes que dão vida ao catálogo</strong>
            <p>Open Library · The New York Times Books API</p>
            <small>
              Projeto acadêmico · UFRJ · ICP489 · 2026.2
              <br />
              Os dados representam uma amostra das fontes.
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
            <span className="eyebrow">
              <span className="tiny-line" />
              UM CATÁLOGO, MUITAS DESCOBERTAS
            </span>
            <h1>
              Sua próxima leitura,
              <br />
              <em>entre as linhas.</em>
            </h1>
            <p>
              Explore histórias, encontre novos autores e descubra os livros que
              chegaram às listas de mais vendidos.
            </p>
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
            <div className="art-quote">
              Cada livro abre
              <br />
              uma nova perspectiva.
            </div>
            {state.data?.items?.slice(0, 3).map((b, i) => (
              <div className={"hero-book hb-" + i} key={b.id_livro}>
                <Cover book={b} />
              </div>
            ))}
            <span className="art-bottom">HISTÓRIAS QUE SE CONECTAM</span>
          </div>
        </div>
      </section>
      <div className="container">
        <div className="stats-strip">
          {[
            ["livros", "Obras para explorar", BookOpen],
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
              <span className="eyebrow dark">SUA ESTANTE COMEÇA AQUI</span>
              <h2>Encontre uma nova história</h2>
            </div>
            <span className="section-note">
              <Globe size={15} />
              Literatura de diferentes lugares
            </span>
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
                      ? "Qual assunto desperta sua curiosidade?"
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
            <strong>Um recorte do universo literário</strong>
            <p>
              Este catálogo reúne uma amostra real da Open Library e das listas
              do NYT. Os filtros exploram os dados cadastrados, e novas obras
              podem ampliar a coleção.
            </p>
          </div>
          <span>LEIA. EXPLORE. DESCUBRA.</span>
        </aside>
      </div>
    </>
  );
}

function Rankings() {
  const [params, setParams] = useSearchParams();
  const options = useApi("/api/opcoes");
  const category =
    params.get("categoria") || options.data?.categorias?.[0] || "";
  const publications =
    options.data?.publicacoes?.filter((p) => p.nome_lista === category) || [];
  const selected = params.get("data") || publications[0]?.data_publicacao || "";
  const state = useApi(
    category && selected
      ? "/api/rankings?" +
          new URLSearchParams({ categoria: category, data: selected })
      : null,
  );
  return (
    <div className="container page">
      <div className="page-intro">
        <span className="eyebrow dark">HISTÓRIAS EM DESTAQUE</span>
        <h1>Nas listas de mais vendidos</h1>
        <p>
          Explore os livros que marcaram presença nas publicações do The New
          York Times.
        </p>
      </div>
      <div className="ranking-filters">
        <label>
          Categoria
          <select
            value={category}
            onChange={(e) => setParams({ categoria: e.target.value })}
          >
            {options.data?.categorias?.map((c) => (
              <option value={c} key={c}>
                {categoria(c)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Publicação
          <select
            value={selected}
            onChange={(e) =>
              setParams({ categoria: category, data: e.target.value })
            }
          >
            {publications.map((p) => (
              <option key={p.data_publicacao} value={p.data_publicacao}>
                {dateLabel(p.data_publicacao)}
              </option>
            ))}
          </select>
        </label>
        <div className="source-label">
          THE NEW YORK TIMES<small>BEST SELLERS</small>
        </div>
      </div>
      <div className="sampling-note">
        <AlertCircle size={17} />
        <span>
          Participantes disponíveis na nossa amostra. As posições são originais;
          lacunas não significam erro no ranking.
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
        <DataState state={state}>
          {(data) => (
            <>
              <div className="result-heading">
                <span>{data.total} livros nesta publicação</span>
                {data.items[0] && (
                  <span>
                    Vendas de referência: {dateLabel(data.items[0].data_vendas)}
                  </span>
                )}
              </div>
              <div className="ranking-list">
                {data.items.length ? (
                  data.items.map((b) => (
                    <Link
                      key={b.id_livro}
                      className="ranking-row"
                      to={bookUrl(b.id_livro)}
                    >
                      <span className="position">
                        {String(b.posicao).padStart(2, "0")}
                      </span>
                      <Cover book={b} small />
                      <div className="ranking-book">
                        <h2>{b.titulo}</h2>
                        <p>{b.autores || "Autoria não informada"}</p>
                      </div>
                      {b.avaliacao_media != null && (
                        <span className="rank-rating">
                          <Star size={15} />
                          {score(b.avaliacao_media)}
                        </span>
                      )}
                      <span className="row-link">Ver livro</span>
                    </Link>
                  ))
                ) : (
                  <Notice title="Sem participantes disponíveis">
                    Não há livros associados a essa publicação na amostra.
                  </Notice>
                )}
              </div>
            </>
          )}
        </DataState>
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
        <span className="eyebrow dark">POR TRÁS DE CADA HISTÓRIA</span>
        <h1>Encontre sua próxima voz favorita</h1>
        <p>Conheça os autores e as obras disponíveis nesta coleção.</p>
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
                              : "Sem obras nesta amostra"}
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
                              Este autor está cadastrado, mas ainda não possui
                              obras associadas nesta amostra.
                            </p>
                          )
                        }
                      </DataState>
                    </>
                  ) : (
                    <>
                      <Users size={34} />
                      <h2>Uma história começa com quem a escreve.</h2>
                      <p>Selecione um autor para explorar seus livros.</p>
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
                  <span className="eyebrow dark">
                    UMA OBRA, MUITAS POSSIBILIDADES
                  </span>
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
                        <small>{b.qtd_avaliacoes} avaliações</small>
                      </span>
                    ) : (
                      <span className="muted">Avaliação não disponível</span>
                    )}
                    <span>
                      <BookMarked size={18} />
                      <strong>{data.edicoes.length}</strong>
                      <small>
                        {data.edicoes.length === 1
                          ? "edição nesta amostra"
                          : "edições nesta amostra"}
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
                      Primeira publicação informada na fonte:{" "}
                      {b.data_primeira_publicacao}
                    </p>
                  )}
                  <div className="subject-tags">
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
                    <span className="eyebrow dark">
                      A MESMA HISTÓRIA, OUTROS FORMATOS
                    </span>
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
                            <td>{e.data_publicacao || "Não informada"}</td>
                            <td>{e.qtd_paginas ?? "Não informado"}</td>
                            <td className="isbn">{e.isbn}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <Notice title="Nenhuma edição cadastrada">
                    Ainda não há edições desta obra na amostra.
                  </Notice>
                )}
              </section>
              <section className="related-section">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow dark">CONTINUE A DESCOBERTA</span>
                    <h2>Outros livros destes autores</h2>
                  </div>
                </div>
                <DataState state={related} cards>
                  {(r) => (
                    <Grid
                      items={r.items}
                      empty="Ainda não há outras obras dos mesmos autores cadastradas nesta amostra."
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
