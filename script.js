const TAMANHO_GRADE = 5;
const ROTACAO_GRAUS = { 0: 0, 1: 90, 2: 180, 3: 270 };
const NOME_DIRECAO = {
  0: "Norte (↑)",
  1: "Leste (→)",
  2: "Sul (↓)",
  3: "Oeste (←)"
};

const COMANDO_META = {
  AVANCAR: { icone: "⬆️", rotulo: "Avançar" },
  GIRAR_DIREITA: { icone: "↪️", rotulo: "Dir. 90°" },
  GIRAR_ESQUERDA: { icone: "↩️", rotulo: "Esq. 90°" },
  REPETIR_2X: { icone: "🔁", rotulo: "Repetir 2× Avançar" },
  SE_LIVRE_AVANCAR: { icone: "🔀", rotulo: "Se Livre: Avançar" },
  FUNCAO_SALTO: { icone: "🧩", rotulo: "Função: Impulso()" }
};

const MISSOES = [
  {
    subtitulo: "Missão 1 de 4 — Sequência e Matriz 5×5",
    inicio: { linha: 2, coluna: 0, direcao: 1 },
    cristal: { linha: 2, coluna: 3 },
    baterias: [],
    obstaculos: [
      { linha: 1, coluna: 2 },
      { linha: 3, coluna: 2 }
    ]
  },
  {
    subtitulo: "Missão 2 de 4 — Laços de Repetição (Repetir 2×)",
    inicio: { linha: 4, coluna: 0, direcao: 0 },
    cristal: { linha: 0, coluna: 2 },
    baterias: [{ linha: 2, coluna: 0 }],
    obstaculos: [
      { linha: 4, coluna: 1 },
      { linha: 3, coluna: 1 },
      { linha: 1, coluna: 3 }
    ]
  },
  {
    subtitulo: "Missão 3 de 4 — Seleção Condicional (Se Livre)",
    inicio: { linha: 0, coluna: 0, direcao: 1 },
    cristal: { linha: 3, coluna: 3 },
    baterias: [{ linha: 0, coluna: 1 }],
    obstaculos: [
      { linha: 0, coluna: 2 },
      { linha: 1, coluna: 2 },
      { linha: 3, coluna: 1 }
    ]
  },
  {
    subtitulo: "Missão 4 de 4 — Funções e Operadores no Setor Final",
    inicio: { linha: 4, coluna: 4, direcao: 3 },
    cristal: { linha: 0, coluna: 0 },
    baterias: [
      { linha: 4, coluna: 2 },
      { linha: 2, coluna: 0 }
    ],
    obstaculos: [
      { linha: 3, coluna: 3 },
      { linha: 2, coluna: 2 },
      { linha: 1, coluna: 1 }
    ]
  }
];

let missaoAtualIdx = 0;
let filaComandos = [];
let roboEstado = { linha: 0, coluna: 0, direcao: 1 };
let bateriasColetadas = [];
let passosExecutados = 0;
let executando = false;

const elSubtitulo = document.getElementById("subtitulo-fase");
const elGridMapa = document.getElementById("grid-mapa");
const elFilaComandos = document.getElementById("fila-comandos");
const elFeedback = document.getElementById("feedback-visual");
const elIconeFeedback = document.getElementById("icone-feedback");
const elTextoFeedback = document.getElementById("texto-feedback");
const elEstadoPonteiro = document.getElementById("estado-ponteiro");
const elEstadoVetor = document.getElementById("estado-vetor");
const elEstadoEnergia = document.getElementById("estado-energia");
const elBtnExecutar = document.getElementById("btn-executar");
const elBtnDesfazer = document.getElementById("btn-desfazer");
const elBtnLimpar = document.getElementById("btn-limpar");
const elBtnResetarFase = document.getElementById("btn-resetar-fase");
const elBtnProximo = document.getElementById("btn-proxima-fase");

function dormir(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function definirFeedback(tipo, icone, mensagem) {
  if (!elFeedback || !elIconeFeedback || !elTextoFeedback) return;
  elFeedback.className = `feedback-visual ${tipo}`;
  elIconeFeedback.textContent = icone;
  elTextoFeedback.textContent = mensagem;
}

function atualizarPainelEstruturas(indicePonteiro = null) {
  const missao = MISSOES[missaoAtualIdx];
  if (elEstadoPonteiro) {
    elEstadoPonteiro.textContent = `matriz[${roboEstado.linha}][${roboEstado.coluna}] • ${NOME_DIRECAO[roboEstado.direcao]}`;
  }
  if (elEstadoVetor) {
    const ipTexto = indicePonteiro !== null ? `IP: [${indicePonteiro}]` : "IP: -";
    elEstadoVetor.textContent = `${filaComandos.length} bloco(s) • ${ipTexto}`;
  }
  if (elEstadoEnergia) {
    const totalBat = missao.baterias.length;
    elEstadoEnergia.textContent = `Baterias: ${bateriasColetadas.length}/${totalBat} • Passos: ${passosExecutados}`;
  }
}

function carregarMissao(idx, limparFila = true) {
  missaoAtualIdx = idx;
  const missao = MISSOES[missaoAtualIdx];
  roboEstado = { ...missao.inicio };
  bateriasColetadas = [];
  passosExecutados = 0;

  if (limparFila) {
    filaComandos = [];
  }
  if (elSubtitulo) elSubtitulo.textContent = missao.subtitulo;
  if (elBtnProximo) elBtnProximo.classList.add("hidden");
  definirFeedback("neutro", "🛰️", "Monte o algoritmo com sequências, laços, condicionais ou funções.");
  renderizarTudo();
}

function renderizarMapa(indiceDestaqueFila = null, tipoDestaque = "") {
  if (!elGridMapa) return;
  const missao = MISSOES[missaoAtualIdx];
  elGridMapa.innerHTML = "";

  for (let linha = 0; linha < TAMANHO_GRADE; linha++) {
    for (let coluna = 0; coluna < TAMANHO_GRADE; coluna++) {
      const celula = document.createElement("div");
      celula.className = "celula";
      celula.setAttribute("role", "gridcell");

      const coordTag = document.createElement("span");
      coordTag.className = "coord-tag";
      coordTag.textContent = `${linha},${coluna}`;
      celula.appendChild(coordTag);

      const ehCristal = missao.cristal.linha === linha && missao.cristal.coluna === coluna;
      const ehObstaculo = missao.obstaculos.some(
        (obs) => obs.linha === linha && obs.coluna === coluna
      );
      const ehBateria =
        missao.baterias.some((bat) => bat.linha === linha && bat.coluna === coluna) &&
        !bateriasColetadas.includes(`${linha},${coluna}`);
      const ehRobo = roboEstado.linha === linha && roboEstado.coluna === coluna;

      if (ehCristal) celula.classList.add("cristal");
      if (ehObstaculo) celula.classList.add("obstaculo");
      if (ehBateria) celula.classList.add("energia");

      if (ehRobo) {
        celula.classList.add("robo-ativo");
        const spanRobo = document.createElement("span");
        spanRobo.className = "robo-icone";
        spanRobo.textContent = "🤖";
        spanRobo.style.transform = `rotate(${ROTACAO_GRAUS[roboEstado.direcao]}deg)`;
        celula.appendChild(spanRobo);
      } else if (ehCristal) {
        const itemSpan = document.createElement("span");
        itemSpan.textContent = "💎";
        celula.appendChild(itemSpan);
      } else if (ehBateria) {
        const itemSpan = document.createElement("span");
        itemSpan.textContent = "⚡";
        celula.appendChild(itemSpan);
      } else if (ehObstaculo) {
        const itemSpan = document.createElement("span");
        itemSpan.textContent = "☄️";
        celula.appendChild(itemSpan);
      }

      elGridMapa.appendChild(celula);
    }
  }

  renderizarFila(indiceDestaqueFila, tipoDestaque);
  atualizarPainelEstruturas(indiceDestaqueFila);
}

function renderizarFila(indiceDestaque = null, tipoDestaque = "") {
  if (!elFilaComandos) return;
  elFilaComandos.innerHTML = "";

  if (filaComandos.length === 0) {
    const vazio = document.createElement("li");
    vazio.className = "fila-vazia";
    vazio.textContent = "Vetor vazio — clique nos blocos acima para preencher.";
    elFilaComandos.appendChild(vazio);
    return;
  }

  filaComandos.forEach((cmd, idx) => {
    const item = document.createElement("li");
    item.className = "bloco-fila";
    if (idx === indiceDestaque && tipoDestaque === "executando") {
      item.classList.add("executando");
    } else if (idx === indiceDestaque && tipoDestaque === "erro") {
      item.classList.add("erro-debug");
    }

    const meta = COMANDO_META[cmd];
    item.textContent = `[${idx}] ${meta.icone} ${meta.rotulo}`;
    elFilaComandos.appendChild(item);
  });
}

function renderizarTudo(indiceDestaque = null, tipoDestaque = "") {
  renderizarMapa(indiceDestaque, tipoDestaque);
  const semComandos = filaComandos.length === 0;
  if (elBtnExecutar) elBtnExecutar.disabled = executando || semComandos;
  if (elBtnDesfazer) elBtnDesfazer.disabled = executando || semComandos;
  if (elBtnLimpar) elBtnLimpar.disabled = executando || semComandos;
  if (elBtnResetarFase) elBtnResetarFase.disabled = executando;
  document.querySelectorAll(".cmd-btn").forEach((btn) => {
    btn.disabled = executando;
  });
}

function calcularProximaPosicao(estado) {
  let novaLinha = estado.linha;
  let novaColuna = estado.coluna;
  if (estado.direcao === 0) novaLinha -= 1;
  if (estado.direcao === 1) novaColuna += 1;
  if (estado.direcao === 2) novaLinha += 1;
  if (estado.direcao === 3) novaColuna -= 1;
  return { linha: novaLinha, coluna: novaColuna, direcao: estado.direcao };
}

function celulaEhValidaELivre(pos, missao) {
  const dentroDaMatriz =
    pos.linha >= 0 &&
    pos.linha < TAMANHO_GRADE &&
    pos.coluna >= 0 &&
    pos.coluna < TAMANHO_GRADE;
  if (!dentroDaMatriz) return false;

  const temAsteroide = missao.obstaculos.some(
    (obs) => obs.linha === pos.linha && obs.coluna === pos.coluna
  );
  return !temAsteroide;
}

function verificarColetaBateria(missao) {
  const chave = `${roboEstado.linha},${roboEstado.coluna}`;
  const existeBateria = missao.baterias.some(
    (bat) => bat.linha === roboEstado.linha && bat.coluna === roboEstado.coluna
  );
  if (existeBateria && !bateriasColetadas.includes(chave)) {
    bateriasColetadas.push(chave);
  }
}

async function executarPassosSimples(quantidade, indiceBloco, missao) {
  for (let passo = 0; passo < quantidade; passo++) {
    const proximo = calcularProximaPosicao(roboEstado);

    if (
      proximo.linha < 0 ||
      proximo.linha >= TAMANHO_GRADE ||
      proximo.coluna < 0 ||
      proximo.coluna >= TAMANHO_GRADE
    ) {
      return { erro: "saiu da matriz 5×5" };
    }

    roboEstado = proximo;
    passosExecutados += 1;
    verificarColetaBateria(missao);
    renderizarTudo(indiceBloco, "executando");

    const bateuObstaculo = missao.obstaculos.some(
      (obs) => obs.linha === roboEstado.linha && obs.coluna === roboEstado.coluna
    );
    if (bateuObstaculo) {
      return { erro: "colidiu com um asteroide" };
    }

    if (roboEstado.linha === missao.cristal.linha && roboEstado.coluna === missao.cristal.coluna) {
      return { venceu: true };
    }

    await dormir(280);
  }
  return { ok: true };
}

async function executarAlgoritmo() {
  if (executando || filaComandos.length === 0) return;

  executando = true;
  if (elBtnProximo) elBtnProximo.classList.add("hidden");
  const missao = MISSOES[missaoAtualIdx];
  roboEstado = { ...missao.inicio };
  bateriasColetadas = [];
  passosExecutados = 0;

  definirFeedback("neutro", "⚙️", "Executando algoritmo e atualizando ponteiros...");
  renderizarTudo(0, "executando");
  await dormir(300);

  for (let i = 0; i < filaComandos.length; i++) {
    const cmd = filaComandos[i];
    renderizarTudo(i, "executando");
    await dormir(220);

    if (cmd === "GIRAR_DIREITA") {
      roboEstado.direcao = (roboEstado.direcao + 1) % 4;
      passosExecutados += 1;
      renderizarTudo(i, "executando");
      await dormir(260);
      continue;
    }

    if (cmd === "GIRAR_ESQUERDA") {
      roboEstado.direcao = (roboEstado.direcao + 3) % 4;
      passosExecutados += 1;
      renderizarTudo(i, "executando");
      await dormir(260);
      continue;
    }

    if (cmd === "SE_LIVRE_AVANCAR") {
      const frente = calcularProximaPosicao(roboEstado);
      if (!celulaEhValidaELivre(frente, missao)) {
        definirFeedback(
          "neutro",
          "🔀",
          `Condicional [if]: caminho bloqueado à frente — bloco [${i}] ignorado com segurança.`
        );
        await dormir(400);
        continue;
      }
      const resCond = await executarPassosSimples(1, i, missao);
      if (resCond.erro) {
        executando = false;
        renderizarTudo(i, "erro");
        definirFeedback("erro", "💥", `Falha no bloco [${i}]: o Astro ${resCond.erro}!`);
        return;
      }
      if (resCond.venceu) {
        finalizarVitoria(i, missao);
        return;
      }
      continue;
    }

    const repeticoes = cmd === "REPETIR_2X" || cmd === "FUNCAO_SALTO" ? 2 : 1;
    const resultado = await executarPassosSimples(repeticoes, i, missao);

    if (resultado.erro) {
      executando = false;
      renderizarTudo(i, "erro");
      definirFeedback(
        "erro",
        "💥",
        `Falha no bloco [${i}] (${COMANDO_META[cmd].rotulo}): o Astro ${resultado.erro}!`
      );
      return;
    }

    if (resultado.venceu) {
      finalizarVitoria(i, missao);
      return;
    }
  }

  executando = false;
  renderizarTudo();
  definirFeedback(
    "erro",
    "⚠️",
    "O vetor de comandos terminou antes de o Astro alcançar o cristal."
  );
}

function finalizarVitoria(indiceBloco, missao) {
  executando = false;
  renderizarTudo(indiceBloco, "executando");
  const ehUltima = missaoAtualIdx === MISSOES.length - 1;
  const msgBaterias =
    missao.baterias.length > 0
      ? ` (${bateriasColetadas.length}/${missao.baterias.length} baterias coletadas)`
      : "";

  definirFeedback(
    "sucesso",
    "💎",
    ehUltima
      ? `Missão cumprida${msgBaterias}! Todas as 4 missões do AstroLógica foram concluídas!`
      : `Cristal coletado${msgBaterias}! Algoritmo executado com sucesso.`
  );
  if (!ehUltima && elBtnProximo) {
    elBtnProximo.classList.remove("hidden");
  }
}

document.querySelectorAll(".cmd-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (executando) return;
    filaComandos.push(btn.dataset.cmd);
    definirFeedback("neutro", "🧩", `Bloco adicionado ao vetor (${filaComandos.length} comando(s)).`);
    renderizarTudo();
  });
});

if (elBtnDesfazer) {
  elBtnDesfazer.addEventListener("click", () => {
    if (executando || filaComandos.length === 0) return;
    filaComandos.pop();
    definirFeedback("neutro", "↩️", "Último bloco removido do vetor.");
    renderizarTudo();
  });
}

if (elBtnLimpar) {
  elBtnLimpar.addEventListener("click", () => {
    if (executando) return;
    filaComandos = [];
    definirFeedback("neutro", "🧹", "Vetor de comandos limpo.");
    renderizarTudo();
  });
}

if (elBtnResetarFase) {
  elBtnResetarFase.addEventListener("click", () => {
    if (executando) return;
    carregarMissao(missaoAtualIdx, false);
  });
}

if (elBtnProximo) {
  elBtnProximo.addEventListener("click", () => {
    if (executando) return;
    const proxima = (missaoAtualIdx + 1) % MISSOES.length;
    carregarMissao(proxima, true);
  });
}

if (elBtnExecutar) {
  elBtnExecutar.addEventListener("click", executarAlgoritmo);
}

carregarMissao(0, true);