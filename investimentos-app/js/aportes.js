// Gestão de Aportes

// Renderizar lista de aportes
async function renderAportes() {
  const container = document.getElementById('aportes-container');
  if (!container) return;

  try {
    const aportes = await getAllAportes();
    const investimentos = await getInvestimentos();
    const objetivos = await getObjetivos();
    const membros = await getFamilyMembers();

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

    // Criar mapas para lookup rápido
    const investimentosMap = {};
    investimentos.forEach(inv => investimentosMap[inv.id] = inv);

    const objetivosMap = {};
    objetivos.forEach(obj => objetivosMap[obj.id] = obj);

    const userMap = {};
    membros.forEach(membro => {
      userMap[membro.id] = membro.displayName || membro.email.split('@')[0];
    });

    container.innerHTML = `
      <div class="card">
        <div class="card-body" style="padding: 0;">
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Investimento</th>
                  <th>Objetivo</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                  <th>Criado por</th>
                  <th>Observações</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                ${aportes.map(aporte => {
      const objetivo = objetivosMap[aporte.objetivoId];
      const isAporte = aporte.tipo === 'aporte';
      const userName = userMap[aporte.userId] || 'Desconhecido';
      const firstName = userName.split(' ')[0];
      // Suporte para aportes antigos com investimentoId, categoria ou produto
      const displayName = aporte.produto || aporte.categoria || investimentosMap[aporte.investimentoId]?.nome || 'Desconhecido';
      const displayCategoria = aporte.categoria || getCategoriaFromProduto(aporte.produto) || investimentosMap[aporte.investimentoId]?.categoria || '';

      return `
                    <tr>
                      <td>${formatDate(aporte.data)}</td>
                      <td><strong>${displayName}</strong>${displayCategoria && displayName !== displayCategoria ? ` <span style="font-size: 0.85rem; color: var(--color-text-muted);">(${displayCategoria})</span>` : ''}</td>
                      <td>
                        <span style="font-size: 0.9rem;">
                          ${objetivo ? `${objetivo.icone || '🎯'} ${objetivo.nome}` : '-'}
                        </span>
                      </td>
                      <td>
                        <span class="badge badge-${isAporte ? 'success' : 'danger'}">
                          ${isAporte ? 'Aporte' : 'Resgate'}
                        </span>
                      </td>
                      <td class="${isAporte ? 'stat-change positive' : 'stat-change negative'}">
                        ${isAporte ? '+' : '-'}${formatCurrency(aporte.valor)}
                      </td>
                      <td>
                        <span class="badge badge-primary" style="font-size: 0.75rem;">
                          ${firstName}
                        </span>
                      </td>
                      <td>${aporte.observacoes || '-'}</td>
                      <td>
                        <button class="btn btn-sm btn-secondary" onclick="editarAporte('${aporte.id}')">
                          ✏️
                        </button>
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

// Renderizar lista de aportes
async function renderAportes() {
  const container = document.getElementById('aportes-container');
  if (!container) return;

  try {
    const aportes = await getAllAportes();
    const investimentos = await getInvestimentos();
    const objetivos = await getObjetivos();
    const membros = await getFamilyMembers();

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

    // Criar mapas para lookup rápido
    const investimentosMap = {};
    investimentos.forEach(inv => investimentosMap[inv.id] = inv);

    const objetivosMap = {};
    objetivos.forEach(obj => objetivosMap[obj.id] = obj);

    const userMap = {};
    membros.forEach(membro => {
      userMap[membro.id] = membro.displayName || membro.email.split('@')[0];
    });

    container.innerHTML = `
      <div class="card">
        <div class="card-body" style="padding: 0;">
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Investimento</th>
                  <th>Objetivo</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                  <th>Criado por</th>
                  <th>Observações</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                ${aportes.map(aporte => {
      const objetivo = objetivosMap[aporte.objetivoId];
      const isAporte = aporte.tipo === 'aporte';
      const userName = userMap[aporte.userId] || 'Desconhecido';
      const firstName = userName.split(' ')[0];
      // Suporte para aportes antigos com investimentoId e novos com categoria
      const displayName = aporte.categoria || investimentosMap[aporte.investimentoId]?.nome || 'Desconhecido';
      const displayCategoria = aporte.categoria || investimentosMap[aporte.investimentoId]?.categoria || '';

      return `
                    <tr>
                      <td>${formatDate(aporte.data)}</td>
                      <td><strong>${displayName}</strong>${displayCategoria && displayName !== displayCategoria ? ` <span style="font-size: 0.85rem; color: var(--color-text-muted);">(${displayCategoria})</span>` : ''}</td>
                      <td>
                        <span style="font-size: 0.9rem;">
                          ${objetivo ? `${objetivo.icone || '🎯'} ${objetivo.nome}` : '-'}
                        </span>
                      </td>
                      <td>
                        <span class="badge badge-${isAporte ? 'success' : 'danger'}">
                          ${isAporte ? 'Aporte' : 'Resgate'}
                        </span>
                      </td>
                      <td class="${isAporte ? 'stat-change positive' : 'stat-change negative'}">
                        ${isAporte ? '+' : '-'}${formatCurrency(aporte.valor)}
                      </td>
                      <td>
                        <span class="badge badge-primary" style="font-size: 0.75rem;">
                          ${firstName}
                        </span>
                      </td>
                      <td>${aporte.observacoes || '-'}</td>
                      <td>
                        <button class="btn btn-sm btn-secondary" onclick="editarAporte('${aporte.id}')">
                          ✏️
                        </button>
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
  const objetivos = await getObjetivos();

  if (objetivos.length === 0) {
    showNotification('Primeiro cadastre um objetivo', 'warning');
    return;
  }

  const modal = createModal('Novo Aporte/Resgate', `
    <form id="form-aporte" onsubmit="handleSubmitAporte(event)">
      <div class="form-group">
        <label class="form-label">Nome</label>
        <input type="text" class="form-input" name="nome" required>
      </div>
      
      <div class="form-group">
        <label class="form-label">Produto</label>
        <select class="form-select" name="produto" required>
          <option value="">Selecione um produto...</option>
          ${Object.entries(PRODUTOS_POR_CATEGORIA).map(([categoria, produtos]) => `
            <optgroup label="${categoria}">
              ${produtos.map(prod => `<option value="${prod}">${prod}</option>`).join('')}
            </optgroup>
          `).join('')}
        </select>
      </div>

      <div class="form-group">
        <label class="form-label">Objetivo</label>
        <select class="form-select" name="objetivoId" required>
          <option value="">Selecione um objetivo...</option>
          ${objetivos.map(obj => `
            <option value="${obj.id}">${obj.icone || '🎯'} ${obj.nome}</option>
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
        <label class="form-label">Instituição (opcional)</label>
        <input type="text" class="form-input" name="instituicao">
      </div>
      
      <div class="form-group">
        <label class="form-label">Observações (opcional)</label>
        <textarea class="form-textarea" name="observacoes" rows="2"></textarea>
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
  const produto = formData.get('produto');

  const data = {
    nome: formData.get('nome'),
    produto: produto,
    categoria: getCategoriaFromProduto(produto), // Calcular categoria automaticamente
    objetivoId: formData.get('objetivoId'),
    tipo: formData.get('tipo'),
    valor: parseFloat(formData.get('valor')),
    data: formData.get('data'),
    instituicao: formData.get('instituicao') || '',
    observacoes: formData.get('observacoes') || ''
  };

  try {
    await createAporte(data);
    closeModal();
    await renderAportes();
    await initDashboard();
    showNotification('Aporte registrado com sucesso!', 'success');
  } catch (error) {
    console.error('Erro ao criar aporte:', error);
    showNotification(error.message || 'Erro ao registrar aporte', 'danger');
  }
}

// Editar aporte
async function editarAporte(id) {
  try {
    const aportes = await getAllAportes();
    const aporte = aportes.find(a => a.id === id);

    if (!aporte) {
      showNotification('Aporte não encontrado', 'danger');
      return;
    }

    const objetivos = await getObjetivos();

    const dataFormatted = aporte.data.toDate ?
      aporte.data.toDate().toISOString().split('T')[0] :
      new Date(aporte.data).toISOString().split('T')[0];

    const modal = createModal('Editar Aporte/Resgate', `
            <form id="form-editar-aporte" onsubmit="handleSubmitEditarAporte(event, '${id}')">
                <div class="form-group">
                    <label class="form-label">Nome</label>
                    <input type="text" class="form-input" name="nome" value="${aporte.nome || ''}" required>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Produto</label>
                    <select class="form-select" name="produto" required>
                        <option value="">Selecione um produto...</option>
                        ${Object.entries(PRODUTOS_POR_CATEGORIA).map(([categoria, produtos]) => `
                          <optgroup label="${categoria}">
                            ${produtos.map(prod => `
                              <option value="${prod}" ${prod === aporte.produto ? 'selected' : ''}>${prod}</option>
                            `).join('')}
                          </optgroup>
                        `).join('')}
                    </select>
                </div>

                <div class="form-group">
                    <label class="form-label">Objetivo</label>
                    <select class="form-select" name="objetivoId" required>
                        <option value="">Selecione um objetivo...</option>
                        ${objetivos.map(obj => `
                            <option value="${obj.id}" ${obj.id === aporte.objetivoId ? 'selected' : ''}>
                                ${obj.icone || '🎯'} ${obj.nome}
                            </option>
                        `).join('')}
                    </select>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Tipo</label>
                    <select class="form-select" name="tipo" required>
                        <option value="aporte" ${aporte.tipo === 'aporte' ? 'selected' : ''}>Aporte</option>
                        <option value="resgate" ${aporte.tipo === 'resgate' ? 'selected' : ''}>Resgate</option>
                    </select>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Valor (R$)</label>
                    <input type="number" class="form-input" name="valor" step="0.01" value="${aporte.valor}" required>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Data</label>
                    <input type="date" class="form-input" name="data" value="${dataFormatted}" required>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Instituição (opcional)</label>
                    <input type="text" class="form-input" name="instituicao" value="${aporte.instituicao || ''}">
                </div>
                
                <div class="form-group">
                    <label class="form-label">Observações (opcional)</label>
                    <textarea class="form-textarea" name="observacoes" rows="2">${aporte.observacoes || ''}</textarea>
                </div>
                
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
                    <button type="submit" class="btn btn-primary">Salvar Alterações</button>
                </div>
            </form>
        `);

    document.body.appendChild(modal);
  } catch (error) {
    console.error('Erro ao editar aporte:', error);
    showNotification('Erro ao carregar aporte para edição', 'danger');
  }
}

// Submit do formulário de editar aporte
async function handleSubmitEditarAporte(event, id) {
  event.preventDefault();

  const form = event.target;
  const formData = new FormData(form);
  const produto = formData.get('produto');

  const data = {
    nome: formData.get('nome'),
    produto: produto,
    categoria: getCategoriaFromProduto(produto), // Recalcular categoria
    objetivoId: formData.get('objetivoId'),
    tipo: formData.get('tipo'),
    valor: parseFloat(formData.get('valor')),
    data: firebase.firestore.Timestamp.fromDate(new Date(formData.get('data'))),
    instituicao: formData.get('instituicao') || '',
    observacoes: formData.get('observacoes') || ''
  };

  try {
    await updateAporte(id, data);
    closeModal();
    await renderAportes();
    await initDashboard();
    showNotification('Aporte atualizado com sucesso!', 'success');
  } catch (error) {
    console.error('Erro ao atualizar aporte:', error);
    showNotification('Erro ao atualizar aporte', 'danger');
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
