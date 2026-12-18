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

// Configuração do Azure Speech Services

const speechRegion = "canadacentral";

let speechChave = localStorage.getItem("azure-speech-key") || "";
let reconhecendoVoz = false;

document.querySelectorAll(".aviso").forEach(aviso => {
    aviso.textContent =
        "Versão acadêmica com inteligência artificial — Azure OpenAI.";
});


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
            aviso.textContent = "Histórico local indisponível.";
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

        adicionarMensagem(resposta, "assistente");

        digitando.hidden = true;

        // Reprodução da resposta em áudio

        await falarResposta(resposta);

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


// 9. Nova conversa sem apagar as anteriores

botaoNova.addEventListener("click", () => {

    if (processando || reconhecendoVoz) return;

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


// 11. Armazenamento local da chave do Azure Speech

const formularioVoz = document.getElementById("form-azure");

function capturarChaveVoz() {

    const campo = document.getElementById("chave-speech");

    if (campo && campo.value.trim()) {

        speechChave = campo.value.trim();

        localStorage.setItem(
            "azure-speech-key",
            speechChave
        );

        campo.value = "";
    }
}

formularioVoz.addEventListener(
    "submit",
    capturarChaveVoz,
    true
);


// 12. Reconhecimento de fala — Speech-to-Text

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

    let reconhecedor;
    let audio;

    reconhecendoVoz = true;

    bloquearControles(true);

    status.hidden = false;
    status.textContent = "Ouvindo... Pode falar.";

    function finalizar(mensagem) {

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

        reconhecedor.recognizeOnceAsync(

            resultado => {

                if (
                    resultado.reason ===
                    SpeechSDK.ResultReason.RecognizedSpeech
                ) {

                    campo.value = resultado.text;

                    finalizar(
                        "Fala reconhecida. Confira o texto."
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


// 13. Síntese de voz — Text-to-Speech

function falarResposta(texto) {

    if (!speechChave) {
        alert("Chave do Azure Speech não configurada.");
        return Promise.resolve();
    }

    if (typeof SpeechSDK === "undefined") {
        alert("Biblioteca Azure Speech não carregada.");
        return Promise.resolve();
    }

    return new Promise(resolve => {

        let sintetizador;
        let player;
        let timer;
        let encerrado = false;

        const status =
            document.getElementById("status-voz-chat");

        status.hidden = false;
        status.textContent = "Preparando resposta em áudio...";

        function finalizar(mensagem) {

            if (encerrado) return;

            encerrado = true;

            clearTimeout(timer);

            try {
                if (sintetizador) sintetizador.close();
            } catch (_) {}

            try {
                if (player) player.close();
            } catch (_) {}

            status.textContent = mensagem;
            status.hidden = !mensagem;

            resolve();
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

            player = new SpeechSDK.SpeakerAudioDestination();

            player.onAudioStart = () => {
                status.textContent = "Reproduzindo resposta...";
            };

            player.onAudioEnd = () => {
                finalizar("");
            };

            const audio =
                SpeechSDK.AudioConfig.fromSpeakerOutput(player);

            sintetizador = new SpeechSDK.SpeechSynthesizer(
                config,
                audio
            );

            timer = setTimeout(() => {

                finalizar(
                    "Tempo limite do áudio atingido. " +
                    "A resposta escrita está disponível."
                );

            }, 180000);

            sintetizador.speakTextAsync(

                texto,

                resultado => {

                    if (
                        resultado.reason ===
                        SpeechSDK.ResultReason.SynthesizingAudioCompleted
                    ) {

                        console.log("Áudio gerado com sucesso.");

                    } else if (
                        resultado.reason ===
                        SpeechSDK.ResultReason.Canceled
                    ) {

                        const detalhes =
                            SpeechSDK.SpeechSynthesisCancellationDetails
                                .fromResult(resultado);

                        finalizar(
                            "Erro Azure Speech: " +
                            detalhes.errorDetails
                        );

                    } else {

                        finalizar(
                            "Não foi possível gerar o áudio."
                        );
                    }
                },

                erro => {
                    finalizar("Erro de áudio: " + erro);
                }
            );

        } catch (erro) {

            finalizar(
                "Erro na síntese de voz: " +
                erro.message
            );
        }
    });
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