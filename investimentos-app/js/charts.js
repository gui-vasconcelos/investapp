// Gráficos com Chart.js

let chartCategoria = null;
let chartEvolucao = null;

// Configuração padrão dos gráficos
Chart.defaults.color = '#9ca3af';
Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.1)';

// Criar gráfico de distribuição por categoria
function createChartCategoria(investimentos) {
    const ctx = document.getElementById('chart-categoria');
    if (!ctx) return;

    // Agrupar por categoria
    const categorias = {};
    investimentos.forEach(inv => {
        const cat = inv.categoria || 'Outros';
        if (!categorias[cat]) categorias[cat] = 0;
        categorias[cat] += inv.valorAtual || 0;
    });

    const labels = Object.keys(categorias);
    const data = Object.values(categorias);

    // Cores vibrantes para cada categoria
    const colors = [
        'rgba(59, 130, 246, 0.8)',
        'rgba(34, 197, 94, 0.8)',
        'rgba(251, 191, 36, 0.8)',
        'rgba(239, 68, 68, 0.8)',
        'rgba(168, 85, 247, 0.8)',
        'rgba(236, 72, 153, 0.8)',
        'rgba(14, 165, 233, 0.8)',
        'rgba(245, 158, 11, 0.8)'
    ];

    if (chartCategoria) {
        chartCategoria.destroy();
    }

    chartCategoria = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors,
                borderWidth: 2,
                borderColor: '#1f2937'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        padding: 15,
                        font: {
                            size: 12
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            const label = context.label || '';
                            const value = new Intl.NumberFormat('pt-BR', {
                                style: 'currency',
                                currency: 'BRL'
                            }).format(context.parsed);
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

// Criar gráfico de evolução patrimonial
function createChartEvolucao(aportes, investimentos) {
    const ctx = document.getElementById('chart-evolucao');
    if (!ctx) return;

    // Gerar dados de evolução dos últimos 6 meses
    const meses = [];
    const valores = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
        const data = new Date(now.getFullYear(), now.getMonth() - i, 1);
        meses.push(data.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }));

        // Calcular valor total até essa data
        let valorTotal = 0;

        // Somar investimentos criados antes dessa data
        investimentos.forEach(inv => {
            const dataInv = inv.dataAquisicao?.toDate() || new Date(inv.dataAquisicao);
            if (dataInv <= data) {
                valorTotal += inv.valorAtual || 0;
            }
        });

        valores.push(valorTotal);
    }

    if (chartEvolucao) {
        chartEvolucao.destroy();
    }

    chartEvolucao = new Chart(ctx, {
        type: 'line',
        data: {
            labels: meses,
            datasets: [{
                label: 'Patrimônio Total',
                data: valores,
                borderColor: 'rgba(59, 130, 246, 1)',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointBackgroundColor: 'rgba(59, 130, 246, 1)',
                pointBorderColor: '#1f2937',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return new Intl.NumberFormat('pt-BR', {
                                style: 'currency',
                                currency: 'BRL'
                            }).format(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function (value) {
                            return new Intl.NumberFormat('pt-BR', {
                                style: 'currency',
                                currency: 'BRL',
                                notation: 'compact',
                                compactDisplay: 'short'
                            }).format(value);
                        }
                    }
                }
            }
        }
    });
}

// Atualizar todos os gráficos
function updateCharts(investimentos, aportes) {
    createChartCategoria(investimentos);
    createChartEvolucao(aportes, investimentos);
}
