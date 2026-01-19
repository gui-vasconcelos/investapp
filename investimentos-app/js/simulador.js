
// Estado do Simulador
let simuladorState = {
    objetivo: null, // Objetivo "Fundo Geriátrico"
    aporteMedio: 0,
    taxaReal: 0.05, // 5% a.a.
    chart: null
};

// Inicializa o Simulador
async function initSimulador() {
    console.log('[SIMULADOR] initSimulador() CHAMADO - v3.24 debug');

    // Renderizar estrutura da página (se vazio)
    renderSimuladorSection();

    // Tentar carregar dados iniciais
    // Se estiver navegando para a seção, o app.js pode chamar initSimulador novamente ou podemos recarregar dados aqui
    setTimeout(loadSimuladorData, 1000);
}

function renderSimuladorSection() {
    const container = document.getElementById('section-simulador');
    console.log('[SIMULADOR] renderSimuladorSection chamado. Container:', container);

    if (!container) {
        console.warn('[SIMULADOR] Container #section-simulador NÃO ENCONTRADO!');
        return;
    }

    // Force render for debugging
    // if (container.innerHTML.trim().length > 20) return;
    console.log('[SIMULADOR] Renderizando conteúdo HTML...');

    container.innerHTML = `
        <h2 class="section-title">🧮 Simulador FIRE (Independência Financeira)</h2>
        
        <div class="card mb-2xl">
            <div class="card-header">
                <h3 class="card-title">Parâmetros da Simulação</h3>
            </div>
            <div class="card-body">
                <!-- Configurações -->
                <div class="grid grid-cols-3 gap-lg mb-lg">
                    <div class="form-group">
                        <label class="form-label">Objetivo Alvo</label>
                        <div id="simulador-objetivo-nome" class="form-input readonly">Carregando...</div>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Meta</label>
                        <div id="simulador-meta-valor" class="form-input readonly">R$ 0,00</div>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Saldo Atual</label>
                        <div id="simulador-saldo-atual" class="form-input readonly">R$ 0,00</div>
                    </div>
                </div>

                <div class="grid grid-cols-3 gap-lg align-end">
                    <div class="form-group">
                        <label for="inp-aporte-medio" class="form-label">Aporte Mensal Médio</label>
                        <input type="number" id="inp-aporte-medio" class="form-input" value="0" step="100">
                    </div>
                    <div class="form-group">
                        <label for="inp-taxa-real" class="form-label">Taxa Real (% a.a.)</label>
                        <input type="number" id="inp-taxa-real" class="form-input" value="5.0" step="0.1">
                        <small class="form-hint">Acima da inflação</small>
                    </div>
                    <div class="form-group">
                        <button onclick="calcularSimulacao()" class="btn btn-primary w-full">🔄 Recalcular Simulação</button>
                    </div>
                </div>
            </div>
        </div>

        <div class="grid grid-cols-3 gap-lg mb-2xl">
            <div class="card border-l-danger">
                <div class="card-body text-center">
                    <div class="text-sm text-danger mb-xs">Cenário Pessimista (-25%)</div>
                    <div id="res-tempo-baixo" class="text-xl font-bold text-danger mb-xs">--</div>
                    <div id="res-data-baixo" class="text-sm text-muted">--</div>
                </div>
            </div>
            <div class="card border-l-primary">
                <div class="card-body text-center">
                    <div class="text-sm text-primary mb-xs">Cenário Base</div>
                    <div id="res-tempo-medio" class="text-xl font-bold text-primary mb-xs">--</div>
                    <div id="res-data-medio" class="text-sm text-muted">--</div>
                </div>
            </div>
            <div class="card border-l-success">
                <div class="card-body text-center">
                    <div class="text-sm text-success mb-xs">Cenário Otimista (+25%)</div>
                    <div id="res-tempo-alto" class="text-xl font-bold text-success mb-xs">--</div>
                    <div id="res-data-alto" class="text-sm text-muted">--</div>
                </div>
            </div>
        </div>

        <div class="card mb-2xl">
            <div class="card-header">
                <h3 class="card-title">Projeção de Crescimento Patrimonial</h3>
            </div>
            <div class="card-body">
                <div class="chart-container" style="position: relative; height: 400px; width: 100%;">
                    <canvas id="chart-simulador-fire"></canvas>
                </div>
            </div>
        </div>

        <div class="card" id="simulador-milestones" style="display: none;">
            <div class="card-header">
                <h3 class="card-title">🚩 Conquista de Marcos Financeiros (Milestones)</h3>
            </div>
            <div class="card-body overflow-x-auto">
                <table class="table" style="width: 100%; table-layout: fixed;">
                    <thead>
                        <tr>
                            <th class="text-left p-md" style="width: 13%;">Patrimônio</th>
                            <th class="text-center p-md text-danger bg-danger-subtle" style="width: 29%; text-align: center;">Pessimista</th>
                            <th class="text-center p-md text-primary bg-primary-subtle" style="width: 29%; text-align: center;">Base</th>
                            <th class="text-center p-md text-success bg-success-subtle" style="width: 29%; text-align: center;">Otimista</th>
                        </tr>
                    </thead>
                    <tbody id="milestone-table-body">
                        <!-- Gerado via JS -->
                    </tbody>
                </table>
            </div>
        </div>
    `;
}


async function loadSimuladorData() {
    try {
        console.log('[SIMULADOR] Buscando dados...');
        const objetivos = await getObjetivos();

        // Tentar encontrar objetivo "Geriátrico" ou similar
        const keywords = ['geriátrico', 'aposentadoria', 'independência', 'fire'];
        let targetObjetivo = objetivos.find(o =>
            keywords.some(k => o.nome.toLowerCase().includes(k))
        );

        // Se não achar, pega o de maior valor alvo
        if (!targetObjetivo && objetivos.length > 0) {
            targetObjetivo = objetivos.sort((a, b) => b.valorAlvo - a.valorAlvo)[0];
        }

        if (targetObjetivo) {
            // Calcular saldo atual do objetivo
            const investimentos = await getInvestimentos();
            const invsDoObjetivo = investimentos.filter(iv => iv.objetivoId === targetObjetivo.id);
            const saldoAtual = invsDoObjetivo.reduce((sum, i) => sum + (i.valorMercado || i.valorAtual || i.valorInvestido || 0), 0);

            simuladorState.objetivo = targetObjetivo;
            simuladorState.saldoAtual = saldoAtual;

            // Atualizar UI
            document.getElementById('simulador-objetivo-nome').textContent = targetObjetivo.nome;
            document.getElementById('simulador-meta-valor').textContent = formatCurrency(targetObjetivo.valorAlvo);
            document.getElementById('simulador-saldo-atual').textContent = formatCurrency(saldoAtual);

            // Tentar estimar aporte médio (mock ou busca histórica futura)
            // Prioridade: 1. LocalStorage, 2. Estimativa baseada no saldo
            const savedConfig = JSON.parse(localStorage.getItem('investimentos_simulador_config')) || {};

            let aporteInicial = 0;
            let taxaInicial = 5.0;

            if (savedConfig.aporteMedio) {
                aporteInicial = savedConfig.aporteMedio;
            } else {
                // Default: 1% do saldo ou 1000
                aporteInicial = Math.max(1000, Math.floor(saldoAtual * 0.01));
            }

            if (savedConfig.taxaReal) {
                taxaInicial = savedConfig.taxaReal;
            }

            document.getElementById('inp-aporte-medio').value = aporteInicial;
            document.getElementById('inp-taxa-real').value = taxaInicial;

            // Auto calcular
            calcularSimulacao();
        } else {
            const elNome = document.getElementById('simulador-objetivo-nome');
            if (elNome) elNome.textContent = "Nenhum objetivo encontrado";
        }

    } catch (e) {
        console.error('[SIMULADOR] Erro ao carregar dados:', e);
    }
}

// Função de navegação chamada pelo app.js se necessário (se não for via section nativa)
function openSimuladorPage() {
    renderSimuladorSection();
    loadSimuladorData();
}

function calcularSimulacao() {
    if (!simuladorState.objetivo) return;

    const aporteMedio = parseFloat(document.getElementById('inp-aporte-medio').value) || 0;
    const taxaRealAno = parseFloat(document.getElementById('inp-taxa-real').value) || 5;

    // Salvar configuração automaticamente
    localStorage.setItem('investimentos_simulador_config', JSON.stringify({
        aporteMedio: aporteMedio,
        taxaReal: taxaRealAno
    }));

    const taxaMensal = Math.pow(1 + (taxaRealAno / 100), 1 / 12) - 1;

    const saldoInicial = simuladorState.saldoAtual;
    const meta = simuladorState.objetivo.valorAlvo;

    // Cenários
    const cenarios = [
        { nome: 'Pessimista', aporte: aporteMedio * 0.75, color: '#ef4444' }, // -25%
        { nome: 'Base', aporte: aporteMedio, color: '#3b82f6' },              // 100%
        { nome: 'Otimista', aporte: aporteMedio * 1.25, color: '#10b981' }   // +25%
    ];

    const milestonesTargets = [300000, 500000, 750000, 1000000, 2000000, 3000000, 4000000, 5000000, 6000000];
    // Matriz de resultados [scenarioIndex][milestoneIndex] = { meses, data }
    const milestonesResults = Array(3).fill(null).map(() => Array(milestonesTargets.length).fill(null));

    const maxMonths = 1200; // Limite de 100 anos para cobrir milestones distantes
    const hoje = new Date();

    // Dados para o gráfico
    let labels = [];
    let datasets = cenarios.map(c => ({
        label: `${c.nome}`,
        data: [],
        borderColor: c.color,
        backgroundColor: c.color,
        borderWidth: 2,
        fill: false,
        pointRadius: 0
    }));

    // Resultados finais (atingir meta do objetivo)
    let resultadosMeta = [null, null, null];

    // Simulação Mês a Mês
    let saldos = [saldoInicial, saldoInicial, saldoInicial];
    let atingiuMeta = [false, false, false];
    let month = 0;

    // Loop principal
    while (month < maxMonths) {
        const dataFutura = new Date(hoje.getFullYear(), hoje.getMonth() + month, 1);
        const label = dataFutura.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
        labels.push(label);

        // Verifica todos os cenários
        for (let i = 0; i < 3; i++) {
            // Aplica Juros (após o primeiro mês, ou considerar mês 0 como saldo inicial)
            // Lógica antiga: saldos[i] = saldos[i] * (1 + taxaMensal) + cenarios[i].aporte;
            // Ajuste: calcular rendimento E aporte
            saldos[i] = saldos[i] * (1 + taxaMensal) + cenarios[i].aporte;
            datasets[i].data.push(saldos[i]);

            // Checa Meta Principal do Objetivo (Cards Superiores)
            if (!atingiuMeta[i] && saldos[i] >= meta) {
                atingiuMeta[i] = true;
                resultadosMeta[i] = { meses: month + 1, data: dataFutura };
            }

            // Checa Milestones (apenas se ainda não marcado)
            milestonesTargets.forEach((target, mIdx) => {
                if (!milestonesResults[i][mIdx]) {
                    if (saldos[i] >= target) {
                        // Se já começou acima? (month 0 check)
                        if (month === 0 && saldoInicial >= target) {
                            milestonesResults[i][mIdx] = { meses: 0, data: hoje, jaAtingido: true };
                        } else {
                            milestonesResults[i][mIdx] = { meses: month + 1, data: dataFutura };
                        }
                    } else if (saldoInicial >= target) {
                        milestonesResults[i][mIdx] = { meses: 0, data: hoje, jaAtingido: true };
                    }
                }
            });
        }

        month++;

        // Critério de parada: Todos atingiram a meta mais alta (6M) ou limite de tempo
        // Se quisermos parar só quando atingir a meta original dos cards:
        // if (atingiuMeta.every(x => x) && month > Math.max(...resultadosMeta.map(r => r ? r.meses:0)) + 12) ...

        // Mas para ver milestones maiores (6M) precisamos continuar se a meta for menor (ex: 1M)
        const maiorMilestone = milestonesTargets[milestonesTargets.length - 1];
        const todosPassaramMax = saldos.every(s => s >= maiorMilestone);

        if (todosPassaramMax && month > 12) break;
    }

    // Adicionar Linha de Meta (Objetivo Original)
    const metaDataset = {
        label: 'Objetivo',
        data: Array(labels.length).fill(meta),
        borderColor: '#64748b',
        borderDash: [5, 5],
        borderWidth: 2,
        pointRadius: 0,
        fill: false
    };
    datasets.push(metaDataset);

    updateChart(labels, datasets);
    updateResultCards(resultadosMeta);
    renderMilestoneTable(milestonesTargets, milestonesResults);
}

function renderMilestoneTable(targets, results) {
    const tbody = document.getElementById('milestone-table-body');
    const container = document.getElementById('simulador-milestones');
    if (!tbody) return;

    container.style.display = 'block';
    tbody.innerHTML = '';

    targets.forEach((target, idx) => {
        let rowHtml = `
            <tr class="border-b border-light">
                <td class="p-md font-bold text-default text-left" style="width: 13%;">
                    <div>${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: "compact" }).format(target)}</div>
                    <div class="text-xs text-muted font-normal mt-xs">
                        Renda: ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: "compact" }).format((target * 0.04) / 12)}/mês
                    </div>
                </td>
        `;

        // Colunas dos 3 cenários
        const scenarioClasses = [
            'text-danger bg-danger-subtle', // Pessimista
            'text-primary bg-primary-subtle', // Base
            'text-success bg-success-subtle'  // Otimista
        ];

        for (let i = 0; i < 3; i++) {
            const res = results[i][idx];
            let cellContent = '-';
            let cellClass = scenarioClasses[i] + ' opacity-75'; // Default dim state

            if (res) {
                if (res.jaAtingido) {
                    cellContent = '✅'; // Shortened for cleaner table
                    cellClass = scenarioClasses[i] + ' font-bold';
                } else {
                    const dataStr = res.data.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
                    // Calcular anos/meses para exibir de forma amigável
                    const anos = Math.floor(res.meses / 12);
                    const meses = res.meses % 12;
                    let tempoStr = '';
                    if (anos > 0) tempoStr += `${anos}a `;
                    if (meses > 0) tempoStr += `${meses}m`;

                    cellContent = `
                        <div class="font-bold">${dataStr}</div>
                        <div class="text-xs">(${tempoStr.trim()})</div>
                    `;
                    cellClass = scenarioClasses[i];
                }
            } else {
                cellContent = '∞';
            }

            // Using class for styling instead of inline styles
            rowHtml += `<td class="p-sm text-center border-l border-light ${cellClass}" style="width: 29%;">${cellContent}</td>`;
        }

        rowHtml += `</tr>`;
        tbody.insertAdjacentHTML('beforeend', rowHtml);
    });
}

function updateResultCards(resultados) {
    const ids = ['baixo', 'medio', 'alto'];

    resultados.forEach((res, idx) => {
        const divTempo = document.getElementById(`res-tempo-${ids[idx]}`);
        const divData = document.getElementById(`res-data-${ids[idx]}`);

        if (res) {
            const anos = Math.floor(res.meses / 12);
            const meses = res.meses % 12;
            let textoTempo = '';
            if (anos > 0) textoTempo += `${anos} ano${anos > 1 ? 's' : ''}`;
            if (meses > 0) textoTempo += ` ${meses} m${meses > 1 ? 'eses' : 'ês'}`;

            divTempo.textContent = textoTempo.trim();
            divData.textContent = `Em ${res.data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}`;
        } else {
            divTempo.textContent = "Nunca (em 50 anos)";
            divData.textContent = "--";
        }
    });
}

function updateChart(labels, datasets) {
    const ctx = document.getElementById('chart-simulador-fire');
    if (!ctx) return;

    if (simuladorState.chart) {
        simuladorState.chart.destroy();
    }

    simuladorState.chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed.y !== null) {
                                label += new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(context.parsed.y);
                            }
                            return label;
                        }
                    }
                },
                legend: {
                    position: 'bottom'
                }
            },
            scales: {
                y: {
                    beginAtZero: false, // Começa do saldo atual pra dar ênfase
                    ticks: {
                        callback: function (value) {
                            return new Intl.NumberFormat('pt-BR', {
                                style: 'currency',
                                currency: 'BRL',
                                notation: "compact",
                                compactDisplay: "short"
                            }).format(value);
                        }
                    }
                },
                x: {
                    ticks: {
                        maxTicksLimit: 12 // Limita labels no eixo X
                    }
                }
            }
        }
    });
}

// Expor para global se necessário
window.initSimulador = initSimulador;
