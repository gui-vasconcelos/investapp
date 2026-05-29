// Gestão de Objetivos

const ICONES_OBJETIVOS = ['🎯', '🏠', '🚗', '✈️', '🎓', '💍', '🏖️', '💰', '📈', '🎁'];
const CORES_OBJETIVOS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

// Renderizar objetivos
async function renderObjetivos() {
  const container = document.getElementById('objetivos-container');
  if (!container) return;

  try {
    const objetivos = await getObjetivos();
    const investimentos = await getInvestimentos();
    const patrimonioTotal = investimentos.reduce((sum, inv) => sum + (inv.valorAtual || 0), 0);

    if (objetivos.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon">🎯</div>
          <h3 class="empty-state-title">Nenhum objetivo cadastrado</h3>
          <p class="empty-state-description">Defina seus objetivos financeiros e acompanhe seu progresso</p>
          <button class="btn btn-primary" onclick="openModalNovoObjetivo()">
            Criar Primeiro Objetivo
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = objetivos.map(obj => {
      const progresso = calcularProgressoObjetivo(obj, investimentos);
      const valorAtual = (obj.valorAlvo * progresso) / 100;
      const prioridade = obj.prioridade || 'media';
      const prioridadeLabels = {
        baixa: { label: 'BAIXA', class: 'primary' },
        media: { label: 'MÉDIA', class: 'warning' },
        alta: { label: 'ALTA', class: 'danger' }
      };
      const prioInfo = prioridadeLabels[prioridade];

      const diasRestantes = calcularDiasRestantes(obj.prazo);

      return `
        <div class="objetivo-card">
          <div class="objetivo-header">
            <div class="objetivo-info">
              <div class="objetivo-nome">
                <span style="font-size: 1.5rem;">${obj.icone || '🎯'}</span>
                <span>${obj.nome}</span>
              </div>
              <div class="objetivo-prazo">
                <span class="badge badge-${prioInfo.class}">
                  ${prioInfo.label}
                </span>
                ${formatDate(obj.prazo)} • ${diasRestantes}
              </div>
            </div>
            <div>
              <button class="btn btn-sm btn-secondary" onclick="editarObjetivo('${obj.id}')" style="margin-right: var(--spacing-xs);">
                ✏️
              </button>
              <button class="btn btn-sm btn-danger" onclick="deletarObjetivo('${obj.id}', '${obj.nome}')">
                🗑️
              </button>
            </div>
          </div>
          
          <div class="objetivo-valor">
            ${formatCurrency(obj.valorAlvo)}
          </div>
          
          <div class="objetivo-progress-container">
            <div class="objetivo-progress-info">
              <span class="text-sm text-muted">Atual: ${formatCurrency(valorAtual)}</span>
              <span class="text-sm font-semibold">${progresso.toFixed(1)}%</span>
            </div>
            <div class="progress">
              <div class="progress-bar ${progresso >= 100 ? 'success' : ''}" style="width: ${Math.min(progresso, 100)}%"></div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  } catch (error) {
    logger.error('Erro ao renderizar objetivos:', error);
  }
}

// Calcular dias restantes
function calcularDiasRestantes(timestamp) {
  const prazo = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const hoje = new Date();
  const diff = prazo - hoje;
  const dias = Math.ceil(diff / (1000 * 60 * 60 * 24));

  if (dias < 0) {
    return '⚠️ Prazo expirado';
  } else if (dias === 0) {
    return '⏰ Hoje';
  } else if (dias === 1) {
    return '⏰ Amanhã';
  } else if (dias <= 30) {
    return `⏰ ${dias} dias`;
  } else if (dias <= 365) {
    const meses = Math.floor(dias / 30);
    return `📅 ${meses} ${meses === 1 ? 'mês' : 'meses'}`;
  } else {
    const anos = Math.floor(dias / 365);
    return `📅 ${anos} ${anos === 1 ? 'ano' : 'anos'}`;
  }
}

// Abrir modal de novo objetivo
function openModalNovoObjetivo() {
  const modal = createModal('Novo Objetivo', `
    <form id="form-objetivo" onsubmit="handleSubmitObjetivo(event)">
      <div class="form-group">
        <label class="form-label">Nome do Objetivo</label>
        <input type="text" class="form-input" name="nome" placeholder="Ex: Comprar Casa" required>
      </div>
      
      <div class="form-group">
        <label class="form-label">Ícone</label>
        <div style="display: flex; gap: var(--spacing-sm); flex-wrap: wrap;">
          ${ICONES_OBJETIVOS.map(icone => `
            <label style="cursor: pointer;">
              <input type="radio" name="icone" value="${icone}" style="display: none;" ${icone === '🎯' ? 'checked' : ''}>
              <span style="font-size: 2rem; padding: var(--spacing-sm); border-radius: var(--radius-md); display: inline-block; transition: all var(--transition-fast);" 
                    onmouseover="this.style.background='var(--color-surface)'" 
                    onmouseout="this.style.background='transparent'"
                    onclick="this.parentElement.querySelector('input').checked = true">
                ${icone}
              </span>
            </label>
          `).join('')}
        </div>
      </div>
      
      <div class="form-group">
        <label class="form-label">Valor Alvo (R$)</label>
        <input type="number" class="form-input" name="valorAlvo" step="0.01" placeholder="500000.00" required>
      </div>
      
      <div class="form-group">
        <label class="form-label">Prazo</label>
        <input type="date" class="form-input" name="prazo" required>
      </div>
      
      <div class="form-group">
        <label class="form-label">Prioridade</label>
        <select class="form-select" name="prioridade" required>
          <option value="baixa">Baixa</option>
          <option value="media" selected>Média</option>
          <option value="alta">Alta</option>
        </select>
      </div>
      
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </form>
  `);

  document.body.appendChild(modal);
  setupFormValidation('form-objetivo');
}

// Submit do formulário de objetivo
async function handleSubmitObjetivo(event) {
  event.preventDefault();

  const form = event.target;
  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());

  try {
    await createObjetivo(data);
    closeModal();
    await renderObjetivos();
    await initDashboard();
    showNotification('Objetivo criado com sucesso!', 'success');
  } catch (error) {
    logger.error('Erro ao criar objetivo:', error);
    showNotification('Erro ao criar objetivo', 'danger');
  }
}

// Deletar objetivo
function deletarObjetivo(id, nome) {
  showConfirmModal(
    `Tem certeza que deseja excluir o objetivo <strong>"${nome}"</strong>?`,
    async () => {
      try {
        await deleteObjetivo(id);
        await renderObjetivos();
        await initDashboard();
        showNotification('Objetivo deletado com sucesso!', 'success');
      } catch (error) {
        logger.error('Erro ao deletar objetivo:', error);
        showNotification('Erro ao deletar objetivo', 'danger');
      }
    },
    { title: 'Excluir Objetivo', confirmLabel: 'Excluir', danger: true }
  );
}

// Editar objetivo
async function editarObjetivo(id) {
  try {
    // Buscar o objetivo atual
    const objetivos = await getObjetivos();
    const objetivo = objetivos.find(obj => obj.id === id);
    
    if (!objetivo) {
      showNotification('Objetivo não encontrado', 'danger');
      return;
    }

    // Converter timestamp para formato de data HTML5
    const prazoDate = objetivo.prazo.toDate ? objetivo.prazo.toDate() : new Date(objetivo.prazo);
    const prazoFormatted = prazoDate.toISOString().split('T')[0];

    const modal = createModal('Editar Objetivo', `
      <form id="form-editar-objetivo" onsubmit="handleSubmitEditarObjetivo(event, '${id}')">
        <div class="form-group">
          <label class="form-label">Nome do Objetivo</label>
          <input type="text" class="form-input" name="nome" value="${objetivo.nome}" placeholder="Ex: Comprar Casa" required>
        </div>
        
        <div class="form-group">
          <label class="form-label">Ícone</label>
          <div style="display: flex; gap: var(--spacing-sm); flex-wrap: wrap;">
            ${ICONES_OBJETIVOS.map(icone => `
              <label style="cursor: pointer;">
                <input type="radio" name="icone" value="${icone}" style="display: none;" ${icone === objetivo.icone ? 'checked' : ''}>
                <span style="font-size: 2rem; padding: var(--spacing-sm); border-radius: var(--radius-md); display: inline-block; transition: all var(--transition-fast); ${icone === objetivo.icone ? 'background: var(--color-surface);' : ''}" 
                      onmouseover="this.style.background='var(--color-surface)'" 
                      onmouseout="this.style.background='${icone === objetivo.icone ? 'var(--color-surface)' : 'transparent'}'"
                      onclick="this.parentElement.querySelector('input').checked = true; document.querySelectorAll('[name=icone]').forEach(r => r.parentElement.querySelector('span').style.background = r.checked ? 'var(--color-surface)' : 'transparent')">
                  ${icone}
                </span>
              </label>
            `).join('')}
          </div>
        </div>
        
        <div class="form-group">
          <label class="form-label">Valor Alvo (R$)</label>
          <input type="number" class="form-input" name="valorAlvo" step="0.01" value="${objetivo.valorAlvo}" placeholder="500000.00" required>
        </div>
        
        <div class="form-group">
          <label class="form-label">Prazo</label>
          <input type="date" class="form-input" name="prazo" value="${prazoFormatted}" required>
        </div>
        
        <div class="form-group">
          <label class="form-label">Prioridade</label>
          <select class="form-select" name="prioridade" required>
            <option value="baixa" ${objetivo.prioridade === 'baixa' ? 'selected' : ''}>Baixa</option>
            <option value="media" ${objetivo.prioridade === 'media' ? 'selected' : ''}>Média</option>
            <option value="alta" ${objetivo.prioridade === 'alta' ? 'selected' : ''}>Alta</option>
          </select>
        </div>
        
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
          <button type="submit" class="btn btn-primary">Salvar Alterações</button>
        </div>
      </form>
    `);

    document.body.appendChild(modal);
  } catch (error) {
    logger.error('Erro ao abrir modal de edição:', error);
    showNotification('Erro ao carregar objetivo para edição', 'danger');
  }
}

// Submit do formulário de editar objetivo
async function handleSubmitEditarObjetivo(event, id) {
  event.preventDefault();

  const form = event.target;
  const formData = new FormData(form);
  const data = {
    nome: formData.get('nome'),
    icone: formData.get('icone'),
    valorAlvo: parseFloat(formData.get('valorAlvo')),
    prazo: firebase.firestore.Timestamp.fromDate(new Date(formData.get('prazo'))),
    prioridade: formData.get('prioridade')
  };

  try {
    await updateObjetivo(id, data);
    closeModal();
    await renderObjetivos();
    await initDashboard();
    showNotification('Objetivo atualizado com sucesso!', 'success');
  } catch (error) {
    logger.error('Erro ao atualizar objetivo:', error);
    showNotification('Erro ao atualizar objetivo', 'danger');
  }
}
