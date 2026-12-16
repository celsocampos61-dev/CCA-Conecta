
// CCA Conecta — Versão acadêmica SENAI

// 1. Identificação dos elementos da interface
const telaInicial = document.getElementById("tela-inicial");
const telaChat = document.getElementById("tela-chat");
const formInicial = document.getElementById("form-inicial");
const formChat = document.getElementById("form-chat");
const campoInicial = document.getElementById("mensagem-inicial");
const campoChat = document.getElementById("mensagem-chat");
const conversa = document.getElementById("conversa");
const digitando = document.getElementById("digitando");
const listaConversas = document.getElementById("lista-conversas");
const botaoNova = document.getElementById("nova-conversa");
const botaoHistorico = document.getElementById("historico");

const chave = "cca-conecta-senai-v1";

let conversas = [];
let conversaAtual = null;
let processando = false;

// 2. Armazenamento e recuperação do histórico
function carregarHistorico() {
    try {
        const dados = JSON.parse(localStorage.getItem(chave));

        if (dados && Array.isArray(dados.conversas)) {
            conversas = dados.conversas;
            conversaAtual = conversas.find(
                item => item.id === dados.atual
            ) || null;
        }
    } catch (erro) {
        console.warn("Não foi possível recuperar o histórico.", erro);
    }
}

function salvarHistorico() {
    try {
        localStorage.setItem(chave, JSON.stringify({
            conversas: conversas,
            atual: conversaAtual ? conversaAtual.id : null
        }));
    } catch (erro) {
        console.warn("Histórico indisponível.", erro);
        document.querySelectorAll(".aviso").forEach(aviso => {
            aviso.textContent =
                "Respostas simuladas. Histórico local indisponível.";
        });
    }
}

// 3. Controle das telas
function mostrarChat() {
    telaInicial.hidden = true;
    telaChat.hidden = false;
    campoChat.focus();
}

function mostrarInicio() {
    telaChat.hidden = true;
    telaInicial.hidden = false;
    listaConversas.hidden = true;
    campoInicial.value = "";
    campoInicial.focus();
}

// 4. Criação e apresentação das mensagens
function obterHorario() {
    return new Date().toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit"
    });
}

function exibirMensagem(mensagem) {
    const balao = document.createElement("div");

    balao.className = "mensagem mensagem-" + mensagem.tipo;

    const texto = document.createElement("div");
    texto.textContent = mensagem.texto;

    const horario = document.createElement("span");
    horario.className = "horario";
    horario.textContent = mensagem.horario;

    balao.appendChild(texto);
    balao.appendChild(horario);
    conversa.appendChild(balao);

    rolarConversa();
}

function rolarConversa() {
    const area = document.querySelector(".area-chat");
    area.scrollTop = area.scrollHeight;
}

function adicionarMensagem(texto, tipo) {
    const mensagem = {
        texto: texto,
        tipo: tipo,
        horario: obterHorario()
    };

    conversaAtual.mensagens.push(mensagem);
    exibirMensagem(mensagem);
    salvarHistorico();
}

function exibirConversa() {
    conversa.replaceChildren();

    if (conversaAtual) {
        conversaAtual.mensagens.forEach(exibirMensagem);
    }
}

// 5. Início de uma nova conversa
function criarConversa(pergunta) {
    conversaAtual = {
        id: Date.now().toString(),
        titulo: pergunta.slice(0, 60),
        mensagens: []
    };

    conversas.unshift(conversaAtual);
    conversa.replaceChildren();

    mostrarChat();

    adicionarMensagem(
        "Olá! Sou o CCA Conecta, seu assistente inteligente. " +
        "Como posso ajudar a impulsionar o seu negócio hoje?",
        "assistente"
    );
}

// 6. Respostas simuladas por assunto
function gerarResposta(pergunta) {
    const texto = pergunta.toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");

    if (/obrigad|agradec/.test(texto)) {
        return "Eu que agradeço pelo contato! " +
            "Posso ajudar em mais alguma questão?";
    }

    if (/proposta|orcamento|preco|valor|quanto custa|contratar/.test(texto)) {
        return "A CCA desenvolve propostas personalizadas de acordo " +
            "com as necessidades e os objetivos de cada empresa. " +
            "Qual serviço você tem interesse em conhecer?";
    }

    if (/contato|telefone|whatsapp|reuniao|agendar/.test(texto)) {
        return "Você pode conhecer os canais de contato da CCA " +
            "pelo site ccapropaganda.com.br. Nesta versão demonstrativa, " +
            "não realizo agendamentos nem envio solicitações.";
    }

    if (/trafego|anuncio|google ads|meta ads|patrocin/.test(texto)) {
        return "A CCA oferece soluções de tráfego pago, incluindo " +
            "planejamento, gestão de campanhas e acompanhamento " +
            "de resultados. Qual é o principal objetivo da sua empresa?";
    }

    if (/redes sociais|instagram|facebook|linkedin|tiktok|postagens/.test(texto)) {
        return "A CCA oferece planejamento, produção de conteúdo, " +
            "criação de artes e vídeos, publicação nas principais " +
            "redes sociais e acompanhamento de resultados. " +
            "Sua empresa já utiliza redes sociais?";
    }

    if (/site|landing page|e-commerce|loja virtual|website/.test(texto)) {
        return "Desenvolvemos sites institucionais, landing pages " +
            "e soluções de comércio eletrônico. " +
            "Sua empresa já possui um site ou pretende criar um?";
    }

    if (/branding|marca|logotipo|identidade visual/.test(texto)) {
        return "A CCA desenvolve soluções de branding e identidade " +
            "visual para fortalecer o posicionamento das empresas. " +
            "Você pretende criar uma marca ou atualizar uma existente?";
    }

    if (/servicos|marketing|comunicacao|divulgacao/.test(texto)) {
        return "A CCA atua com sites, redes sociais, branding " +
            "e outras soluções de comunicação e marketing. " +
            "Qual dessas áreas é mais importante para sua empresa hoje?";
    }

    if (/40 anos|historia|experiencia|sobre a cca/.test(texto)) {
        return "A CCA Propaganda possui uma trajetória de quatro " +
            "décadas em comunicação e marketing, acompanhando " +
            "a evolução das tecnologias e do mercado.";
    }

    if (/^(ola|oi|bom dia|boa tarde|boa noite)[!.,\s]*$/.test(texto)) {
        return "Olá! Seja bem-vindo ao CCA Conecta. " +
            "Como posso ajudar sua empresa?";
    }

    return "Ainda não consigo interpretar completamente essa pergunta. " +
        "Nesta versão demonstrativa, posso fornecer informações " +
        "sobre sites, redes sociais, branding e tráfego pago. " +
        "Pode me contar um pouco mais sobre o que procura?";
}

// 7. Envio e processamento das perguntas
function bloquearControles(bloquear) {
    campoChat.disabled = bloquear;
    formChat.querySelector("button").disabled = bloquear;
    botaoNova.disabled = bloquear;
    botaoHistorico.disabled = bloquear;

    listaConversas.querySelectorAll("button").forEach(botao => {
        botao.disabled = bloquear;
    });
}

function enviarMensagem(pergunta) {
    pergunta = pergunta.trim();

    if (!pergunta || processando) {
        return;
    }

    if (!conversaAtual) {
        criarConversa(pergunta);
    }

    adicionarMensagem(pergunta, "usuario");

    campoChat.value = "";
    processando = true;
    bloquearControles(true);

    digitando.hidden = false;
    rolarConversa();

    setTimeout(() => {
        digitando.hidden = true;

        adicionarMensagem(
            gerarResposta(pergunta),
            "assistente"
        );

        processando = false;
        bloquearControles(false);
        campoChat.focus();
    }, 900);
}

// 8. Eventos de envio
formInicial.addEventListener("submit", evento => {
    evento.preventDefault();

    const pergunta = campoInicial.value.trim();

    if (pergunta) {
        campoInicial.value = "";
        enviarMensagem(pergunta);
    }
});

formChat.addEventListener("submit", evento => {
    evento.preventDefault();
    enviarMensagem(campoChat.value);
});

// 9. Nova conversa sem apagar as anteriores
botaoNova.addEventListener("click", () => {
    if (processando) return;

    conversaAtual = null;
    conversa.replaceChildren();
    campoChat.value = "";
    salvarHistorico();
    mostrarInicio();
});

// 10. Consulta às conversas anteriores
botaoHistorico.addEventListener("click", () => {
    if (processando) return;

    if (!listaConversas.hidden) {
        listaConversas.hidden = true;
        return;
    }

    listaConversas.replaceChildren();

    conversas.forEach(item => {
        const botao = document.createElement("button");

        botao.type = "button";
        botao.textContent = item.titulo;

        botao.addEventListener("click", () => {
            if (processando) return;

            conversaAtual = item;
            listaConversas.hidden = true;
            exibirConversa();
            salvarHistorico();
            campoChat.focus();
        });

        listaConversas.appendChild(botao);
    });

    listaConversas.hidden = false;
});

// 11. Recuperação ao abrir a aplicação
carregarHistorico();

if (conversaAtual) {
    mostrarChat();
    exibirConversa();
} else if (conversas.length > 0) {
    conversaAtual = conversas[0];
    mostrarChat();
    exibirConversa();
    salvarHistorico();
}
