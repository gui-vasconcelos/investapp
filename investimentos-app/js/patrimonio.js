// Gestão de Patrimônio
// CATEGORIAS e PRODUTOS definidos em produtos.js


// Renderizar lista de investimentos
async function renderInvestimentos() {
  const container = document.getElementById('investimentos-container');
  if (!container) return;

  try {
    const investimentos = await getInvestimentos();

    if (investimentos.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">💼</div>
          <h3 class="empty-state-title">Nenhum investimento cadastrado</h3>
          <p class="empty-state-description">Comece adicionando seus investimentos para acompanhar seu patrimônio</p>
          <button class="btn btn-primary" onclick="openModalNovoInvestimento()">
            Adicionar Primeiro Investimento
          </button>
        </div>
      `;
      return;
    }

    // Buscar dados dos usuários (membros da família)
    const membros = await getFamilyMembers();
    const userMap = {};
    membros.forEach(membro => {
      userMap[membro.id] = membro.displayName || membro.email.split('@')[0];
    });

    // Buscar objetivos
    const objetivos = await getObjetivos();
    const objetivosMap = {};
    objetivos.forEach(obj => {
      objetivosMap[obj.id] = obj;
    });

    // Agrupar por categoria
    const grouped = investimentos.reduce((acc, inv) => {
      const cat = inv.categoria || 'Outros';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(inv);
      return acc;
    }, {});

    container.innerHTML = Object.entries(grouped).map(([categoria, invs]) => {
      const totalCategoria = invs.reduce((sum, inv) => sum + (inv.valorAtual || 0), 0);

      return `
        <div class="card mb-lg">
          <div class="card-header">
            <h3 class="card-title">${categoria}</h3>
            <span class="text-lg font-semibold">${formatCurrency(totalCategoria)}</span>
          </div>
          <div class="card-body" style="padding: 0;">
            <div class="table-container">
              <table class="table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Valor Atual</th>
                    <th>Data Aquisição</th>
                    <th>Produto</th>
                    <th>Objetivo</th>
                    <th>Instituição</th>
                    <th>Criado por</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  ${invs.map(inv => {
        const userName = userMap[inv.userId] || 'Desconhecido';
        const firstName = userName.split(' ')[0];
        const objetivo = objetivosMap[inv.objetivoId];
        return `
                    <tr>
                      <td><strong>${inv.nome}</strong></td>
                      <td>${formatCurrency(inv.valorAtual)}</td>
                      <td>${formatDate(inv.dataAquisicao)}</td>
                      <td>${inv.produto || '-'}</td>
                      <td>
                        <span style="font-size: 0.9rem;">
                          ${objetivo ? `${objetivo.icone || '🎯'} ${objetivo.nome}` : '-'}
                        </span>
                      </td>
                      <td>${inv.instituicao || inv.corretora || '-'}</td>
                      <td>
                        <span class="badge badge-primary" style="font-size: 0.75rem;">
                          ${firstName}
                        </span>
                      </td>
                      <td>
                        <button class="btn btn-sm btn-secondary" onclick="editarInvestimento('${inv.id}')">
                          ✏️
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deletarInvestimento('${inv.id}', '${inv.nome}')">
                          🗑️
                        </button>
                      </td>
                    </tr>
                  `}).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }).join('');
  } catch (error) {
    console.error('Erro ao renderizar investimentos:', error);
  }
}


// Abrir modal de novo investimento
async function openModalNovoInvestimento() {
  // Buscar objetivos disponíveis
  const objetivos = await getObjetivos();

  const modal = createModal('Novo Investimento', `
    <form id="form-investimento" onsubmit="handleSubmitInvestimento(event)">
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
        <label class="form-label">Valor Atual (R$)</label>
        <input type="number" class="form-input" name="valorAtual" step="0.01" required>
      </div>
      
      <div class="form-group">
        <label class="form-label">Data de Aquisição</label>
        <input type="date" class="form-input" name="dataAquisicao" required>
      </div>
      
      <div class="form-group">
        <label class="form-label">Objetivo</label>
        <select class="form-select" name="objetivoId" required>
          <option value="">Selecione um objetivo...</option>
          ${objetivos.map(obj => `<option value="${obj.id}">${obj.icone || '🎯'} ${obj.nome}</option>`).join('')}
        </select>
      </div>
      
      <div class="form-group">
        <label class="form-label">Instituição (opcional)</label>
        <input type="text" class="form-input" name="instituicao">
      </div>
      
      <div class="form-group">
        <label class="form-label">Observações (opcional)</label>
        <textarea class="form-textarea" name="observacoes" rows="3"></textarea>
      </div>
      
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </form>
  `);

  document.body.appendChild(modal);
}

// Submit do formulário de investimento
async function handleSubmitInvestimento(event) {
  event.preventDefault();

  const form = event.target;
  const formData = new FormData(form);
  const produto = formData.get('produto');

  const data = {
    nome: formData.get('nome'),
    produto: produto,
    categoria: getCategoriaFromProduto(produto), // Calcular categoria automaticamente
    valorAtual: parseFloat(formData.get('valorAtual')),
    dataAquisicao: formData.get('dataAquisicao'),
    objetivoId: formData.get('objetivoId'),
    instituicao: formData.get('instituicao') || '',
    observacoes: formData.get('observacoes') || ''
  };

  try {
    await createInvestimento(data);
    closeModal();
    await renderInvestimentos();
    await initDashboard(); // Atualizar dashboard
    showNotification('Investimento adicionado com sucesso!', 'success');
  } catch (error) {
    console.error('Erro ao criar investimento:', error);
    showNotification('Erro ao adicionar investimento', 'danger');
  }
}

// Deletar investimento
async function deletarInvestimento(id, nome) {
  if (!confirm(`Tem certeza que deseja deletar "${nome}"?`)) return;

  try {
    await deleteInvestimento(id);
    await renderInvestimentos();
    await initDashboard();
    showNotification('Investimento deletado com sucesso!', 'success');
  } catch (error) {
    console.error('Erro ao deletar investimento:', error);
    showNotification('Erro ao deletar investimento', 'danger');
  }
}

// Editar investimento
async function editarInvestimento(id) {
  try {
    // Obter dados do investimento e objetivos
    const investimentos = await getInvestimentos();
    const investimento = investimentos.find(inv => inv.id === id);
    const objetivos = await getObjetivos();

    if (!investimento) {
      showNotification('Investimento não encontrado', 'danger');
      return;
    }

    // Formatar data para input date
    const dataAquisicao = investimento.dataAquisicao.toDate ?
      investimento.dataAquisicao.toDate().toISOString().split('T')[0] :
      new Date(investimento.dataAquisicao).toISOString().split('T')[0];

    const modal = createModal('Editar Investimento', `
            <form id="form-edit-investimento" onsubmit="handleSubmitEditInvestimento(event, '${id}')">
              <div class="form-group">
                <label class="form-label">Nome</label>
                <input type="text" class="form-input" name="nome" value="${investimento.nome}" required>
              </div>
              
              <div class="form-group">
                <label class="form-label">Produto</label>
                <select class="form-select" name="produto" required>
                  <option value="">Selecione um produto...</option>
                  ${Object.entries(PRODUTOS_POR_CATEGORIA).map(([categoria, produtos]) => `
                    <optgroup label="${categoria}">
                      ${produtos.map(prod => `
                        <option value="${prod}" ${prod === investimento.produto ? 'selected' : ''}>${prod}</option>
                      `).join('')}
                    </optgroup>
                  `).join('')}
                </select>
              </div>
              
              <div class="form-group">
                <label class="form-label">Valor Atual (R$)</label>
                <input type="number" class="form-input" name="valorAtual" step="0.01" value="${investimento.valorAtual}" required>
              </div>
              
              <div class="form-group">
                <label class="form-label">Data de Aquisição</label>
                <input type="date" class="form-input" name="dataAquisicao" value="${dataAquisicao}" required>
              </div>
              
              <div class="form-group">
                <label class="form-label">Objetivo</label>
                <select class="form-select" name="objetivoId" required>
                  <option value="">Selecione um objetivo...</option>
                  ${objetivos.map(obj => `
                    <option value="${obj.id}" ${obj.id === investimento.objetivoId ? 'selected' : ''}>${obj.icone || '🎯'} ${obj.nome}</option>
                  `).join('')}
                </select>
              </div>
              
              <div class="form-group">
                <label class="form-label">Instituição (opcional)</label>
                <input type="text" class="form-input" name="instituicao" value="${investimento.instituicao || investimento.corretora || ''}">
              </div>
              
              <div class="form-group">
                <label class="form-label">Observações (opcional)</label>
                <textarea class="form-textarea" name="observacoes" rows="3">${investimento.observacoes || ''}</textarea>
              </div>
              
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
                <button type="submit" class="btn btn-primary">Salvar Alterações</button>
              </div>
            </form>
        `);

    document.body.appendChild(modal);
  } catch (error) {
    console.error('Erro ao editar investimento:', error);
    showNotification('Erro ao carregar dados do investimento', 'danger');
  }
}

// Submit do formulário de edição de investimento
async function handleSubmitEditInvestimento(event, id) {
  event.preventDefault();

  const form = event.target;
  const formData = new FormData(form);
  const produto = formData.get('produto');

  try {
    // Preparar dados para atualização
    const updateData = {
      nome: formData.get('nome'),
      produto: produto,
      categoria: getCategoriaFromProduto(produto), // Recalcular categoria
      valorAtual: parseFloat(formData.get('valorAtual')),
      dataAquisicao: firebase.firestore.Timestamp.fromDate(new Date(formData.get('dataAquisicao'))),
      instituicao: formData.get('instituicao') || '',
      observacoes: formData.get('observacoes') || '',
      objetivoId: formData.get('objetivoId')
    };

    await updateInvestimento(id, updateData);
    closeModal();
    await renderInvestimentos();
    await initDashboard(); // Atualizar dashboard
    showNotification('Investimento atualizado com sucesso!', 'success');
  } catch (error) {
    console.error('Erro ao atualizar investimento:', error);
    showNotification('Erro ao atualizar investimento', 'danger');
  }
}
