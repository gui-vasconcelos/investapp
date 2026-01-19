// Dashboard Logic

let dashboardData = {
  investimentos: [],
  aportes: [],
  objetivos: [],
  configuracoes: {}
};

// Inicializar dashboard
async function initDashboard() {
  try {
    console.log('Iniciando carregamento do dashboard...');

    // Carregar dados com proteção contra falhas individuais
    try {
      dashboardData.investimentos = await getInvestimentos() || [];
    } catch (e) {
      console.error('Erro ao carregar investimentos:', e);
      dashboardData.investimentos = [];
    }

    try {
      dashboardData.aportes = await getAllAportes() || [];
    } catch (e) {
      console.error('Erro ao carregar aportes:', e);
      dashboardData.aportes = [];
    }

    try {
      dashboardData.objetivos = await getObjetivos() || [];
    } catch (e) {
      console.error('Erro ao carregar objetivos:', e);
      dashboardData.objetivos = [];
    }

    // Carregar configurações com fallback
    try {
      const familyId = await getUserFamilyId();
      if (familyId) {
        dashboardData.configuracoes = await getConfiguracoes(familyId) || {};
      } else {
        console.warn('FamilyId não encontrado');
        dashboardData.configuracoes = {};
      }
    } catch (e) {
      console.error('Erro ao carregar configurações:', e);
      dashboardData.configuracoes = {};
    }

    let users = [];
    try {
      users = await getFamilyMembers() || [];
    } catch (e) {
      console.error('Erro ao carregar membros:', e);
    }

    console.log('Dados carregados:', {
      investimentos: dashboardData.investimentos.length,
      configuracoes: Object.keys(dashboardData.configuracoes).length,
      users: users.length
    });

    // Renderizar
    // Renderizar
    // renderDashboardOverview(dashboardData); // Removido pois não está definido
    // Nota: renderPatrimonioPorUsuario busca os membros internamente, não precisa de argumentos
    // Inicializar Simulador FIRE se disponível, com proteção (movido para início para garantir carregamento do botão)
    if (typeof initSimulador === 'function') {
      try {
        initSimulador();
      } catch (simError) {
        console.warn('Erro ao inicializar Simulador FIRE:', simError);
      }
    }

    // Renderizar Components
    // renderPatrimonioPorUsuario busca os membros internamente, não precisa de argumentos
    renderPatrimonioPorUsuario();
    // renderObjetivos renderiza a página inteira. Para o dashboard, usamos renderDashboardObjetivos:
    renderDashboardObjetivos();
    // renderGraficos(dashboardData); // Removido pois não está definido
    if (typeof updateCharts === 'function') {
      updateCharts(dashboardData.investimentos, dashboardData.aportes, users, dashboardData.configuracoes);
    }
    renderResumoFinanceiroPorProduto();



    // Migração automática de dados (sem bloquear)
    generateMissingInitialAportes().then(updated => {
      if (updated) {
        console.log('Dados migrados, recarregando aportes...');
        renderResumoAportes(); // Atualizar UI se houve mudança
      }
    }).catch(console.error);

    // Charts já atualizados acima
    /*
    if (typeof updateCharts === 'function') {
      updateCharts(dashboardData.investimentos, dashboardData.aportes, users, dashboardData.configuracoes);
    } else {
      console.error('Função updateCharts não encontrada!');
    }
    */

  } catch (error) {
    console.error('Erro crítico ao inicializar dashboard:', error);
    const container = document.getElementById('section-dashboard');
    if (container) {
      container.innerHTML = `
            <div class="alert alert-danger">
                <h3>Erro ao carregar dashboard</h3>
                <p>${error.message}</p>
                <button class="btn btn-primary" onclick="window.location.reload()">Recarregar Página</button>
            </div>
        `;
    }
  }
}


// Renderizar Patrimônio por Usuário
async function renderPatrimonioPorUsuario() {
  const container = document.getElementById('patrimonio-usuarios');
  if (!container) return;

  try {
    const membros = await getFamilyMembers();

    // Obter investimentos se necessário
    if (!dashboardData.investimentos.length) {
      dashboardData.investimentos = await getInvestimentos();
    }
    const investimentos = dashboardData.investimentos;

    // Calcular patrimônio por usuário
    console.log('[DASHBOARD] Início renderPatrimonioPorUsuario');
    console.log('[DASHBOARD] Membros encontrados:', membros.length, membros.map(m => `${m.displayName} (${m.id})`));
    console.log('[DASHBOARD] Investimentos carregados:', investimentos.length);

    const patrimoniosPorUsuario = membros.map(membro => {
      const membroId = String(membro.id).trim();

      const investimentosUsuario = investimentos.filter(inv => {
        const invUserId = String(inv.userId || '').trim();
        const match = invUserId === membroId;
        // Debug para encontrar falhas de match
        // if (inv.nome.includes('Clarissa') && !match) console.log('Mismatch:', inv.nome, invUserId, membroId);
        return match;
      });

      const total = investimentosUsuario.reduce((sum, inv) => {
        // Usar valorMercado se disponível, senão valorAtual ou valorInvestido
        const val = inv.valorMercado || inv.valorAtual || inv.valorInvestido || 0;
        return sum + val;
      }, 0);

      console.log(`[DASHBOARD] Usuário ${membro.displayName}: ${investimentosUsuario.length} investimentos, Total: ${total}`);

      return {
        id: membro.id,
        nome: membro.displayName || membro.email.split('@')[0],
        total: total
      };
    }).filter(p => true); // Manter todos os usuários, mesmo com zero

    // Calcular total da família
    const totalFamilia = patrimoniosPorUsuario.reduce((sum, p) => sum + p.total, 0);

    console.log('[DASHBOARD] Total Família calculado:', totalFamilia);

    // Calcular evolução (comparar com mês passado)
    const now = new Date();
    const mesPassado = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const investimentosMesPassado = investimentos.filter(inv => {
      // Robustez na data
      if (!inv.dataAquisicao) return false;
      const dataInv = inv.dataAquisicao.toDate ? inv.dataAquisicao.toDate() : new Date(inv.dataAquisicao);
      return dataInv <= mesPassado;
    });
    const patrimonioMesPassado = investimentosMesPassado.reduce((sum, inv) => {
      return sum + (inv.valorMercado || inv.valorAtual || inv.valorInvestido || 0);
    }, 0);

    const evolucao = patrimonioMesPassado > 0
      ? ((totalFamilia - patrimonioMesPassado) / patrimonioMesPassado * 100)
      : 0;
    const evolucaoTexto = evolucao > 0 ? `+${evolucao.toFixed(1)}%` : `${evolucao.toFixed(1)}%`;
    const isEvolucaoPositiva = evolucao >= 0;

    // Renderizar cards
    container.innerHTML = `
      <div class="patrimonio-usuarios-grid">
        
        <!-- Card: Patrimônio Total MOVIDO -->
        <!-- Debug Info Visível se Total for Zero (Opcional) -->
        ${totalFamilia === 0 ? '<div style="grid-column: 1/-1; color: red; font-size: 0.8rem;">Atenção: Total calculado é zero. Verifique o console.</div>' : ''}
      <div class="patrimonio-usuarios-grid">
        
        <!-- Card: Patrimônio Total MOVIDO -->
        <div class="patrimonio-usuario-card" style="background: linear-gradient(135deg, #FFDEE9 0%, #B5FFFC 100%); border: none;">
           <div class="patrimonio-usuario-header">
             <div class="user-avatar-small" style="background-color: rgba(255,255,255,0.6); color: #334155;">T</div>
             <div>
               <div class="patrimonio-usuario-nome" style="color: #334155; font-weight: 600;">Patrimônio Total</div>
               <div class="patrimonio-usuario-percentual" style="font-weight: 600; color: ${isEvolucaoPositiva ? '#15803d' : '#b91c1c'}">
                  ${evolucaoTexto} (mês)
               </div>
             </div>
           </div>
           <div class="patrimonio-usuario-valor" style="color: #1e293b;">${formatCurrency(totalFamilia)}</div>
        </div>

        ${patrimoniosPorUsuario.map(p => {
      const firstName = p.nome.split(' ')[0];
      const percentual = totalFamilia > 0 ? (p.total / totalFamilia * 100) : 0;
      const userColors = generateUserColors(firstName); // Usar cores consistentes

      return `
            <div class="patrimonio-usuario-card">
              <div class="patrimonio-usuario-header">
                <div class="user-avatar-small" style="${userColors.style}">${firstName.charAt(0).toUpperCase()}</div>
                <div>
                  <div class="patrimonio-usuario-nome">${firstName}</div>
                  <div class="patrimonio-usuario-percentual">${percentual.toFixed(1)}% do total</div>
                </div>
              </div>
              <div class="patrimonio-usuario-valor">${formatCurrency(p.total)}</div>
            </div>
          `;
    }).join('')}
      </div>
    `;
  } catch (error) {
    console.error('Erro ao renderizar patrimônio por usuário:', error);
  }
}

// Renderizar Resumo Financeiro por Produto com alertas de rebalanceamento
async function renderResumoFinanceiroPorProduto() {
  const container = document.getElementById('resumo-financeiro');
  if (!container) return;

  try {
    const investimentos = dashboardData.investimentos;
    const configuracoes = dashboardData.configuracoes;
    const porcentagensIdeais = configuracoes.porcentagensIdeais || {};

    // Calcular patrimônio total usando valorMercado ou valorAtual
    const patrimonioTotal = investimentos.reduce((sum, inv) => {
      return sum + (inv.valorMercado || inv.valorAtual || inv.valorInvestido || 0);
    }, 0);

    const totalInvestido = investimentos.reduce((sum, inv) => {
      return sum + (inv.valorInvestido || inv.valorAtual || 0);
    }, 0);

    // Agrupar por produto
    const porProduto = {};
    investimentos.forEach(inv => {
      const produto = inv.produto || 'Outros';
      if (!porProduto[produto]) {
        porProduto[produto] = { valorMercado: 0, valorInvestido: 0, categoria: inv.categoria || 'Outros' };
      }
      porProduto[produto].valorMercado += (inv.valorMercado || inv.valorInvestido || inv.valorAtual || 0);
      porProduto[produto].valorInvestido += (inv.valorInvestido || inv.valorAtual || 0);
    });

    // Calcular rentabilidade total
    const rentabilidadeTotal = totalInvestido > 0
      ? ((patrimonioTotal - totalInvestido) / totalInvestido) * 100
      : 0;

    // Converter para array para ordenação e agrupamento
    let produtosArray = Object.entries(porProduto).map(([nome, dados]) => ({
      nome,
      ...dados
    }));

    // Definir ordem das categorias
    const ordemCategorias = {
      'Poupança': 1,
      'Renda Fixa': 2,
      'Renda Variável': 3,
      'Previdência': 4,
      'Outros': 5
    };

    // Agrupar por Categoria
    const porCategoria = {};
    produtosArray.forEach(prod => {
      const cat = prod.nome === 'Poupança' ? 'Poupança' : (prod.categoria || 'Outros');
      if (!porCategoria[cat]) porCategoria[cat] = [];
      porCategoria[cat].push(prod);
    });

    // Ordenar categorias
    const categoriasOrdenadas = Object.keys(porCategoria).sort((a, b) => {
      const ordemA = ordemCategorias[a] || 99;
      const ordemB = ordemCategorias[b] || 99;
      return ordemA - ordemB;
    });

    // Gerar linhas da tabela com subcabeçalhos
    let tableRows = '';

    categoriasOrdenadas.forEach(categoria => {
      // Ordenar produtos dentro da categoria por valor (decrescente)
      const produtosDaCategoria = porCategoria[categoria].sort((a, b) => b.valorMercado - a.valorMercado);

      // Cabeçalho da Categoria
      // Cabeçalho da Categoria (exceto Poupança)
      if (categoria !== 'Poupança') {
        const estiloHeader = 'background-color: var(--color-bg-light); border-bottom: 1px solid var(--color-border); font-weight: 600; color: var(--color-text-muted);';

        tableRows += `
        <tr style="${estiloHeader}">
          <td colspan="6" style="padding: 8px 16px; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.5px;">
            ${categoria}
          </td>
        </tr>
      `;
      }

      // Linhas dos Produtos
      produtosDaCategoria.forEach(dados => {
        const percAtual = patrimonioTotal > 0 ? (dados.valorMercado / patrimonioTotal * 100) : 0;
        const percIdeal = porcentagensIdeais[dados.nome] || null;
        const diff = percIdeal !== null ? percAtual - percIdeal : null;
        const rentProduto = dados.valorInvestido > 0
          ? ((dados.valorMercado - dados.valorInvestido) / dados.valorInvestido) * 100
          : 0;

        // Determinar alerta de rebalanceamento
        let alerta = '';
        let alertaClass = '';
        if (percIdeal !== null && diff !== null) {
          if (Math.abs(diff) < 2) {
            alerta = '✓';
            alertaClass = 'alerta-ok';
          } else if (diff > 0) {
            alerta = `🔴 +${diff.toFixed(0)}%`;
            alertaClass = 'alerta-acima';
          } else {
            alerta = `🟡 ${diff.toFixed(0)}%`;
            alertaClass = 'alerta-abaixo';
          }
        }

        tableRows += `
          <tr>
            <td style="padding-left: 24px;"><strong>${dados.nome}</strong></td>
            <td>${formatCurrency(dados.valorMercado)}</td>
            <td>${percAtual.toFixed(1)}%</td>
            <td>${percIdeal !== null ? percIdeal.toFixed(0) + '%' : '-'}</td>
            <td class="${alertaClass}">${alerta || '-'}</td>
            <td class="${rentProduto >= 0 ? 'text-success' : 'text-danger'}">${rentProduto >= 0 ? '+' : ''}${rentProduto.toFixed(1)}%</td>
          </tr>
        `;
      });
    });

    container.innerHTML = `
      <div class="card">
        <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
          <h3 class="card-title">📊 Resumo Financeiro por Produto</h3>
          <div>
            <span style="font-size: 0.9rem; color: var(--color-text-muted);">Rentabilidade: </span>
            <span style="font-weight: 600; color: ${rentabilidadeTotal >= 0 ? '#10b981' : '#ef4444'}">
              ${rentabilidadeTotal >= 0 ? '+' : ''}${rentabilidadeTotal.toFixed(2)}%
            </span>
          </div>
        </div>
        <div class="card-body" style="padding: 0;">
          <style>
            .alerta-ok { color: #10b981; font-weight: 600; }
            .alerta-acima { color: #ef4444; font-weight: 600; }
            .alerta-abaixo { color: #f59e0b; font-weight: 600; }
            .text-success { color: #10b981; }
            .text-danger { color: #ef4444; }
          </style>
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th style="padding-left: 24px;">Produto</th>
                  <th>Valor Mercado</th>
                  <th>% Atual</th>
                  <th>% Ideal</th>
                  <th>Rebal.</th>
                  <th>Rent.</th>
                </tr>
              </thead>
              <tbody>
                ${tableRows || '<tr><td colspan="6" class="text-center text-muted">Nenhum investimento</td></tr>'}
              </tbody>
              <tfoot>
                <tr style="background-color: var(--color-surface); border-top: 2px solid var(--color-border);">
                  <td style="font-weight: bold; padding-left: 24px;">TOTAL</td>
                  <td style="font-weight: bold;">${formatCurrency(patrimonioTotal)}</td>
                  <td style="font-weight: bold;">100%</td>
                  <td>100%</td>
                  <td></td>
                  <td style="font-weight: bold; color: ${rentabilidadeTotal >= 0 ? '#10b981' : '#ef4444'}">
                    ${rentabilidadeTotal >= 0 ? '+' : ''}${rentabilidadeTotal.toFixed(2)}%
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    `;
  } catch (error) {
    console.error('Erro ao renderizar resumo financeiro:', error);
  }
}

// Renderizar cards de estatísticas (ESVAZIADO)
function renderStats() {
  const container = document.getElementById('stats-grid');
  if (!container) return;
  container.innerHTML = ''; // Limpar container anterior se houver
}


// Renderizar objetivos no dashboard
function renderDashboardObjetivos() {
  const container = document.getElementById('dashboard-objetivos');
  if (!container) return;

  if (dashboardData.objetivos.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🎯</div>
        <h3 class="empty-state-title">Nenhum objetivo cadastrado</h3>
        <p class="empty-state-description">Defina seus objetivos financeiros para acompanhar seu progresso</p>
        <button class="btn btn-primary" onclick="navigateTo('objetivos')">
          Criar Primeiro Objetivo
        </button>
      </div>
    `;
    return;
  }

  const patrimonioTotal = dashboardData.investimentos.reduce((sum, inv) => sum + (inv.valorAtual || 0), 0);

  container.innerHTML = dashboardData.objetivos.map(obj => {
    const progresso = calcularProgressoObjetivo(obj, dashboardData.investimentos);
    const valorAtual = (obj.valorAlvo * progresso) / 100;
    const prioridade = obj.prioridade || 'media';
    const prioridadeColors = {
      baixa: 'var(--color-text-muted)',
      media: 'var(--color-warning)',
      alta: 'var(--color-danger)'
    };

    return `
      <div class="objetivo-card">
        <div class="objetivo-header">
          <div class="objetivo-info">
            <div class="objetivo-nome">
              <span>${obj.icone || '🎯'}</span>
              <span>${obj.nome}</span>
            </div>
            <div class="objetivo-prazo">
              <span class="badge badge-${prioridade === 'alta' ? 'danger' : prioridade === 'media' ? 'warning' : 'primary'}">
                ${prioridade.toUpperCase()}
              </span>
              ${formatDate(obj.prazo)}
            </div>
          </div>
        </div>
        <div class="objetivo-progress-container">
          <div class="objetivo-progress-info">
            <span>${formatCurrency(valorAtual)}</span>
            <span>${formatCurrency(obj.valorAlvo)}</span>
          </div>
          <div class="progress">
            <div class="progress-bar ${progresso >= 100 ? 'success' : ''}" style="width: ${Math.min(progresso, 100)}%"></div>
          </div>
          <div style="text-align: center; margin-top: var(--spacing-sm); font-size: var(--font-size-sm); color: var(--color-text-muted);">
            ${progresso.toFixed(1)}% alcançado
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Calcular progresso de um objetivo
function calcularProgressoObjetivo(objetivo, investimentos) {
  if (!objetivo.valorAlvo) return 0;

  // Filtrar investimentos associados a este objetivo
  const investimentosDoObjetivo = investimentos.filter(
    inv => inv.objetivoId === objetivo.id
  );

  // Somar valores (Prioridade: Mercado > Atual > Investido)
  const valorAtual = investimentosDoObjetivo.reduce(
    (sum, inv) => sum + (inv.valorMercado || inv.valorAtual || inv.valorInvestido || 0),
    0
  );

  return (valorAtual / objetivo.valorAlvo) * 100;
}

// Agrupar por categoria
function groupByCategoria(investimentos) {
  return investimentos.reduce((acc, inv) => {
    const cat = inv.categoria || 'Outros';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(inv);
    return acc;
  }, {});
}

// Formatação
function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value || 0);
}

function formatDate(timestamp) {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function generateUserColors(name) {
  if (!name) return { background: '#f8fafc', color: '#475569' };

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }

  // HSL Color: Tons Pasteis Suaves
  const h = Math.abs(hash) % 360;
  const s = 70 + (Math.abs(hash) % 20); // 70-90% saturação (cores vivas)

  // Fundo bem claro
  const bgL = 93 + (Math.abs(hash) % 5); // 93-98% L (quase branco colorido)

  // Texto escuro contrastante
  const textL = 20 + (Math.abs(hash) % 15); // 20-35% L

  const background = `hsl(${h}, ${s}%, ${bgL}%)`;
  const color = `hsl(${h}, ${s}%, ${textL}%)`;
  const border = `hsl(${h}, ${s}%, ${bgL - 10}%)`;

  return {
    background: background,
    color: color,
    style: `background-color: ${background}; color: ${color}; border: 1px solid ${border}; font-weight: 500;`
  };
}

// Renderizar Resumo de Aportes
// Renderizar Resumo de Aportes
async function renderResumoAportes() {
  const container = document.getElementById('resumo-aportes');
  if (!container) return;

  // Garantir que temos dados
  if (!dashboardData.aportes.length) {
    dashboardData.aportes = await getAllAportes();
  }
  const aportes = dashboardData.aportes;
  const membros = await getFamilyMembers();
  const userMap = {};
  membros.forEach(m => userMap[m.id] = m.displayName || m.email.split('@')[0]);

  // Filtrar Mês Atual
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const monthName = now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const monthLabel = monthName.charAt(0).toUpperCase() + monthName.slice(1);

  // Agrupar por Usuário
  const grouped = {};

  aportes.forEach(aporte => {
    const date = aporte.data?.toDate ? aporte.data.toDate() : new Date(aporte.data);

    // Filtrar data
    if (date.getMonth() !== currentMonth || date.getFullYear() !== currentYear) return;

    const userId = aporte.userId;

    if (!grouped[userId]) {
      grouped[userId] = {
        userId: userId,
        total: 0
      };
    }

    const valor = parseFloat(aporte.valor || 0);
    if (aporte.tipo === 'aporte') {
      grouped[userId].total += valor;
    } else {
      grouped[userId].total -= valor;
    }
  });

  // Ordenar por valor (decrescente)
  const rows = Object.values(grouped)
    .sort((a, b) => b.total - a.total)
    .map(item => {
      const userName = userMap[item.userId] || 'Desconhecido';
      const firstName = userName.split(' ')[0];
      const userStyle = generateUserColors(firstName).style;

      return `
            <tr>
                <td>
                    <span class="badge" style="${userStyle}">
                        ${firstName}
                    </span>
                </td>
                <td style="font-weight: bold; color: ${item.total >= 0 ? 'var(--color-success)' : 'var(--color-danger)'}">
                    ${formatCurrency(item.total)}
                </td>
            </tr>
        `;
    }).join('');

  // Calcular Total Geral
  const totalGeral = Object.values(grouped).reduce((sum, item) => sum + item.total, 0);

  container.innerHTML = `
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">Aportes de ${monthLabel}</h3>
            </div>
            <div class="card-body" style="padding: 0;">
                <div class="table-container">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Pessoa</th>
                                <th>Total Líquido</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rows.length > 0 ? rows : '<tr><td colspan="2" class="text-center text-muted" style="padding: var(--spacing-lg);">Nenhum aporte neste mês</td></tr>'}
                        </tbody>
                        ${rows.length > 0 ? `
                        <tfoot>
                            <tr style="background-color: var(--color-surface); border-top: 2px solid var(--color-border);">
                                <td style="padding: var(--spacing-md); font-weight: bold; text-align: right;">Total do mês</td>
                                <td style="padding: var(--spacing-md); font-weight: bold; color: var(--color-text); font-size: 1.1em;">
                                    ${formatCurrency(totalGeral)}
                                </td>
                            </tr>
                        </tfoot>
                        ` : ''}
                    </table>
                </div>
            </div>
        </div>
    `;
}
