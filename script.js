
let usuarios = JSON.parse(localStorage.getItem("usuarios-buscafarma")) || [];
let usuarioAtual = localStorage.getItem("sessao-buscafarma");

const $ = id => document.getElementById(id);

function favoritos() {
    return JSON.parse(localStorage.getItem("favoritos-" + usuarioAtual)) || [];
}

function salvarFavoritos(lista) {
    localStorage.setItem("favoritos-" + usuarioAtual, JSON.stringify(lista));
}

function mostrarTela(nome) {
    document.querySelectorAll(".tela").forEach(t => t.classList.add("escondido"));
    $("tela-" + nome).classList.remove("escondido");

    if (nome === "favoritos") mostrarFavoritos();
}

function entrarNoSite() {
    $("menu").classList.remove("escondido");
    $("btn-sair").classList.remove("escondido");
    mostrarTela("inicio");
}

$("btn-trocar").onclick = () => {
    const login = $("form-login");
    const cadastro = $("form-cadastro");
    const trocar = login.classList.contains("escondido");

    login.classList.toggle("escondido");
    cadastro.classList.toggle("escondido");

    $("titulo-formulario").textContent = trocar ? "Entrar" : "Criar conta";
    $("troca-formulario").firstChild.textContent = trocar ? "Ainda não tem conta? " : "Já tem conta? ";
    $("btn-trocar").textContent = trocar ? "Cadastre-se" : "Entrar";
    $("mensagem-login").textContent = "";
};

$("form-cadastro").onsubmit = e => {
    e.preventDefault();

    const nome = $("nome-cadastro").value.trim();
    const email = $("email-cadastro").value.trim().toLowerCase();
    const senha = $("senha-cadastro").value;

    if (senha.length < 6) {
        $("mensagem-login").textContent = "A senha precisa ter pelo menos 6 caracteres.";
        return;
    }

    if (usuarios.some(u => u.email === email)) {
        $("mensagem-login").textContent = "Este e-mail já está cadastrado.";
        return;
    }

    usuarios.push({ nome, email, senha });
    localStorage.setItem("usuarios-buscafarma", JSON.stringify(usuarios));

    $("form-cadastro").reset();
    $("form-cadastro").classList.add("escondido");
    $("form-login").classList.remove("escondido");
    $("titulo-formulario").textContent = "Entrar";
    $("troca-formulario").firstChild.textContent = "Ainda não tem conta? ";
    $("btn-trocar").textContent = "Cadastre-se";
    $("mensagem-login").textContent = "Cadastro realizado com sucesso! Faça seu login.";
};

$("form-login").onsubmit = e => {
    e.preventDefault();

    const email = $("email-login").value.trim().toLowerCase();
    const senha = $("senha-login").value;
    const usuario = usuarios.find(u => u.email === email && u.senha === senha);

    if (!usuario) {
        $("mensagem-login").textContent = "E-mail ou senha incorretos.";
        return;
    }

    usuarioAtual = email;
    localStorage.setItem("sessao-buscafarma", email);
    $("form-login").reset();
    entrarNoSite();
};

$("btn-sair").onclick = () => {
    localStorage.removeItem("sessao-buscafarma");
    usuarioAtual = null;
    $("menu").classList.add("escondido");
    $("btn-sair").classList.add("escondido");
    $("mensagem-login").textContent = "";
    mostrarTela("login");
};

document.querySelectorAll(".link-menu").forEach(botao => {
    botao.onclick = () => mostrarTela(botao.dataset.tela);
});

$("btn-ir-catalogo").onclick = () => mostrarTela("catalogo");

function aplicarTema(tema) {
    document.documentElement.setAttribute("data-tema", tema);
    localStorage.setItem("tema-buscafarma", tema);
    $("btn-tema").textContent = tema === "escuro" ? "☀️ Tema claro" : "🌙 Tema escuro";
}

aplicarTema(localStorage.getItem("tema-buscafarma") || "claro");

$("btn-tema").onclick = () => {
    const atual = document.documentElement.getAttribute("data-tema");
    aplicarTema(atual === "escuro" ? "claro" : "escuro");
};

function criarCard(medicamento, local) {
    const lista = favoritos();
    const card = document.createElement("article");
    const cabecalho = document.createElement("div");
    const nome = document.createElement("h3");
    const estrela = document.createElement("button");

    card.className = "resultado";
    cabecalho.className = "cabecalho-resultado";
    nome.textContent = medicamento.name;
    estrela.className = "estrela";

    const atualizarEstrela = () => {
        const salvo = favoritos().some(f => f.rxcui === medicamento.rxcui);
        estrela.textContent = salvo ? "★" : "☆";
        estrela.classList.toggle("favoritado", salvo);
        estrela.title = salvo ? "Remover dos favoritos" : "Adicionar aos favoritos";
    };

    estrela.type = "button";
    atualizarEstrela();

    estrela.onclick = () => {
        const lista = favoritos();
        const indice = lista.findIndex(f => f.rxcui === medicamento.rxcui);

        if (indice === -1) {
            lista.push({
                name: medicamento.name,
                tty: medicamento.tty,
                rxcui: medicamento.rxcui
            });
        } else {
            lista.splice(indice, 1);
        }

        salvarFavoritos(lista);
        atualizarEstrela();

        if (local.id === "lista-favoritos") mostrarFavoritos();
    };

    const tipo = document.createElement("p");
    tipo.textContent = "Tipo: " + medicamento.tty;

    const codigo = document.createElement("p");
    codigo.textContent = "Código RxCUI: " + medicamento.rxcui;

    cabecalho.append(nome, estrela);
    card.append(cabecalho, tipo, codigo);
    local.appendChild(card);
}

$("form-busca").onsubmit = async e => {
    e.preventDefault();

    const termo = $("campo-busca").value.trim();
    const resultados = $("resultados");
    const status = $("status-busca");

    status.textContent = "Pesquisando...";
    resultados.innerHTML = "";

    try {
        const url = "https://rxnav.nlm.nih.gov/REST/drugs.json?name=" + encodeURIComponent(termo);
        const resposta = await fetch(url);

        if (!resposta.ok) throw new Error();

        const dados = await resposta.json();
        const grupos = dados.drugGroup?.conceptGroup || [];
        const medicamentos = grupos.flatMap(g => g.conceptProperties || []).slice(0, 12);

        medicamentos.forEach(m => criarCard(m, resultados));

        status.textContent = medicamentos.length
            ? medicamentos.length + " resultado(s) encontrado(s)."
            : "Nenhum resultado encontrado.";

    } catch {
        status.textContent = "Erro ao acessar a API. Verifique sua conexão.";
    }
};

function mostrarFavoritos() {
    const lista = $("lista-favoritos");
    const mensagem = $("mensagem-favoritos");
    const itens = favoritos();

    lista.innerHTML = "";

    itens.forEach(m => criarCard(m, lista));

    mensagem.textContent = itens.length
        ? itens.length + " medicamento(s) salvo(s)."
        : "Você ainda não adicionou nenhum medicamento aos favoritos.";
}

function verificarSessao() {
    const existe = usuarios.some(u => u.email === usuarioAtual);

    if (usuarioAtual && existe) {
        entrarNoSite();
    } else {
        usuarioAtual = null;
        localStorage.removeItem("sessao-buscafarma");
        mostrarTela("login");
    }
}

verificarSessao();

