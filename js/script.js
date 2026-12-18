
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
const speechRegion = "canadacentral";

let conversas = [];
let conversaAtual = null;
let processando = false;
let reconhecendoVoz = false;

let enderecoAudio = null;
let versaoAudio = 0;

// Controle de reprodução da última resposta

const controleAudio = document.createElement("audio");

controleAudio.controls = true;
controleAudio.hidden = true;
controleAudio.style.maxWidth = "95%";
controleAudio.setAttribute("aria-label", "Áudio da última resposta");

const statusAudio = document.getElementById("status-voz-chat");

statusAudio.insertAdjacentElement("afterend", controleAudio);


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
        console.warn("Histórico local indisponível.", erro);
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


// 4. Tratamento e apresentação das mensagens

function limparTexto(texto) {
    return texto
        .replace(/\*\*/g, "")
        .replace(/\*/g, "")
        .replace(/__/g, "")
        .replace(/`/g, "")
        .replace(/^#{1,6}\s+/gm, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .trim();
}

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

    texto.textContent = mensagem.tipo === "assistente"
        ? limparTexto(mensagem.texto)
        : mensagem.texto;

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


// 6. Contexto para o Azure OpenAI

function prepararMensagens() {
    return [
        {
            role: "system",
            content: promptCCA
        },
        ...conversaAtual.mensagens.map(m => ({
            role: m.tipo === "usuario" ? "user" : "assistant",
            content: m.texto
        }))
    ];
}


// 7. Envio e processamento das perguntas

function bloquearControles(bloquear) {
    campoChat.disabled = bloquear;
    campoInicial.disabled = bloquear;

    document.querySelectorAll(
        ".campo-mensagem button, " +
        "#nova-conversa, #historico, #lista-conversas button"
    ).forEach(botao => {
        botao.disabled = bloquear;
    });
}

async function enviarMensagem(pergunta) {

    pergunta = pergunta.trim();

    if (!pergunta || processando || reconhecendoVoz) {
        return;
    }

    pararAudio();

    if (!conversaAtual) {
        criarConversa(pergunta);
    }

    adicionarMensagem(pergunta, "usuario");

    campoChat.value = "";
    processando = true;

    bloquearControles(true);

    digitando.hidden = false;
    rolarConversa();

    try {
        const resposta = await consultarAzure(
            prepararMensagens()
        );

        if (!resposta || !resposta.trim()) {
            throw new Error("Resposta vazia.");
        }

        const respostaLimpa = limparTexto(resposta);

        adicionarMensagem(respostaLimpa, "assistente");

        // O áudio não bloqueia o envio de novas mensagens.

        falarResposta(respostaLimpa);

    } catch (erro) {

        exibirMensagem({
            texto:
                "Não foi possível obter resposta do Azure. " +
                erro.message,
            tipo: "assistente",
            horario: obterHorario()
        });

    } finally {

        digitando.hidden = true;
        processando = false;

        bloquearControles(false);
        rolarConversa();
        campoChat.focus();
    }
}


// 8. Eventos de envio

formInicial.addEventListener("submit", evento => {
    evento.preventDefault();

    if (processando || reconhecendoVoz) return;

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


// 9. Nova conversa

botaoNova.addEventListener("click", () => {

    if (processando || reconhecendoVoz) return;

    pararAudio();

    conversaAtual = null;
    conversa.replaceChildren();
    campoChat.value = "";

    salvarHistorico();
    mostrarInicio();
});


// 10. Consulta às conversas anteriores

botaoHistorico.addEventListener("click", () => {

    if (processando || reconhecendoVoz) return;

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

            if (processando || reconhecendoVoz) return;

            pararAudio();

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


// 11. Reconhecimento de fala — Speech-to-Text

function reconhecerFala(campo, status) {

    if (reconhecendoVoz || processando) return;

    if (!speechChave) {
        alert("Configure a chave do Azure Speech.");
        return;
    }

    if (typeof SpeechSDK === "undefined") {
        alert("Biblioteca Azure Speech indisponível.");
        return;
    }

    pararAudio();

    let reconhecedor;
    let audio;
    let timer;
    let encerrado = false;

    reconhecendoVoz = true;

    bloquearControles(true);

    status.hidden = false;
    status.textContent = "Ouvindo... Pode falar.";

    function finalizar(mensagem) {

        if (encerrado) return;

        encerrado = true;
        clearTimeout(timer);

        try {
            if (reconhecedor) reconhecedor.close();
        } catch (_) {}

        try {
            if (audio) audio.close();
        } catch (_) {}

        reconhecendoVoz = false;

        bloquearControles(false);

        status.textContent = mensagem;
        campo.focus();
    }

    try {

        const config = SpeechSDK.SpeechConfig.fromSubscription(
            speechChave,
            speechRegion
        );

        config.speechRecognitionLanguage = "pt-BR";

        audio = SpeechSDK.AudioConfig
            .fromDefaultMicrophoneInput();

        reconhecedor = new SpeechSDK.SpeechRecognizer(
            config,
            audio
        );

        timer = setTimeout(() => {
            finalizar("Tempo de escuta encerrado. Tente novamente.");
        }, 45000);

        reconhecedor.recognizeOnceAsync(

            resultado => {

                if (encerrado) return;

                if (
                    resultado.reason ===
                    SpeechSDK.ResultReason.RecognizedSpeech
                ) {

                    campo.value = resultado.text;

                    finalizar(
                        "Fala reconhecida. Confira e envie o texto."
                    );

                } else if (
                    resultado.reason ===
                    SpeechSDK.ResultReason.Canceled
                ) {

                    const detalhes =
                        SpeechSDK.CancellationDetails.fromResult(
                            resultado
                        );

                    finalizar(
                        "Erro Azure Speech: " +
                        detalhes.errorDetails
                    );

                } else {

                    finalizar(
                        "Não foi possível reconhecer a fala."
                    );
                }
            },

            erro => {
                finalizar("Erro no reconhecimento: " + erro);
            }
        );

    } catch (erro) {

        finalizar(
            "Não foi possível iniciar o microfone: " +
            erro.message
        );
    }
}


// Microfone da tela inicial

document.getElementById("microfone-inicial")
    .addEventListener("click", function () {

        reconhecerFala(
            campoInicial,
            document.getElementById("status-voz-inicial")
        );
    });


// Microfone da tela de conversação

document.getElementById("microfone-chat")
    .addEventListener("click", function () {

        reconhecerFala(
            campoChat,
            document.getElementById("status-voz-chat")
        );
    });


// 12. Controle da reprodução de áudio

function pararAudio() {

    versaoAudio++;

    controleAudio.pause();
    controleAudio.removeAttribute("src");
    controleAudio.load();
    controleAudio.hidden = true;

    if (enderecoAudio) {
        URL.revokeObjectURL(enderecoAudio);
        enderecoAudio = null;
    }

    statusAudio.hidden = true;
    statusAudio.textContent = "";
}

controleAudio.addEventListener("playing", () => {
    if (controleAudio.hidden) return;
    statusAudio.hidden = false;
    statusAudio.textContent = "Reproduzindo resposta...";
});

controleAudio.addEventListener("pause", () => {
    if (controleAudio.hidden || controleAudio.ended) return;
    statusAudio.textContent = "Áudio pausado.";
});

controleAudio.addEventListener("ended", () => {
    if (controleAudio.hidden) return;
    statusAudio.textContent =
        "Áudio concluído. Você pode ouvir novamente.";
});

controleAudio.addEventListener("error", () => {
    if (controleAudio.hidden) return;
    statusAudio.textContent =
        "Não foi possível reproduzir o áudio.";
});


// 13. Síntese de voz — Text-to-Speech

function falarResposta(texto) {

    pararAudio();

    const identificador = versaoAudio;

    statusAudio.hidden = false;

    if (!speechChave || typeof SpeechSDK === "undefined") {
        statusAudio.textContent =
            "Áudio indisponível. A resposta escrita está disponível.";
        return;
    }

    statusAudio.textContent = "Preparando resposta em áudio...";

    let sintetizador;
    let timer;
    let encerrado = false;

    function finalizar() {

        if (encerrado) return false;

        encerrado = true;

        clearTimeout(timer);

        try {
            if (sintetizador) sintetizador.close();
        } catch (_) {}

        return true;
    }

    function informarErro(mensagem) {

        if (!finalizar()) return;

        if (identificador === versaoAudio) {
            statusAudio.textContent = mensagem;
        }
    }

    try {

        const config =
            SpeechSDK.SpeechConfig.fromSubscription(
                speechChave,
                speechRegion
            );

        config.speechSynthesisLanguage = "pt-BR";

        config.speechSynthesisVoiceName =
            "pt-BR-FranciscaNeural";

        config.speechSynthesisOutputFormat =
            SpeechSDK.SpeechSynthesisOutputFormat
                .Riff24Khz16BitMonoPcm;

        // Gera o áudio sem depender do alto-falante do SDK.

        sintetizador = new SpeechSDK.SpeechSynthesizer(
            config,
            null
        );

        const textoFalado = limparTexto(texto)
            .replace(/["“”«»]/g, "")
            .replace(/^[ \t]*[-•]\s+/gm, "");

        timer = setTimeout(() => {

            informarErro(
                "Tempo limite do áudio atingido. " +
                "A resposta escrita está disponível."
            );

        }, 60000);

        sintetizador.speakTextAsync(

            textoFalado,

            resultado => {

                if (encerrado) return;

                if (
                    resultado.reason ===
                    SpeechSDK.ResultReason.SynthesizingAudioCompleted
                    && resultado.audioData
                    && resultado.audioData.byteLength > 0
                ) {

                    const arquivoAudio = new Blob(
                        [resultado.audioData],
                        { type: "audio/wav" }
                    );

                    finalizar();

                    if (identificador !== versaoAudio) return;

                    enderecoAudio =
                        URL.createObjectURL(arquivoAudio);

                    controleAudio.src = enderecoAudio;
                    controleAudio.hidden = false;

                    statusAudio.textContent =
                        "Resposta em áudio disponível.";

                    controleAudio.play().catch(() => {

                        if (identificador !== versaoAudio) return;

                        statusAudio.textContent =
                            "Clique no controle de áudio para ouvir.";
                    });

                } else {

                    let mensagem = "Não foi possível gerar o áudio.";

                    if (
                        resultado.reason ===
                        SpeechSDK.ResultReason.Canceled
                    ) {

                        const detalhes =
                            SpeechSDK.SpeechSynthesisCancellationDetails
                                .fromResult(resultado);

                        mensagem += " " + detalhes.errorDetails;
                    }

                    informarErro(mensagem);
                }
            },

            erro => {
                informarErro("Erro de áudio: " + erro);
            }
        );

    } catch (erro) {

        informarErro(
            "Erro na síntese de voz: " +
            erro.message
        );
    }
}


// 14. Recuperação ao abrir a aplicação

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
