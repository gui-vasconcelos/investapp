// Gestão de Aportes

// Renderizar lista de aportes
async function renderAportes() {
    const container = document.getElementById('aportes-container');
    if (!container) return;

    try {
        const aportes = await getAllAportes();
        const investimentos = await getInvestimentos();

        if (aportes.length === 0) {
            container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">💸</div>
          <h3 class="empty-state-title">Nenhum aporte registrado</h3>
          <p class="empty-state-description">Registre seus aportes e resgates para acompanhar a movimentação</p>
          <button class="btn btn-primary" onclick="openModalNovoAporte()">
            Registrar Primeiro Aporte
          </button>
        </div>
      `;
            return;
        }

        // Criar mapa de investimentos para lookup rápido
        const investimentosMap = {};
        investimentos.forEach(inv => investimentosMap[inv.id] = inv);

        container.innerHTML = `
      <div class="card">
        <div class="card-body" style="padding: 0;">
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Investimento</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                  <th>Observações</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                ${aportes.map(aporte => {
            const investimento = investimentosMap[aporte.investimentoId];
            const isAporte = aporte.tipo === 'aporte';

            return `
                    <tr>
                      <td>${formatDate(aporte.data)}</td>
                      <td><strong>${investimento?.nome || 'Desconhecido'}</strong></td>
                      <td>
                        <span class="badge badge-${isAporte ? 'success' : 'danger'}">
                          ${isAporte ? 'Aporte' : 'Resgate'}
                        </span>
                      </td>
                      <td class="${isAporte ? 'stat-change positive' : 'stat-change negative'}">
                        ${isAporte ? '+' : '-'}${formatCurrency(aporte.valor)}
                      </td>
                      <td>${aporte.observacoes || '-'}</td>
                      <td>
                        <button class="btn btn-sm btn-danger" onclick="deletarAporte('${aporte.id}')">
                          🗑️
                        </button>
                      </td>
                    </tr>
                  `;
        }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
    } catch (error) {
        console.error('Erro ao renderizar aportes:', error);
    }
}

// Abrir modal de novo aporte
async function openModalNovoAporte() {
    const investimentos = await getInvestimentos();

    if (investimentos.length === 0) {
        showNotification('Primeiro cadastre um investimento', 'warning');
        return;
    }

    const modal = createModal('Novo Aporte/Resgate', `
    <form id="form-aporte" onsubmit="handleSubmitAporte(event)">
      <div class="form-group">
        <label class="form-label">Investimento</label>
        <select class="form-select" name="investimentoId" required>
          <option value="">Selecione...</option>
          ${investimentos.map(inv => `
            <option value="${inv.id}">${inv.nome} - ${inv.categoria}</option>
          `).join('')}
        </select>
      </div>
      
      <div class="form-group">
        <label class="form-label">Tipo</label>
        <select class="form-select" name="tipo" required>
          <option value="aporte">Aporte</option>
          <option value="resgate">Resgate</option>
        </select>
      </div>
      
      <div class="form-group">
        <label class="form-label">Valor (R$)</label>
        <input type="number" class="form-input" name="valor" step="0.01" required>
      </div>
      
      <div class="form-group">
        <label class="form-label">Data</label>
        <input type="date" class="form-input" name="data" value="${new Date().toISOString().split('T')[0]}" required>
      </div>
      
      <div class="form-group">
        <label class="form-label">Observações (opcional)</label>
        <textarea class="form-textarea" name="observacoes" rows="2"></textarea>
      </div>
      
      <div class="form-group">
        <label style="display: flex; align-items: center; gap: var(--spacing-sm); cursor: pointer;">
          <input type="checkbox" name="atualizarValor" checked>
          <span class="form-label" style="margin: 0;">Atualizar valor do investimento automaticamente</span>
        </label>
      </div>
      
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </form>
  `);

    document.body.appendChild(modal);
}

// Submit do formulário de aporte
async function handleSubmitAporte(event) {
    event.preventDefault();

    const form = event.target;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    data.atualizarValor = formData.has('atualizarValor');

    try {
        await createAporte(data);
        closeModal();
        await renderAportes();
        await initDashboard();
        showNotification('Aporte registrado com sucesso!', 'success');
    } catch (error) {
        console.error('Erro ao criar aporte:', error);
        showNotification('Erro ao registrar aporte', 'danger');
    }
}

// Deletar aporte
async function deletarAporte(id) {
    if (!confirm('Tem certeza que deseja deletar este aporte?')) return;

    try {
        await db.collection('aportes').doc(id).delete();
        await renderAportes();
        await initDashboard();
        showNotification('Aporte deletado com sucesso!', 'success');
    } catch (error) {
        console.error('Erro ao deletar aporte:', error);
        showNotification('Erro ao deletar aporte', 'danger');
    }
}
