// Dashboard Logic

let dashboardData = {
  investimentos: [],
  aportes: [],
  objetivos: []
};

// Inicializar dashboard
async function initDashboard() {
  try {
    // Carregar dados
    dashboardData.investimentos = await getInvestimentos();
    dashboardData.aportes = await getAllAportes();
    dashboardData.objetivos = await getObjetivos();

    // Renderizar componentes
    await renderPatrimonioPorUsuario();
    renderStats();
    renderDashboardObjetivos();
    updateCharts(dashboardData.investimentos, dashboardData.aportes);
  } catch (error) {
    console.error('Erro ao inicializar dashboard:', error);
  }
}

// Renderizar patrimônio por usuário
async function renderPatrimonioPorUsuario() {
  const container = document.getElementById('patrimonio-usuarios');
  if (!container) return;

  try {
    const membros = await getFamilyMembers();

    // Calcular patrimônio por usuário
    const patrimoniosPorUsuario = membros.map(membro => {
      const investimentosUsuario = dashboardData.investimentos.filter(
        inv => inv.userId === membro.id
      );
      const total = investimentosUsuario.reduce((sum, inv) => sum + (inv.valorAtual || 0), 0);

      return {
        id: membro.id,
        nome: membro.displayName || membro.email.split('@')[0],
        total: total
      };
    });

    // Calcular total da família
    const totalFamilia = patrimoniosPorUsuario.reduce((sum, p) => sum + p.total, 0);

    // Renderizar cards
    container.innerHTML = `
      <div class="patrimonio-usuarios-grid">
        ${patrimoniosPorUsuario.map(p => {
      const firstName = p.nome.split(' ')[0];
      const percentual = totalFamilia > 0 ? (p.total / totalFamilia * 100) : 0;

      return `
            <div class="patrimonio-usuario-card">
              <div class="patrimonio-usuario-header">
                <div class="user-avatar-small">${firstName.charAt(0).toUpperCase()}</div>
                <div>
                  <div class="patrimonio-usuario-nome">${firstName}</div>
                  <div class="patrimonio-usuario-percentual">${percentual.toFixed(1)}% do total</div>
                </div>
              </div>
              <div class="patrimonio-usuario-valor">${formatCurrency(p.total)}</div>
            </div>
          `;
    }).join('')}
        
        <div class="patrimonio-total-card">
          <div class="patrimonio-total-header">
            <div class="patrimonio-total-icon">👨‍👩‍👧‍👦</div>
            <div class="patrimonio-total-label">Patrimônio Total da Família</div>
          </div>
          <div class="patrimonio-total-valor">${formatCurrency(totalFamilia)}</div>
        </div>
      </div>
    `;
  } catch (error) {
    console.error('Erro ao renderizar patrimônio por usuário:', error);
  }
}


// Renderizar cards de estatísticas
function renderStats() {
  const container = document.getElementById('stats-grid');
  if (!container) return;

  // Calcular estatísticas
  const patrimonioTotal = dashboardData.investimentos.reduce((sum, inv) => sum + (inv.valorAtual || 0), 0);

  // Calcular aportes do mês atual
  const now = new Date();
  const aportesDoMes = dashboardData.aportes.filter(aporte => {
    const dataAporte = aporte.data?.toDate() || new Date(aporte.data);
    return dataAporte.getMonth() === now.getMonth() &&
      dataAporte.getFullYear() === now.getFullYear() &&
      aporte.tipo === 'aporte';
  });
  const totalAportesDoMes = aportesDoMes.reduce((sum, aporte) => sum + (aporte.valor || 0), 0);

  // Calcular evolução (comparar com mês passado)
  const mesPassado = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const investimentosMesPassado = dashboardData.investimentos.filter(inv => {
    const dataInv = inv.dataAquisicao?.toDate() || new Date(inv.dataAquisicao);
    return dataInv <= mesPassado;
  });
  const patrimonioMesPassado = investimentosMesPassado.reduce((sum, inv) => sum + (inv.valorAtual || 0), 0);
  const evolucao = patrimonioMesPassado > 0
    ? ((patrimonioTotal - patrimonioMesPassado) / patrimonioMesPassado * 100)
    : 0;

  // Calcular objetivos alcançados
  const objetivosCompletos = dashboardData.objetivos.filter(obj => {
    const progresso = calcularProgressoObjetivo(obj, dashboardData.investimentos);
    return progresso >= 100;
  }).length;

  const stats = [
    {
      label: 'Patrimônio Total',
      value: formatCurrency(patrimonioTotal),
      change: evolucao > 0 ? `+${evolucao.toFixed(1)}%` : `${evolucao.toFixed(1)}%`,
      isPositive: evolucao >= 0,
      type: 'primary'
    },
    {
      label: 'Aportes do Mês',
      value: formatCurrency(totalAportesDoMes),
      change: `${aportesDoMes.length} aportes`,
      isPositive: true,
      type: 'success'
    },
    {
      label: 'Investimentos',
      value: dashboardData.investimentos.length.toString(),
      change: `${Object.keys(groupByCategoria(dashboardData.investimentos)).length} categorias`,
      isPositive: true,
      type: 'primary'
    },
    {
      label: 'Objetivos',
      value: `${objetivosCompletos}/${dashboardData.objetivos.length}`,
      change: 'alcançados',
      isPositive: objetivosCompletos > 0,
      type: objetivosCompletos === dashboardData.objetivos.length ? 'success' : 'warning'
    }
  ];

  container.innerHTML = stats.map(stat => `
    <div class="stat-card ${stat.type}">
      <div class="stat-label">${stat.label}</div>
      <div class="stat-value">${stat.value}</div>
      <div class="stat-change ${stat.isPositive ? 'positive' : 'negative'}">
        ${stat.change}
      </div>
    </div>
  `).join('');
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

  container.innerHTML = dashboardData.objetivos.slice(0, 3).map(obj => {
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

  // Somar valores apenas dos investimentos associados
  const valorAtual = investimentosDoObjetivo.reduce(
    (sum, inv) => sum + (inv.valorAtual || 0),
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
