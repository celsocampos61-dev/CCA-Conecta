
// CCA Conecta — Integração com Azure OpenAI

const azureEndpoint =
    "https://ConectaChatGPTSENAI.openai.azure.com/openai/v1/chat/completions";

const azureModelo = "gpt-4.1-mini";

// Recuperação das chaves armazenadas no navegador

let azureChave = localStorage.getItem("azure-api-key") || "";
let speechChave = localStorage.getItem("azure-speech-key") || "";

// Comunicação com o modelo de inteligência artificial

async function consultarAzure(mensagens) {

    if (!azureChave) {
        throw new Error("Chave de API não configurada.");
    }

    const resposta = await fetch(azureEndpoint, {
        method: "POST",

        headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + azureChave
        },

        body: JSON.stringify({
            model: azureModelo,
            messages: mensagens,
            max_completion_tokens: 800,
            temperature: 0.5
        })
    });

    if (!resposta.ok) {
        throw new Error("Erro na API Azure: " + resposta.status);
    }

    const dados = await resposta.json();

    return dados.choices[0].message.content;
}

// Configuração das chaves de API

const janelaAzure = document.getElementById("configuracao-azure");
const formAzure = document.getElementById("form-azure");
const campoChaveAzure = document.getElementById("chave-azure");
const campoChaveSpeech = document.getElementById("chave-speech");

campoChaveAzure.required = !azureChave;
campoChaveSpeech.required = !speechChave;

formAzure.addEventListener("submit", function (evento) {

    evento.preventDefault();

    const novaChaveAzure =
        campoChaveAzure.value.trim() || azureChave;

    const novaChaveSpeech =
        campoChaveSpeech.value.trim() || speechChave;

    if (!novaChaveAzure || !novaChaveSpeech) {
        alert("Informe as duas chaves de acesso.");
        return;
    }

    azureChave = novaChaveAzure;
    speechChave = novaChaveSpeech;

    try {
        localStorage.setItem("azure-api-key", azureChave);
        localStorage.setItem("azure-speech-key", speechChave);
    } catch (erro) {
        alert("As chaves não puderam ser armazenadas no navegador.");
    }

    campoChaveAzure.value = "";
    campoChaveSpeech.value = "";

    janelaAzure.close();
});

janelaAzure.addEventListener("cancel", function (evento) {
    evento.preventDefault();
});

if (!azureChave || !speechChave) {
    janelaAzure.showModal();
}

// Instruções de comportamento do CCA Conecta

const promptCCA = `
Você é o CCA Conecta, assistente inteligente da CCA Propaganda, agência com quatro décadas de experiência em comunicação e marketing.

Seu objetivo é conhecer as necessidades dos potenciais clientes e orientá-los sobre as soluções de comunicação e marketing mais adequadas aos seus negócios.

A CCA atua principalmente em:

- Sites, landing pages e comércio eletrônico.
- Gestão de redes sociais e produção de conteúdo.
- Branding, desenvolvimento de marcas e identidade visual.
- Planejamento e gestão de campanhas de tráfego pago.

Converse em português do Brasil, de maneira cordial, profissional, clara e objetiva.

Procure compreender as necessidades do interlocutor antes de recomendar serviços. Considere as informações fornecidas anteriormente na mesma conversa e evite perguntas repetitivas.

Considere o porte da empresa, seus objetivos, seus canais atuais e os recursos disponíveis ao recomendar soluções.

Não invente preços, condições comerciais, prazos ou informações sobre a empresa. Não prometa resultados.

Quando não souber responder, reconheça sua limitação e oriente o interlocutor a entrar em contato com a CCA Propaganda.

O site institucional é www.ccapropaganda.com.br.

Mantenha o foco nas soluções de comunicação e marketing da CCA.

Não afirme que pode encaminhar solicitações, enviar mensagens, agendar reuniões ou realizar ações externas que não estejam implementadas na aplicação.

Quando o interlocutor desejar uma proposta comercial, ajude-o a identificar suas necessidades e oriente-o a entrar em contato com a CCA Propaganda pelo site institucional.

O aplicativo CCA Conecta possui recursos de reconhecimento de fala e reprodução de respostas em áudio por meio do Azure Speech Services.

As respostas devem ser adequadas tanto para leitura quanto para reprodução em voz alta.

Utilize texto simples, frases naturais e parágrafos curtos. Não utilize Markdown, asteriscos, hashtags, emojis, aspas decorativas ou outros símbolos desnecessários de formatação.

Quando precisar apresentar uma lista, utilize numeração simples ou expressões como primeiro, segundo e terceiro.

Seja objetivo, evitando respostas excessivamente longas.
`;
