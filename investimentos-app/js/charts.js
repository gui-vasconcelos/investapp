// Gráficos com Chart.js

let chartDistribuicao = null;
let chartRentabilidade = null;
let chartEvolucao = null;

// Configuração padrão dos gráficos
Chart.defaults.color = '#9ca3af';
Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.1)';

// 1. Gráfico de Distribuição: Atual vs Ideal (Barras Comparativas)
function createChartDistribuicao(investimentos, configuracoes) {
    const ctx = document.getElementById('chart-distribuicao');
    if (!ctx) return;

    // Calcular totais
    const patrimonioTotal = investimentos.reduce((sum, inv) => sum + (inv.valorMercado || inv.valorInvestido || inv.valorAtual || 0), 0);

    // Agrupar atual por categoria
    const atualPorCategoria = {};
    investimentos.forEach(inv => {
        const cat = inv.categoria || 'Outros';
        if (!atualPorCategoria[cat]) atualPorCategoria[cat] = 0;
        atualPorCategoria[cat] += (inv.valorMercado || inv.valorInvestido || inv.valorAtual || 0);
    });

    // Obter percentuais ideais (agrupados por categoria se necessário)
    // As configurações podem ter porcentagens por produto, precisamos agregar por categoria
    // OU se o setup já salva por categoria. O setup anterior salvava por produto.
    // Vamos usar a constante global de categorias se disponível ou inferir.

    // Mapeamento simplificado de Ideal por Categoria (baseado no que foi implementado no Setup)
    // No setup.js calculamos isso dinamicamente. Aqui vamos tentar reconstruir ou usar o que estiver no config.
    // Assumindo que config tem 'porcentagensIdeais' por produto.
    const idealPorCategoria = {};
    const porcentagensIdeais = configuracoes?.porcentagensIdeais || {};

    // Precisamos saber a categoria de cada produto ideal.
    // O objeto PRODUTOS_POR_CATEGORIA deve estar disponível globalmente (loaded in index.html form produtos.js)
    if (typeof PRODUTOS_POR_CATEGORIA !== 'undefined') {
        Object.entries(PRODUTOS_POR_CATEGORIA).forEach(([cat, produtos]) => {
            if (cat === 'Previdência') return; // Ignorar previdência no ideal
            idealPorCategoria[cat] = 0;
            produtos.forEach(prod => {
                if (porcentagensIdeais[prod]) {
                    idealPorCategoria[cat] += parseFloat(porcentagensIdeais[prod]);
                }
            });
        });
    }

    // Preparar dados para o gráfico
    // Usar categorias que tem saldo ou ideal definido
    const todasCategorias = new Set([...Object.keys(atualPorCategoria), ...Object.keys(idealPorCategoria)]);
    todasCategorias.delete('Previdência'); // Remover previdência da comparação de wallet allocation geralmente
    // (Mas se o usuário quiser ver previdência na pizza atual... O pedido foi para excluir do calculo de % ideal no setup)
    // Vamos manter na visualização 'Atual' mas Ideal será 0 ou N/A.

    const labels = Array.from(todasCategorias).sort();

    const dataAtual = labels.map(cat => {
        const val = atualPorCategoria[cat] || 0;
        return patrimonioTotal > 0 ? (val / patrimonioTotal * 100) : 0;
    });

    const dataIdeal = labels.map(cat => idealPorCategoria[cat] || 0);

    if (chartDistribuicao) {
        chartDistribuicao.destroy();
    }

    chartDistribuicao = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Atual (%)',
                    data: dataAtual,
                    backgroundColor: 'rgba(59, 130, 246, 0.8)', // Azul
                    borderColor: 'rgba(59, 130, 246, 1)',
                    borderWidth: 1,
                    barPercentage: 0.7,
                    categoryPercentage: 0.8
                },
                {
                    label: 'Ideal (%)',
                    data: dataIdeal,
                    backgroundColor: 'rgba(16, 185, 129, 0.8)', // Verde
                    borderColor: 'rgba(16, 185, 129, 1)',
                    borderWidth: 1,
                    barPercentage: 0.7,
                    categoryPercentage: 0.8
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return `${context.dataset.label}: ${context.parsed.y.toFixed(1)}%`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: { display: true, text: 'Porcentagem (%)' },
                    grid: { color: 'rgba(255, 255, 255, 0.05)' }
                },
                x: {
                    grid: { display: false }
                }
            }
        }
    });
}

// 2. Gráfico de Rentabilidade por Categoria
function createChartRentabilidade(investimentos, configuracoes) {
    const ctx = document.getElementById('chart-rentabilidade');
    if (!ctx) return;

    // Calcular rentabilidade por categoria
    const dadosPorCategoria = {};

    investimentos.forEach(inv => {
        const cat = inv.categoria || 'Outros';
        if (!dadosPorCategoria[cat]) dadosPorCategoria[cat] = { investido: 0, mercado: 0 };

        dadosPorCategoria[cat].investido += (inv.valorInvestido || inv.valorAtual || 0); // Fallback para valorAtual antigo como investido
        dadosPorCategoria[cat].mercado += (inv.valorMercado || inv.valorInvestido || inv.valorAtual || 0);
    });

    const labels = Object.keys(dadosPorCategoria).filter(cat => dadosPorCategoria[cat].investido > 0);
    const rentabilidades = labels.map(cat => {
        const d = dadosPorCategoria[cat];
        return ((d.mercado - d.investido) / d.investido) * 100;
    });

    // Benchmark (Selic)
    // Se configuracoes.selicAnual existe, podemos traçar uma linha
    const selic = parseFloat(configuracoes?.selicAnual || 10.75); // Default atual aprox
    const selicData = labels.map(() => selic); // Linha constante

    if (chartRentabilidade) {
        chartRentabilidade.destroy();
    }

    chartRentabilidade = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Rentabilidade (%)',
                    data: rentabilidades,
                    backgroundColor: rentabilidades.map(r => r >= 0 ? 'rgba(34, 197, 94, 0.8)' : 'rgba(239, 68, 68, 0.8)'),
                    borderColor: rentabilidades.map(r => r >= 0 ? '#16a34a' : '#dc2626'),
                    borderWidth: 1,
                    order: 2
                },
                {
                    label: 'Selic Anual (Ref)',
                    data: selicData,
                    type: 'line',
                    borderColor: '#f59e0b', // Amber/Yellow
                    borderDash: [5, 5],
                    pointRadius: 0,
                    borderWidth: 2,
                    fill: false,
                    order: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return `${context.dataset.label}: ${context.parsed.y.toFixed(2)}%`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' }
                },
                x: {
                    grid: { display: false }
                }
            }
        }
    });
}

// 3. Gráfico de Evolução Patrimonial (Mantendo lógica original + melhorias)
function createChartEvolucao(aportes, investimentos, users = []) {
    const ctx = document.getElementById('chart-evolucao');
    if (!ctx) return;

    if (chartEvolucao) {
        chartEvolucao.destroy();
    }

    const userNames = new Set();
    const userMap = {};
    users.forEach(u => {
        const nome = (u.displayName || u.email.split('@')[0]).split(' ')[0];
        userMap[u.id] = nome;
    });

    const now = new Date();
    const mesesCount = 12;
    const tempData = [];

    for (let i = mesesCount - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const mesLabel = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
        const startOfMonth = new Date(d.getFullYear(), d.getMonth(), 1);
        const endOfMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);

        // Calcular Patrimônio (usando historicoValores se possível seria ideal, mas complexo.
        // Por hora, usamos a lógica de acumulação baseada no valor atual, O QUE PODE SER IMPRECISO para o passado.
        // MELHORIA FUTURA: Usar snapshots do historicoValores)

        let totalPatrimonio = 0;
        investimentos.forEach(inv => {
            const dataInv = inv.dataAquisicao?.toDate() || new Date(inv.dataAquisicao);
            if (dataInv <= endOfMonth) {
                // Se tiver historico, tentar pegar o valor na data. Se não, usa o atual (impreciso para passado)
                // Simplificação atual: valorAtual
                totalPatrimonio += (inv.valorMercado || inv.valorInvestido || inv.valorAtual || 0);
            }
        });

        // Aportes no mês
        const aportesNoMes = {};
        aportes.forEach(ap => {
            const dataAp = ap.data?.toDate() || new Date(ap.data);
            if (dataAp >= startOfMonth && dataAp <= endOfMonth) {
                const uid = ap.userId;
                const nome = userMap[uid] || 'Outros';
                userNames.add(nome);
                if (!aportesNoMes[nome]) aportesNoMes[nome] = 0;

                const valor = parseFloat(ap.valor || 0);
                if (ap.tipo === 'aporte') aportesNoMes[nome] += valor;
                else aportesNoMes[nome] -= valor;
            }
        });

        tempData.push({
            label: mesLabel,
            patrimonio: totalPatrimonio,
            aportes: aportesNoMes
        });
    }

    const datasets = [];

    datasets.push({
        type: 'line',
        label: 'Patrimônio Total',
        data: tempData.map(t => t.patrimonio),
        borderColor: '#3b82f6',
        backgroundColor: '#3b82f6',
        borderWidth: 3,
        pointRadius: 4,
        tension: 0.3,
        yAxisID: 'y',
        order: 0,
        fill: false
    });

    const sortedUserNames = Array.from(userNames).sort();
    sortedUserNames.forEach(nome => {
        const dataUser = tempData.map(t => t.aportes[nome] || 0);
        // Gerar cor (hardcoded simple hash function locais ou importar)
        // Usar cores fixas simples para evitar complexidade de importar helper
        const color = generateUserColorsChart(nome).background;

        datasets.push({
            type: 'bar',
            label: `Aportes (${nome})`,
            data: dataUser,
            backgroundColor: color,
            borderColor: color, // border same as bg for bars
            borderWidth: 1,
            yAxisID: 'y1',
            stack: 'aportes',
            order: 1
        });
    });

    chartEvolucao = new Chart(ctx, {
        type: 'bar', // Base type bar for mixed chart
        data: {
            labels: tempData.map(t => t.label),
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            scales: {
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: { display: true, text: 'Patrimônio', color: '#9ca3af' },
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#9ca3af' }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: { display: true, text: 'Aportes Mensais', color: '#9ca3af' },
                    grid: { drawOnChartArea: false },
                    stacked: true,
                    ticks: { color: '#9ca3af' }
                },
                x: {
                    stacked: true,
                    grid: { display: false },
                    ticks: { color: '#9ca3af' }
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            let label = context.dataset.label || '';
                            if (label) label += ': ';
                            if (context.parsed.y !== null) {
                                label += new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', compactDisplay: 'short' }).format(context.parsed.y);
                            }
                            return label;
                        }
                    }
                }
            }
        }
    });
}

// Helper local para cores
function generateUserColorsChart(name) {
    if (!name) return { background: '#cbd5e1' };
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const h = Math.abs(hash) % 360;
    return { background: `hsla(${h}, 70%, 60%, 0.8)` };
}

// Atualizar todos os gráficos
function updateCharts(investimentos, aportes, users = [], configuracoes = {}) {
    createChartDistribuicao(investimentos, configuracoes);
    createChartRentabilidade(investimentos, configuracoes);
    createChartEvolucao(aportes, investimentos, users);
}

