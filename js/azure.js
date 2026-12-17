
const azureEndpoint =
    "https://ConectaChatGPTSENAI.openai.azure.com/openai/v1/chat/completions";

const azureModelo = "gpt-4.1-mini";

// Chave mantida somente na memória
let azureChave = "";

function configurarChaveAzure(chave) {
    azureChave = chave.trim();
}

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