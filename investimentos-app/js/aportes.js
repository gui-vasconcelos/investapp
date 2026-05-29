// Gerenciamento de Aportes

// Renderizar tabela de aportes
// Variável global para filtro
let currentAportesUserFilter = 'all';

async function renderAportes(filterUserId = null) {
  const container = document.getElementById('aportes-container');
  if (!container) return; // Se não estiver na página certa

  if (filterUserId !== null) {
    currentAportesUserFilter = filterUserId;
  }

  // Loader inicial
  container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Histórico de Aportes</h2>
          <div style="display:flex; gap:10px; align-items:center;">
             <div class="loader-sm"></div>
          </div>
        </div>
        <div class="card-body">
           <div class="loader"></div>
        </div>
      </div>
    `;

  try {
    let aportes = await getAllAportes();
    const objetivos = await getObjetivos();
    const investimentos = await getInvestimentos();
    // Usar getFamilyMembers para consistência com nomes e IDs
    const users = await getFamilyMembers();

    // Aplicar Filtro
    if (currentAportesUserFilter !== 'all') {
      aportes = aportes.filter(a => a.userId === currentAportesUserFilter);
    }

    // HTML do Filtro
    const filterSelect = `
        <select class="form-select" style="width: auto; padding: 4px 8px; font-size: 0.9rem;" onchange="renderAportes(this.value)">
            <option value="all" ${currentAportesUserFilter === 'all' ? 'selected' : ''}>Todos</option>
            ${users.map(u => `
                <option value="${u.id}" ${currentAportesUserFilter === u.id ? 'selected' : ''}>
                    ${u.displayName || u.email.split('@')[0]}
                </option>
            `).join('')}
        </select>
    `;

    // Header com filtro e botão
    const headerHtml = `
      <div class="card-header" style="justify-content: space-between; flex-wrap: wrap; gap: 10px;">
          <h2 class="card-title">Histórico de Aportes</h2>
          <div style="display: flex; gap: 10px; align-items: center;">
            <label style="font-weight: 500; font-size: 0.9rem;">Filtrar:</label>
            ${filterSelect}
            <button class="btn btn-secondary" onclick="exportAportesCSV()" title="Exportar CSV">
                ⬇️ CSV
            </button>
            <button class="btn btn-primary" onclick="openModalNovoAporte()">
                ➕ Novo Aporte
            </button>
          </div>
      </div>
    `;

    // Helper maps
    const objetivosMap = objetivos.reduce((acc, obj) => {
      acc[obj.id] = obj;
      return acc;
    }, {});

    const investimentosMap = investimentos.reduce((acc, inv) => {
      acc[inv.id] = inv;
      return acc;
    }, {});

    const userMap = users.reduce((acc, user) => {
      acc[user.id] = user.displayName || user.email;
      return acc;
    }, {});

    if (aportes.length === 0) {
      container.innerHTML = `
          <div class="card">
            ${headerHtml}
            <div class="card-body">
              <div class="empty-state">
                <div class="empty-state-icon">💸</div>
                <h3 class="empty-state-title">Nenhum aporte registrado</h3>
                <p class="empty-state-description">Registre seus aportes financeiros para acompanhar a evolução do patrimônio.</p>
                <button class="btn btn-primary" onclick="openModalNovoAporte()">
                  Fazer primeiro aporte
                </button>
              </div>
            </div>
          </div>
        `;
      return;
    }

    container.innerHTML = `
      <div class="card">
        ${headerHtml}
        <div class="card-body">
          <div class="table-container">
            <table class="table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Nome / Investimento</th>
                  <th>Produto</th>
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
                      <td>
                        ${aporte.investimentoId ?
          `<a href="#" onclick="event.preventDefault(); openHistoricoModal('${aporte.investimentoId}', '${aporte.produto}')" style="font-weight: bold; color: var(--color-primary); text-decoration: underline;">
                                ${aporte.nome || displayName}
                             </a>`
          : `<strong>${aporte.nome || displayName}</strong>`
        }
                      </td>
                      <td>${aporte.produto || '-'}</td>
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
                        <span class="badge" style="font-size: 0.75rem; ${generateUserColors(firstName).style}">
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
    logger.error('Erro ao renderizar aportes:', error);
  }
}



// Abrir modal de novo aporte
async function openModalNovoAporte(preSelectedInvestimentoId = null) {
  try {
    const objetivos = await getObjetivos();
    const investimentos = await getInvestimentos(); // Carregar investimentos para vínculo

    if (objetivos.length === 0) {
      showNotification('Primeiro cadastre um objetivo', 'warning');
      return;
    }

    // Filtrar apenas investimentos ativos (opcional, mas bom para UX)
    const investimentosAtivos = investimentos;

    const modal = createModal('Novo Aporte/Resgate', `
        <form id="form-aporte" onsubmit="handleSubmitAporte(event)">
          
          <!-- Seleção de Vínculo -->
          <div class="form-group">
            <label class="form-label">Vincular a Investimento Existente (Opcional)</label>
            <select class="form-select" name="investimentoId" onchange="handleInvestimentoChange(this)">
              <option value="">-- Novo Investimento / Sem Vínculo --</option>
              ${investimentosAtivos.map(inv => `
                <option value="${inv.id}" 
                    ${inv.id === preSelectedInvestimentoId ? 'selected' : ''}
                    data-produto="${inv.produto}" 
                    data-categoria="${inv.categoria}" 
                    data-objetivo="${inv.objetivoId}"
                    data-instituicao="${inv.instituicao || ''}">
                    ${inv.produto} (${inv.instituicao || 'N/A'}) - Saldo: ${formatCurrency(inv.valorMercado)}
                </option>
              `).join('')}
            </select>
            <small class="text-muted">Se selecionar um existente, o saldo será atualizado automaticamente.</small>
          </div>

          <hr style="margin: 20px 0; border: 0; border-top: 1px solid var(--color-border);">

          <div class="form-group">
            <label class="form-label">Nome do Lançamento</label>
            <input type="text" class="form-input" name="nome" placeholder="Ex: Aporte Mensal CDB" required>
          </div>
          
          <div class="grid grid-cols-2 gap-md">
              <div class="form-group">
                <label class="form-label">Produto</label>
                <select class="form-select" name="produto" required>
                  <option value="">Selecione...</option>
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
                  <option value="">Selecione...</option>
                  ${objetivos.map(obj => `
                    <option value="${obj.id}">${obj.icone || '🎯'} ${obj.nome}</option>
                  `).join('')}
                </select>
              </div>
          </div>

          <div class="grid grid-cols-2 gap-md">
            <div class="form-group">
                <label class="form-label">Tipo</label>
                <select class="form-select" name="tipo" required>
                  <option value="aporte">Aporte (+)</option>
                  <option value="resgate">Resgate (-)</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Valor (R$)</label>
                <input type="number" class="form-input" name="valor" step="0.01" min="0.01" required>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-md">
            <div class="form-group">
                <label class="form-label">Data</label>
                <input type="date" class="form-input" name="data" required value="${new Date().toISOString().split('T')[0]}">
            </div>
            <div class="form-group">
                <label class="form-label">Instituição</label>
                <input type="text" class="form-input" name="instituicao" placeholder="Ex: Banco Inter">
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Observações</label>
            <textarea class="form-textarea" name="observacoes" rows="2"></textarea>
          </div>
          
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
            <button type="submit" class="btn btn-primary">Salvar Aporte</button>
          </div>
        </form>
      `);
    document.body.appendChild(modal);
    setupFormValidation('form-aporte');

    // Se houver pré-seleção, disparar evento manualmente para preencher campos
    if (preSelectedInvestimentoId) {
      const select = modal.querySelector('select[name="investimentoId"]');
      if (select) {
        handleInvestimentoChange(select);
      }
    }
  } catch (error) {
    logger.error('Erro ao abrir modal:', error);
    showNotification('Erro ao carregar dados', 'danger');
  }
}

// Auto-preencher dados ao selecionar investimento
window.handleInvestimentoChange = function (select) {
  const option = select.options[select.selectedIndex];
  if (!option.value) return; // Limpar ou manter manual se desmarcar? 
  // Se desmarcar, usuário limpa na mão ou mantem.

  const form = document.getElementById('form-aporte');
  if (!form) return;

  // Preencher campos
  if (option.dataset.produto) form.produto.value = option.dataset.produto;
  if (option.dataset.objetivo) form.objetivoId.value = option.dataset.objetivo;
  if (option.dataset.instituicao) form.instituicao.value = option.dataset.instituicao;

  // Sugerir nome
  form.nome.value = `Aporte - ${option.dataset.produto}`;
};

// Abrir Modal de Histórico
window.openHistoricoModal = async function (investimentoId, nomeInvestimento) {
  try {
    // Buscar dados OFICIAIS do investimento para o cabeçalho
    const investimento = await getInvestimentoById(investimentoId);
    if (!investimento) throw new Error('Investimento não encontrado');

    const aportes = await getAportesByInvestimento(investimentoId);

    // O valor aportado deve vir do INVESTIMENTO (que é a fonte da verdade do saldo)
    // Se o histórico estiver incompleto (investimentos antigos), usamos o acumulado do investimento.
    let totalInvestidoHeader = investimento.valorInvestido || 0;

    // Para resgates, precisamos somar do histórico pois não guardamos "total resgatado" no objeto do investimento
    let totalResgatadoHeader = 0;

    const rows = aportes.map(ap => {
      const isAporte = ap.tipo === 'aporte';
      const val = parseFloat(ap.valor);

      if (!isAporte) totalResgatadoHeader += val;

      return `
                <tr>
                    <td>${formatDate(ap.data)}</td>
                    <td>
                        <span class="badge badge-${isAporte ? 'success' : 'danger'}">
                          ${isAporte ? 'Compra' : 'Venda'}
                        </span>
                    </td>
                    <td class="${isAporte ? 'text-success' : 'text-danger'}">
                        ${isAporte ? '+' : '-'}${formatCurrency(val)}
                    </td>
                    <td class="text-sm text-muted">${ap.observacoes || '-'}</td>
                    <td>
                        <button class="btn btn-sm btn-secondary" onclick="closeModal(); editarAporte('${ap.id}')" title="Editar">✏️</button>
                        <button class="btn btn-sm btn-danger" onclick="closeModal(); deletarAporte('${ap.id}', '${ap.nome}')" title="Excluir">🗑️</button>
                    </td>
                </tr>
            `;
    }).join('');

    // Saldo Líquido no cabeçalho = Valor Atual de Mercado (Não valor investido - resgates)
    // O usuário quer ver "Quanto eu pus" vs "Quanto tirei" vs "Quanto vale".
    // Mas "Saldo Líquido" geralmente é Valor Atual. 
    // Vamos manter a lógica anterior: Aportado - Resgatado, mas ajustando o Aportado.

    const saldoLiquido = totalInvestidoHeader - totalResgatadoHeader; // Aproximação

    const modal = createModal(`Histórico: ${nomeInvestimento}`, `
            <div style="margin-bottom: 20px; display: flex; gap: 15px; flex-wrap: wrap;">
                <div class="stat-card" style="flex: 1; min-width: 120px; padding: 10px;">
                    <div class="stat-label">Total Aportado (Saldo)</div>
                    <div class="stat-value text-success" style="font-size: 1.2rem;">${formatCurrency(totalInvestidoHeader)}</div>
                </div>
                <div class="stat-card" style="flex: 1; min-width: 120px; padding: 10px;">
                    <div class="stat-label">Total Resgatado</div>
                    <div class="stat-value text-danger" style="font-size: 1.2rem;">${formatCurrency(totalResgatadoHeader)}</div>
                </div>
                <div class="stat-card" style="flex: 1; min-width: 120px; padding: 10px;">
                    <div class="stat-label">Valor de Mercado Atual</div>
                    <div class="stat-value" style="font-size: 1.2rem;">${formatCurrency(investimento.valorMercado || 0)}</div>
                </div>
            </div>

            <div class="table-container" style="max-height: 400px; overflow-y: auto;">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Data</th>
                            <th>Tipo</th>
                            <th>Valor</th>
                            <th>Obs</th>
                            <th>Ações</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows.length > 0 ? rows : '<tr><td colspan="5" class="text-center text-muted">Nenhuma movimentação encontrada.<br><small>Para investimentos antigos, o saldo inicial pode não aparecer aqui, mas consta no Total Aportado acima.</small></td></tr>'}
                    </tbody>
                </table>
            </div>
            
            <div class="modal-footer">
                <button class="btn btn-secondary" onclick="closeModal()">Fechar</button>
            </div>
        `);
    document.body.appendChild(modal);

  } catch (error) {
    logger.error('Erro ao carregar histórico:', error);
    showNotification('Erro ao carregar histórico', 'danger');
  }
};

async function handleSubmitAporte(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const produto = formData.get('produto');

  // Capturar investimentoId se existir
  const investimentoId = formData.get('investimentoId') || null;

  const data = {
    nome: formData.get('nome'),
    produto: produto,
    categoria: getCategoriaFromProduto(produto),
    objetivoId: formData.get('objetivoId'),
    investimentoId: investimentoId, // Passar o ID para o backend
    tipo: formData.get('tipo'),
    valor: parseFloat(formData.get('valor')),
    data: formData.get('data'),
    instituicao: formData.get('instituicao'),
    observacoes: formData.get('observacoes')
  };

  try {
    await createAporte(data);
    closeModal();
    await renderAportes();
    await initDashboard();

    // Atualizar tabela de investimentos se a função existir (estiver carregada)
    if (typeof renderInvestimentos === 'function') {
      await renderInvestimentos();
    }

    // Mensagem diferenciada
    if (investimentoId) {
      showNotification('Aporte realizado e saldo do investimento atualizado!', 'success');
    } else {
      showNotification('Aporte salvo com sucesso!', 'success');
    }

  } catch (error) {
    logger.error('Erro ao salvar aporte:', error);
    showNotification('Erro ao salvar aporte', 'danger');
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
    logger.error('Erro ao editar aporte:', error);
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
    logger.error('Erro ao atualizar aporte:', error);
    showNotification('Erro ao atualizar aporte', 'danger');
  }
}

// Deletar aporte (Abre Modal)
function deletarAporte(id) {
  const modal = createModal('Excluir Aporte', `
    <div style="text-align: center; padding: 20px 0;">
      <p style="font-size: 1.1rem; margin-bottom: 20px;">Tem certeza que deseja excluir este aporte?</p>
      <p style="color: var(--color-text-muted); font-size: 0.9rem;">Esta ação não pode ser desfeita.</p>
    </div>
    <div class="modal-footer" style="justify-content: center; gap: 10px;">
      <button class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
      <button class="btn btn-danger" onclick="confirmarExclusaoAporte('${id}')">Excluir Definitivamente</button>
    </div>
  `);
  document.body.appendChild(modal);
}

// Confirmar Exclusão de Aporte (Executa ação)
async function confirmarExclusaoAporte(id) {
  closeModal();
  logger.log('Confirmada exclusão do aporte:', id);

  try {
    if (typeof deleteAporte === 'function') {
      await deleteAporte(id); // Função importada do database.js
    } else {
      // Fallback
      logger.warn('Função deleteAporte do database.js não encontrada');
      await db.collection('aportes').doc(id).delete();
    }

    await renderAportes();
    await initDashboard();
    showNotification('Aporte deletado com sucesso!', 'success');
  } catch (error) {
    logger.error('Erro ao deletar aporte:', error);
    showNotification('Erro ao deletar aporte: ' + error.message, 'danger');
  }
}

// Exportar para janelas globais (necessário para onclick inline)
window.confirmarExclusaoAporte = confirmarExclusaoAporte;

// Exportar aportes para CSV
async function exportAportesCSV() {
  try {
    let aportes = await getAllAportes();
    const objetivos = await getObjetivos();
    const objetivosMap = objetivos.reduce((acc, obj) => { acc[obj.id] = obj; return acc; }, {});

    if (currentAportesUserFilter !== 'all') {
      aportes = aportes.filter(a => a.userId === currentAportesUserFilter);
    }

    const hoje = new Date().toISOString().split('T')[0];
    const headers = ['Data', 'Nome', 'Produto', 'Categoria', 'Objetivo', 'Tipo', 'Valor (R$)', 'Observações'];

    const rows = aportes.map(aporte => {
      const data = aporte.data?.toDate ? aporte.data.toDate() : new Date(aporte.data);
      const dataStr = data.toLocaleDateString('pt-BR');
      const objetivo = objetivosMap[aporte.objetivoId];
      return [
        dataStr,
        aporte.nome || '',
        aporte.produto || '',
        aporte.categoria || '',
        objetivo ? objetivo.nome : '',
        aporte.tipo === 'aporte' ? 'Aporte' : 'Resgate',
        parseFloat(aporte.valor || 0).toFixed(2),
        aporte.observacoes || ''
      ];
    });

    downloadCSV(`aportes_${hoje}.csv`, rows, headers);
    showNotification('CSV exportado com sucesso!', 'success');
  } catch (error) {
    logger.error('Erro ao exportar aportes:', error);
    showNotification('Erro ao exportar dados', 'danger');
  }
}
