"use strict";
const app = document.querySelector("#app"),
  modal = document.querySelector("#modal");
let authUser = null,
  csrf = "",
  checkingAuth = true,
  auditEvents = [];
function clearSession() {
  authUser = null;
  csrf = "";
  drawers = [];
  items = [];
  auditEvents = [];
  managedUsers = [];
  loans = [];
  movementsReady = false;
  pendingMovement = null;
  storage = "";
  if (modal.open) modal.close();
}
function loginView() {
  app.innerHTML = `<main class="login-box" style="min-height:100vh"><form id="login-form"><h1>Entrar no TMS</h1><p>Use sua conta para acessar os cadastros.</p><label class="field">Usuário<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="40"></label><label class="field">Senha<input name="password" type="password" autocomplete="current-password" required maxlength="128"></label><p id="login-error" class="error" role="alert">${esc(error)}</p><button class="button primary" type="submit">Entrar</button><p class="footnote">Primeiro acesso: solicite ao responsável a criação de uma conta local. Offline não permite entrar ou consultar cadastros.</p></form></main>`;
  document.querySelector("#login-form").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target,
      button = form.querySelector("button");
    button.disabled = true;
    try {
      error = "";
      const result = await api(
        "/auth/login",
        "POST",
        Object.fromEntries(new FormData(form)),
      );
      authUser = result.user;
      csrf = result.csrf;
      form.reset();
      await refresh();
    } catch (e) {
      if (form.isConnected)
        form.querySelector("#login-error").textContent = e.message;
    } finally {
      button.disabled = false;
    }
  };
}
async function startSession() {
  try {
    const result = await api("/auth/me");
    authUser = result.user;
    csrf = result.csrf;
  } catch (e) {
    error = e.message;
  } finally {
    checkingAuth = false;
  }
  if (authUser) await refresh();
  else render();
}
async function logout() {
  if (saving || loading) return;
  try {
    await api("/auth/logout", "POST", {});
    clearSession();
    render();
  } catch (e) {
    if (!authUser) render();
    else toast(e.message);
  }
}
function auditView() {
  const actions = {
      "auth.login": "Entrada no sistema",
      "auth.login_failed": "Tentativa de entrada recusada",
      "auth.logout": "Saída do sistema",
      "access.denied": "Alteração sem permissão recusada",
      "drawer.create": "Gaveta cadastrada",
      "drawer.update": "Gaveta atualizada",
      "item.create": "Item cadastrado",
      "user.create": "Conta criada",
      "user.password_reset_local": "Senha redefinida pelo terminal local",
      "user.role_changed": "Perfil de conta alterado",
      "user.activated": "Conta ativada",
      "user.deactivated": "Conta desativada",
      "loan.create": "Retirada registrada",
      "loan.return": "Devolução registrada",
    },
    resources = {
      auth: "Acesso",
      drawers: "Gaveta",
      items: "Item",
      users: "Conta",
      loans: "Empréstimo",
      returns: "Devolução",
    };
  return (
    head(
      "Histórico de atividades",
      "Últimos 100 eventos registrados; horários apresentados neste dispositivo.",
    ) +
    `<section class="panel">${auditEvents.length ? auditEvents.map((e) => `<article class="activity"><div><strong>${esc(actions[e.action] || e.action)}</strong><p>${esc(e.actor || "Sem usuário autenticado")} · ${esc(resources[e.resource] || e.resource)}${e.resourceId ? " #" + esc(e.resourceId) : ""}</p><time>${esc(new Date(e.createdAt).toLocaleString("pt-BR"))}</time></div></article>`).join("") : "<p>Nenhum evento registrado.</p>"}</section>`
  );
}
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const num = (n) => String(n).padStart(2, "0");
let drawers = [],
  items = [],
  storage = "",
  loading = false,
  error = "",
  saving = false,
  timer;
const nav = [
  ["dashboard", "▦", "Visão geral"],
  ["gavetas", "▤", "Gavetas"],
  ["estoque", "▧", "Estoque"],
  ["movimentacoes", "⇄", "Retirada e devolução"],
  ["historico", "◷", "Histórico"],
  ["usuarios", "♙", "Usuários"],
];
const badge = (t) =>
  `<span class="badge ${t === "Disponível" ? "green" : t === "Manutenção" ? "amber" : ""}">${esc(t)}</span>`;
const status = (d) => (d.status === "available" ? "Disponível" : "Manutenção");
const head = (t, d, a = "") =>
  `<div class="page-head"><div><h1>${t}</h1><p>${d}</p></div>${a}</div>`;
function toast(t) {
  const el = document.querySelector("#toast");
  el.textContent = t;
  el.style.display = "block";
  clearTimeout(timer);
  timer = setTimeout(() => (el.style.display = "none"), 6000);
}
async function api(route, method = "GET", body) {
  let r;
  try {
    r = await fetch("/api/v1" + route, {
      method,
      credentials: "same-origin",
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(csrf && method !== "GET" ? { "X-CSRF-Token": csrf } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw new Error(
      "Não foi possível acessar a API. Confira sua conexão e o backend.",
    );
  }
  let result;
  try {
    result = await r.json();
  } catch {
    throw new Error("Resposta inválida da API.");
  }
  if (r.status === 401 && route !== "/auth/login") {
    clearSession();
    render();
  }
  if (!r.ok)
    throw Object.assign(
      new Error(
        result.error?.message || "Não foi possível concluir a operação.",
      ),
      { status: r.status, code: result.error?.code },
    );
  return result.data;
}
async function refresh() {
  if (!authUser || loading || saving) return;
  loading = true;
  error = "";
  render();
  try {
    const h = await api("/health");
    const [d, i, a, l, u] = await Promise.all([
      api("/drawers"),
      api(h.movementsReady ? "/inventory" : "/items"),
      authUser.role === "admin" ? api("/audit") : Promise.resolve([]),
      h.movementsReady ? api("/loans") : Promise.resolve([]),
      authUser.role === "admin" ? api("/users") : Promise.resolve([]),
    ]);
    if (authUser) {
      storage = h.storage;
      drawers = d;
      items = i;
      auditEvents = a;
      loans = l;
      managedUsers = u;
      movementsReady = h.movementsReady;
    }
  } catch (e) {
    error = e.message;
    storage = "";
    drawers = [];
    items = [];
    loans = [];
    auditEvents = [];
    managedUsers = [];
  } finally {
    loading = false;
    render();
  }
}
function dashboard() {
  return (
    head(
      "Visão geral",
      "Estoque e organização da sua oficina.",
      `<a class="button primary" href="#cadastro">＋ Cadastrar gaveta</a>`,
    ) +
    `<section class="hero"><div><span class="eyebrow">CONTROLE QUE FACILITA O DIA A DIA</span><h2>Mais organização. Menos procura.</h2><p>Acompanhe suas ferramentas e encontre o que precisa.</p><a class="button" href="#gavetas">Explorar gavetas</a></div><div class="cabinet" aria-hidden="true">${"<i></i>".repeat(8)}</div></section><section class="stats">${[
      [
        "Unidades cadastradas",
        items.reduce((s, i) => s + i.quantity, 0),
        "Estoque inicial informado",
      ],
      [
        "Gavetas disponíveis",
        drawers.filter((d) => d.status === "available").length,
        "Situação administrativa",
      ],
      [
        movementsReady ? "Unidades disponíveis" : "Tipos de item",
        movementsReady
          ? items.reduce((s, i) => s + i.availableQuantity, 0)
          : items.length,
        movementsReady ? "Saldo contábil, não sensor" : "Cadastros no estoque",
      ],
      ["Controlador", "Desconectado", "Sensores não conectados"],
    ]
      .map(
        ([l, v, d]) =>
          `<article class="stat"><div class="stat-top">${l}</div><strong style="${typeof v === "string" ? "font-size:24px" : ""}">${v}</strong><small>${d}</small></article>`,
      )
      .join(
        "",
      )}</section><section class="panel"><div class="panel-head"><h2>Seu armário</h2><a class="text-link" href="#gavetas">Ver todas</a></div><div class="drawers">${
      drawers
        .slice(0, 8)
        .map(
          (d) =>
            `<a class="drawer-mini" href="#gavetas"><small>GAVETA</small><b>${num(d.id)}</b>${badge(status(d))}</a>`,
        )
        .join("") || "<p>Nenhuma gaveta cadastrada.</p>"
    }</div><p>Estado físico não monitorado. Disponibilidade contábil depende das retiradas e devoluções registradas.</p></section>`
  );
}
function gavetas() {
  return (
    head(
      "Gavetas",
      "Consulte os espaços e sua situação administrativa.",
      `<a class="button primary" href="#cadastro">＋ Cadastrar gaveta</a>`,
    ) +
    `<div class="toolbar"><input id="search" aria-label="Buscar gaveta" placeholder="Buscar por nome ou número…"><select id="filter" aria-label="Filtrar situação"><option value="">Todas as situações</option><option value="available">Disponível</option><option value="maintenance">Manutenção</option></select></div><div id="results"></div>`
  );
}
function drawerResults() {
  const q = document.querySelector("#search").value.toLocaleLowerCase("pt-BR"),
    f = document.querySelector("#filter").value,
    list = drawers.filter(
      (d) =>
        `${d.name} ${num(d.id)}`.toLocaleLowerCase("pt-BR").includes(q) &&
        (!f || f === d.status),
    );
  document.querySelector("#results").innerHTML = list.length
    ? `<div class="grid-cards">${list.map((d) => `<article class="drawer-card"><header><span class="eyebrow">GAVETA ${num(d.id)}</span>${badge(status(d))}</header><div class="drawer-art" aria-hidden="true"><span></span></div><h3>${esc(d.name)}</h3><p>Canal lógico ${num(d.channel)} · ${items.filter((i) => i.drawerId === d.id).reduce((s, i) => s + i.quantity, 0)} unidades cadastradas</p><footer><small>Sensor: desconhecido</small><button class="button small" data-detail="${d.id}">Ver detalhes</button></footer></article>`).join("")}</div>`
    : '<div class="panel empty">Nenhuma gaveta encontrada.</div>';
  document
    .querySelectorAll("[data-detail]")
    .forEach((b) => (b.onclick = () => detail(Number(b.dataset.detail))));
}
function detail(id) {
  const d = drawers.find((d) => d.id === id);
  modal.innerHTML = `<span class="eyebrow">GAVETA ${num(d.id)}</span><h2>${esc(d.name)}</h2><p>Canal lógico: ${num(d.channel)}</p><p>Situação administrativa: ${status(d)}</p><p>Sensor físico: desconhecido. Controlador desconectado.</p><div class="form-actions"><button class="button" id="close-modal">Fechar</button><a class="button primary" href="#editar-${id}" id="edit-drawer">Editar gaveta</a></div>`;
  modal.showModal();
  document.querySelector("#close-modal").onclick = () => modal.close();
  if (authUser.role === "admin")
    document.querySelector("#edit-drawer").onclick = () => modal.close();
  else document.querySelector("#edit-drawer").remove();
}
function drawerForm(id) {
  const d = drawers.find((d) => d.id === id);
  if (id && !d)
    return head(
      "Gaveta não encontrada",
      "Atualize os dados e tente novamente.",
    );
  const next =
    Array.from({ length: 64 }, (_, i) => i + 1).find(
      (n) => !drawers.some((d) => d.id === n || d.channel === n),
    ) || "";
  return (
    head(
      d ? "Editar gaveta" : "Cadastrar gaveta",
      "Defina um espaço para organizar suas ferramentas.",
    ) +
    `<section class="panel"><form id="drawer-form" data-id="${d?.id || ""}"><div class="form-grid"><label class="field">Nome<input name="name" required maxlength="70" value="${esc(d?.name)}"></label><label class="field">Identificação<input name="id" type="number" inputmode="numeric" min="1" max="64" required value="${d?.id || next}" ${d ? "readonly" : ""}></label><label class="field">Canal lógico<input name="channel" type="number" inputmode="numeric" min="1" max="64" required value="${d?.channel || next}"></label><label class="field">Situação<select name="status"><option value="available">Disponível</option><option value="maintenance" ${d?.status === "maintenance" ? "selected" : ""}>Manutenção</option></select></label></div><p id="form-error" class="error" role="alert"></p><div class="form-actions"><a class="button" href="#gavetas">Cancelar</a><button class="button primary" type="submit">Salvar gaveta</button></div></form></section>`
  );
}
function estoque() {
  return (
    head(
      "Estoque de ferramentas",
      "Consulte a localização e a quantidade cadastrada.",
      `<a class="button primary" href="#novo-item">＋ Cadastrar item</a>`,
    ) +
    `<div class="toolbar"><input id="item-search" aria-label="Buscar ferramenta" placeholder="Buscar ferramenta, código ou categoria…"></div><section class="panel"><div class="panel-head"><h2>Itens cadastrados</h2>${badge(`${items.length} tipos de item`)}</div><div id="item-results"></div></section>`
  );
}
function itemResults() {
  const q = document
      .querySelector("#item-search")
      .value.toLocaleLowerCase("pt-BR"),
    list = items.filter((i) =>
      `${i.name} ${i.code} ${i.category}`
        .toLocaleLowerCase("pt-BR")
        .includes(q),
    );
  document.querySelector("#item-results").innerHTML =
    `<div class="table-wrap"><table><caption class="sr-only">Estoque de ferramentas: nome, código, categoria, localização e quantidade cadastrada</caption><thead><tr><th>Ferramenta</th><th>Categoria</th><th>Localização</th><th>Estoque total</th><th>Emprestado</th><th>Disponível</th></tr></thead><tbody>${list.map((i) => `<tr><td data-label="Ferramenta"><strong>${esc(i.name)}</strong><small>${esc(i.code)}</small></td><td data-label="Categoria">${esc(i.category)}</td><td data-label="Localização">Gaveta ${num(i.drawerId)}</td><td data-label="Estoque total">${i.quantity}</td><td data-label="Emprestado">${movementsReady ? i.onLoanQuantity : "—"}</td><td data-label="Disponível">${movementsReady ? i.availableQuantity : "—"}</td></tr>`).join("")}</tbody></table>${!list.length ? '<p class="empty">Nenhum item encontrado.</p>' : ""}</div>`;
}
function itemForm() {
  return (
    head(
      "Cadastrar item",
      "Informe o estoque inicial e a gaveta de armazenamento.",
    ) +
    `<section class="panel">${!drawers.length ? '<p>Cadastre uma gaveta antes de cadastrar itens.</p><a class="button" href="#cadastro">Cadastrar gaveta</a>' : `<form id="item-form"><div class="form-grid"><label class="field">Código<input name="code" required maxlength="32"></label><label class="field">Nome<input name="name" required maxlength="100"></label><label class="field">Categoria<input name="category" required maxlength="70"></label><label class="field">Gaveta<select name="drawerId">${drawers.map((d) => `<option value="${d.id}">${num(d.id)} · ${esc(d.name)}</option>`).join("")}</select></label><label class="field">Quantidade inicial<input name="quantity" type="number" inputmode="numeric" min="0" max="1000000" required value="0"></label></div><p id="form-error" class="error" role="alert"></p><div class="form-actions"><a class="button" href="#estoque">Cancelar</a><button class="button primary" type="submit">Salvar item</button></div></form>`}</section>`
  );
}
async function save(e, kind) {
  e.preventDefault();
  if (!authUser || authUser.role !== "admin" || saving || loading || error)
    return;
  const form = e.target,
    body = Object.fromEntries(new FormData(form)),
    button = form.querySelector("[type=submit]");
  if (kind === "drawers") {
    body.id = Number(body.id);
    body.channel = Number(body.channel);
  } else {
    body.drawerId = Number(body.drawerId);
    body.quantity = Number(body.quantity);
  }
  saving = true;
  button.disabled = true;
  document.querySelector("#logout").disabled = true;
  document.querySelector("#refresh").disabled = true;
  document.querySelector("#form-error").textContent = "";
  try {
    const id = form.dataset.id,
      saved = await api(
        "/" + kind + (id ? "/" + id : ""),
        id ? "PUT" : "POST",
        body,
      );
    if (kind === "drawers")
      drawers = drawers
        .filter((d) => d.id !== saved.id)
        .concat(saved)
        .sort((a, b) => a.id - b.id);
    else
      items.push({
        ...saved,
        onLoanQuantity: 0,
        availableQuantity: saved.quantity,
      });
    auditEvents = [];
    location.hash = kind === "drawers" ? "gavetas" : "estoque";
    toast(
      storage === "mysql"
        ? "Cadastro salvo no banco de dados."
        : "Cadastro salvo em memória; será perdido ao encerrar a API.",
    );
  } catch (e) {
    if (form.isConnected)
      document.querySelector("#form-error").textContent = e.message;
    else toast(e.message);
  } finally {
    saving = false;
    button.disabled = false;
    const refreshButton = document.querySelector("#refresh"),
      logoutButton = document.querySelector("#logout");
    if (refreshButton) refreshButton.disabled = false;
    if (logoutButton) logoutButton.disabled = false;
  }
}
function render() {
  if (checkingAuth) {
    app.innerHTML = '<main class="content"><h1>Conectando...</h1></main>';
    return;
  }
  if (!authUser) {
    loginView();
    return;
  }
  let c = location.hash.slice(1) || "dashboard";
  if (c === "login") c = "dashboard";
  let content;
  if (loading) content = head("Carregando", "Consultando os dados da API…");
  else if (error)
    content =
      head("Dados indisponíveis", "Não foi possível atualizar os cadastros.") +
      `<section class="panel"><p class="error" role="alert">${esc(error)}</p><p>Use Atualizar para tentar novamente.</p></section>`;
  else if (
    authUser.role !== "admin" &&
    (c === "cadastro" ||
      c === "novo-item" ||
      c === "historico" ||
      c === "usuarios" ||
      /^editar-/.test(c))
  )
    content = head("Acesso restrito", "Seu perfil permite somente consulta.");
  else
    content =
      c === "usuarios"
        ? usersView()
        : c === "movimentacoes"
          ? movementView()
          : c === "historico" && authUser.role === "admin"
            ? auditView()
            : c === "dashboard"
              ? dashboard()
              : c === "gavetas"
                ? gavetas()
                : c === "cadastro"
                  ? drawerForm()
                  : /^editar-\d+$/.test(c)
                    ? drawerForm(Number(c.slice(7)))
                    : c === "estoque"
                      ? estoque()
                      : c === "novo-item"
                        ? itemForm()
                        : head(
                            c === "movimentacoes"
                              ? "Retirada e devolução"
                              : "Histórico de atividades",
                            "Funcionalidade ainda não disponível.",
                          ) +
                          '<section class="panel"><p>Retiradas e devoluções serão disponibilizadas em uma próxima etapa. Nenhuma fechadura pode ser acionada nesta versão.</p></section>';
  app.innerHTML = `<div class="layout"><aside class="sidebar"><a class="brand" href="#dashboard"><img src="icon.svg" alt=""><div><strong>TMS<span style="color:#61977b">.</span></strong><small>TOOL MANAGEMENT SYSTEM</small></div></a><nav aria-label="Navegação principal">${nav
    .filter(
      ([id]) =>
        !["historico", "usuarios"].includes(id) || authUser.role === "admin",
    )
    .map(
      ([id, icon, label]) =>
        `<a href="#${id}" class="${c === id ? "active" : ""}" ${c === id ? 'aria-current="page"' : ""}><span class="nav-icon">${icon}</span>${label}</a>`,
    )
    .join(
      "",
    )}</nav></aside><div><header class="topbar"><span>${esc(authUser.username)} · ${authUser.role === "admin" ? "Administrador" : "Consulta"}</span><div class="session-actions"><button class="button small" id="logout" ${loading || saving ? "disabled" : ""}>Sair</button><button class="button small" id="refresh" ${loading || saving ? "disabled" : ""}>Atualizar</button></div></header><main class="content"><div class="notice" role="status">${!navigator.onLine ? "Offline · " : ""}${storage === "mysql" ? "MySQL conectado" : storage === "memory" ? "Armazenamento temporário em memória" : loading ? "Conectando…" : "API desconectada"} · Acesso local autenticado</div>${content}<footer class="footnote">TMS · Tool Management System</footer></main></div></div>`;
  document.querySelector("#refresh").onclick = refresh;
  document.querySelector("#logout").onclick = logout;
  if (authUser.role !== "admin")
    document
      .querySelectorAll('a[href="#cadastro"],a[href="#novo-item"]')
      .forEach((a) => a.remove());
  if (loading || error) return;
  if (c === "usuarios") bindUsers();
  if (c === "movimentacoes") bindMovements();
  if (c === "gavetas") {
    drawerResults();
    document.querySelector("#search").oninput = drawerResults;
    document.querySelector("#filter").onchange = drawerResults;
  }
  if (c === "estoque") {
    itemResults();
    document.querySelector("#item-search").oninput = itemResults;
  }
  const df = document.querySelector("#drawer-form"),
    it = document.querySelector("#item-form");
  if (df) df.onsubmit = (e) => save(e, "drawers");
  if (it) it.onsubmit = (e) => save(e, "items");
}
window.addEventListener("hashchange", () => {
  if (modal.open) modal.close();
  if (
    (["#historico", "#usuarios"].includes(location.hash) &&
      authUser?.role === "admin") ||
    location.hash === "#movimentacoes"
  )
    refresh();
  else render();
  const heading = app.querySelector("h1");
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  app
    .querySelector("[aria-current=page]")
    ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  window.scrollTo(0, 0);
});
window.addEventListener("online", () =>
  authUser ? refresh() : startSession(),
);
window.addEventListener("offline", () => {
  error =
    "Sem conexão. Os cadastros não podem ser consultados ou alterados offline.";
  drawers = [];
  items = [];
  loans = [];
  auditEvents = [];
  managedUsers = [];
  storage = "";
  render();
});
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("/sw.js")
    .catch(() =>
      toast("Não foi possível habilitar o acesso offline à interface."),
    );
render();
startSession();
