// Gestão de Patrimônio
// CATEGORIAS e PRODUTOS definidos em produtos.js


// Renderizar lista de investimentos
// Função para gerar cor consistente baseada no ID ou nome do usuário (Match com Charts.js)
function getUserColor(name) {
  if (!name) return 'background-color: #cbd5e1; color: #1e293b';

  // Hash simples
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }

  // Estilo Outline: Fundo branco, Borda colorida, Texto colorido (Igual Aportes)
  const h = Math.abs(hash) % 360;
  const color = `hsla(${h}, 70%, 45%, 1)`;

  return `background-color: #ffffff; border: 1px solid ${color}; color: ${color}; font-weight: 700;`;
}

// Variável global para armazenar o filtro atual
let currentUserIdFilter = 'all';

async function renderInvestimentos(filterUserId = null) {
  const container = document.getElementById('investimentos-container');
  if (!container) return;

  // Atualizar filtro global se fornecido
  if (filterUserId !== null) {
    currentUserIdFilter = filterUserId;
  }

  try {
    let investimentos = await getInvestimentos();
    const membros = await getFamilyMembers();

    // Renderizar Wrapper com Filtros (apenas na primeira renderização ou recriar sempre)
    // Vamos recriar o header de filtros para garantir estado atualizado
    const filterHtml = `
      <div class="filters-container mb-md" style="display: flex; justify-content: flex-end; align-items: center; gap: 10px; background: var(--color-surface); padding: 10px; border-radius: var(--radius-md);">
        <label style="font-weight: 500; font-size: 0.9rem;">Filtrar por Pessoa:</label>
        <select id="patrimonio-user-filter" class="form-select" style="width: auto; padding: 4px 8px;" onchange="renderInvestimentos(this.value)">
          <option value="all" ${currentUserIdFilter === 'all' ? 'selected' : ''}>Todos</option>
          ${membros.map(m => `
            <option value="${m.id}" ${currentUserIdFilter === m.id ? 'selected' : ''}>
              ${m.displayName || m.email.split('@')[0]}
            </option>
          `).join('')}
        </select>
      </div>
    `;

    // Aplicar Filtro
    if (currentUserIdFilter !== 'all') {
      investimentos = investimentos.filter(inv => inv.userId === currentUserIdFilter);
    }

    if (investimentos.length === 0 && currentUserIdFilter === 'all') {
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

    // Calcular totais gerais
    const totalInvestido = investimentos.reduce((sum, inv) => sum + (inv.valorInvestido || inv.valorAtual || 0), 0);
    const totalMercado = investimentos.reduce((sum, inv) => sum + (inv.valorMercado || inv.valorInvestido || inv.valorAtual || 0), 0);
    const rentabilidadeTotal = calcularRentabilidade(totalInvestido, totalMercado);

    // Resumo geral
    const resumoHtml = `
      <div class="patrimonio-resumo mb-lg">
        <div class="resumo-card">
          <span class="resumo-label">💰 Total Investido</span>
          <span class="resumo-valor">${formatCurrency(totalInvestido)}</span>
        </div>
        <div class="resumo-card">
          <span class="resumo-label">📊 Valor de Mercado</span>
          <span class="resumo-valor">${formatCurrency(totalMercado)}</span>
        </div>
        <div class="resumo-card ${rentabilidadeTotal >= 0 ? 'positivo' : 'negativo'}">
          <span class="resumo-label">📈 Rentabilidade</span>
          <span class="resumo-valor">${rentabilidadeTotal >= 0 ? '+' : ''}${rentabilidadeTotal.toFixed(2)}%</span>
          <span class="resumo-diff">${formatCurrency(totalMercado - totalInvestido)}</span>
        </div>
        <button class="btn btn-secondary" onclick="abrirModalAtualizarValores()">
          🔄 Atualizar Valores
        </button>
      </div>
    `;

    // Estilos inline para o resumo
    const estilosResumo = `
      <style>
        .patrimonio-resumo {
          display: flex;
          gap: 16px;
          align-items: center;
          flex-wrap: wrap;
          padding: 16px;
          background: var(--color-surface);
          border-radius: 12px;
        }
        .resumo-card {
          display: flex;
          flex-direction: column;
          padding: 12px 20px;
          background: var(--color-bg-light);
          border-radius: 8px;
          min-width: 150px;
        }
        .resumo-label {
          font-size: 0.8rem;
          color: var(--color-text-muted);
          margin-bottom: 4px;
        }
        .resumo-valor {
          font-size: 1.2rem;
          font-weight: 700;
          color: var(--color-text);
        }
        .resumo-diff {
          font-size: 0.85rem;
          margin-top: 2px;
        }
        .resumo-card.positivo .resumo-valor,
        .resumo-card.positivo .resumo-diff { color: #10b981; }
        .resumo-card.negativo .resumo-valor,
        .resumo-card.negativo .resumo-diff { color: #ef4444; }
        .rentabilidade-badge {
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 0.8rem;
          font-weight: 600;
        }
        .rentabilidade-badge.positivo { background: #d1fae5; color: #065f46; }
        .rentabilidade-badge.negativo { background: #fee2e2; color: #991b1b; }
        .valor-mercado-input {
          width: 100px;
          padding: 4px 8px;
          border: 1px solid var(--color-border);
          border-radius: 4px;
          font-size: 0.9rem;
          text-align: right;
        }
        .valor-mercado-input:focus { border-color: var(--color-primary); outline: none; }
      </style>
    `;

    container.innerHTML = filterHtml + estilosResumo + resumoHtml + Object.entries(grouped).map(([categoria, invs]) => {
      const totalCategoriaInvestido = invs.reduce((sum, inv) => sum + (inv.valorInvestido || inv.valorAtual || 0), 0);
      const totalCategoriaMercado = invs.reduce((sum, inv) => sum + (inv.valorMercado || inv.valorInvestido || inv.valorAtual || 0), 0);
      const rentCategoria = calcularRentabilidade(totalCategoriaInvestido, totalCategoriaMercado);

      return `
        <div class="card mb-lg">
          <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
            <h3 class="card-title">${categoria}</h3>
            <div style="text-align: right;">
              <span class="text-lg font-semibold">${formatCurrency(totalCategoriaMercado)}</span>
              <span class="rentabilidade-badge ${rentCategoria >= 0 ? 'positivo' : 'negativo'}" style="margin-left: 8px;">
                ${rentCategoria >= 0 ? '+' : ''}${rentCategoria.toFixed(1)}%
              </span>
            </div>
          </div>
          <div class="card-body" style="padding: 0;">
            <div class="table-container">
              <table class="table">
                <thead>
                  <tr>
                    <th style="text-align: left;">Nome</th>
                    <th style="text-align: left;">Produto</th>
                    <th style="text-align: right;">Investido</th>
                    <th style="text-align: right;">Mercado</th>
                    <th style="text-align: center;">Rent.</th>
                    <th style="text-align: left;">Objetivo</th>
                    <th style="text-align: left;">Instituição</th>
                    <th style="text-align: center;">Resp.</th>
                    <th style="text-align: center;">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  ${invs.map(inv => {
        const userName = userMap[inv.userId] || 'Desconhecido';
        const firstName = userName.split(' ')[0];
        const objetivo = objetivosMap[inv.objetivoId];
        const valorInv = inv.valorInvestido || inv.valorAtual || 0;
        const valorMerc = inv.valorMercado || valorInv;
        const rent = calcularRentabilidade(valorInv, valorMerc);
        // Usar o NOME para gerar a cor, assim bate com o gráfico que usa nomes
        const userColor = getUserColor(firstName);
        return `
                    <tr>
                      <td style="text-align: left;">
                          <a href="#" onclick="event.preventDefault(); openHistoricoModal('${inv.id}', '${inv.nome}')" style="font-weight: bold; color: inherit; text-decoration: none;" onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'">
                              ${inv.nome}
                          </a>
                      </td>
                      <td style="text-align: left;"><span style="font-size: 0.85rem;">${inv.produto || '-'}</span></td>
                      <td style="text-align: right;">${formatCurrency(valorInv)}</td>
                      <td style="text-align: right;">
                        <input type="number" 
                               class="valor-mercado-input" 
                               style="text-align: right;"
                               value="${valorMerc.toFixed(2)}"
                               data-id="${inv.id}"
                               onchange="atualizarValorInline(this)">
                      </td>
                      <td style="text-align: center;">
                        <span class="rentabilidade-badge ${rent >= 0 ? 'positivo' : 'negativo'}">
                          ${rent >= 0 ? '+' : ''}${rent.toFixed(1)}%
                        </span>
                      </td>
                      <td style="text-align: left;">
                        <span style="font-size: 0.85rem;">
                          ${objetivo ? `${objetivo.icone || '🎯'} ${objetivo.nome}` : '-'}
                        </span>
                      </td>
                      <td style="text-align: left; font-size: 0.85rem;">${inv.instituicao || inv.corretora || '-'}</td>
                      <td style="text-align: center;">
                         <span title="${userName}" style="font-size: 0.75rem; padding: 2px 8px; border-radius: 12px; ${userColor}">
                           ${firstName.toUpperCase()}
                         </span>
                      </td>
                      <td style="text-align: center;">
                        <button class="btn btn-sm btn-success" title="Novo Aporte" onclick="openModalNovoAporte('${inv.id}')" style="margin-right: 4px;">
                          💰
                        </button>
                        <button class="btn btn-sm btn-secondary" title="Editar" onclick="editarInvestimento('${inv.id}')">
                          ✏️
                        </button>
                        <button class="btn btn-sm btn-danger" title="Excluir" onclick="deletarInvestimento('${inv.id}', '${inv.nome}')">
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
    logger.error('Erro ao renderizar investimentos:', error);
  }
}

// Exportar patrimônio para CSV
async function exportPatrimonioCSV() {
  try {
    const investimentos = await getInvestimentos();
    const objetivos = await getObjetivos();
    const objetivosMap = {};
    objetivos.forEach(obj => { objetivosMap[obj.id] = obj; });

    const hoje = new Date().toISOString().split('T')[0];
    const headers = ['Nome', 'Produto', 'Categoria', 'Instituição', 'Valor Investido (R$)', 'Valor Mercado (R$)', 'Rentabilidade (%)', 'Objetivo'];

    const rows = investimentos.map(inv => {
      const valorInv = inv.valorInvestido || inv.valorAtual || 0;
      const valorMerc = inv.valorMercado || valorInv;
      const rent = valorInv > 0 ? ((valorMerc - valorInv) / valorInv * 100).toFixed(2) : '0.00';
      const objetivo = objetivosMap[inv.objetivoId];
      return [
        inv.nome || '',
        inv.produto || '',
        inv.categoria || '',
        inv.instituicao || inv.corretora || '',
        valorInv.toFixed(2),
        valorMerc.toFixed(2),
        rent,
        objetivo ? objetivo.nome : ''
      ];
    });

    downloadCSV(`patrimonio_${hoje}.csv`, rows, headers);
    showNotification('CSV exportado com sucesso!', 'success');
  } catch (error) {
    logger.error('Erro ao exportar patrimônio:', error);
    showNotification('Erro ao exportar dados', 'danger');
  }
}

// Atualizar valor de mercado inline (direto na tabela)
async function atualizarValorInline(input) {
  const id = input.dataset.id;
  const novoValor = parseFloat(input.value);

  if (isNaN(novoValor) || novoValor < 0) {
    showNotification('Valor inválido', 'danger');
    return;
  }

  try {
    await atualizarValorMercado(id, novoValor);
    await renderInvestimentos();
    await initDashboard();
    showNotification('Valor atualizado!', 'success');
  } catch (error) {
    logger.error('Erro ao atualizar valor:', error);
    showNotification('Erro ao atualizar valor', 'danger');
  }
}

// Abrir modal para atualizar valores em lote
async function abrirModalAtualizarValores() {
  const investimentos = await getInvestimentos();

  const modal = createModal('Atualizar Valores de Mercado', `
    <p style="margin-bottom: 16px; color: var(--color-text-muted);">
      📅 Atualize os valores de mercado atuais dos seus investimentos.
    </p>
    <form id="form-atualizar-valores" onsubmit="handleAtualizarValoresEmLote(event)">
      <div style="max-height: 400px; overflow-y: auto;">
        ${investimentos.map(inv => {
    const valorMerc = inv.valorMercado || inv.valorInvestido || inv.valorAtual || 0;
    return `
            <div class="form-group" style="display: flex; align-items: center; gap: 16px; margin-bottom: 8px;">
              <span style="flex: 1; font-weight: 500;">${inv.nome}</span>
              <span style="color: var(--color-text-muted); font-size: 0.85rem;">${inv.produto}</span>
              <input type="number" 
                     class="form-input" 
                     name="valor-${inv.id}" 
                     value="${valorMerc.toFixed(2)}"
                     step="0.01"
                     style="width: 120px; text-align: right;">
            </div>
          `;
  }).join('')}
      </div>
      <div class="modal-footer" style="margin-top: 16px;">
        <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn btn-primary">💾 Salvar Todos</button>
      </div>
    </form>
  `);

  document.body.appendChild(modal);
}

// Submit do formulário de atualização em lote
async function handleAtualizarValoresEmLote(event) {
  event.preventDefault();

  const form = event.target;
  const formData = new FormData(form);
  const atualizacoes = [];

  for (const [key, value] of formData.entries()) {
    if (key.startsWith('valor-')) {
      const id = key.replace('valor-', '');
      atualizacoes.push({ id, novoValor: parseFloat(value) });
    }
  }

  try {
    await atualizarValoresMercadoEmLote(atualizacoes);
    closeModal();
    await renderInvestimentos();
    await initDashboard();
    showNotification('Valores atualizados com sucesso!', 'success');
  } catch (error) {
    logger.error('Erro ao atualizar valores em lote:', error);
    showNotification('Erro ao atualizar valores', 'danger');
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
  setupFormValidation('form-investimento');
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
    logger.error('Erro ao criar investimento:', error);
    showNotification('Erro ao adicionar investimento', 'danger');
  }
}

// Deletar investimento (Abre Modal)
function deletarInvestimento(id, nome) {
  // Escapar aspas simples no nome para evitar erro de sintaxe no onclick
  const nomeEscapado = nome.replace(/'/g, "\\'");

  const modal = createModal('Excluir Investimento', `
    <div style="text-align: center; padding: 20px 0;">
      <p style="font-size: 1.1rem; margin-bottom: 20px;">Tem certeza que deseja excluir <strong>${nome}</strong>?</p>
      <p style="color: var(--color-danger); font-size: 0.9rem; font-weight: bold;">⚠️ Atenção: Isso excluirá o histórico de valorização deste item.</p>
    </div>
    <div class="modal-footer" style="justify-content: center; gap: 10px;">
      <button class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
      <button class="btn btn-danger" onclick="confirmarExclusaoInvestimento('${id}')">Excluir Definitivamente</button>
    </div>
  `);
  document.body.appendChild(modal);
}

// Confirmar Exclusão de Investimento (Executa ação)
async function confirmarExclusaoInvestimento(id) {
  closeModal();
  logger.log('Confirmada exclusão do investimento:', id);

  try {
    await deleteInvestimento(id);
    await renderInvestimentos();
    await initDashboard();
    showNotification('Investimento deletado com sucesso!', 'success');
  } catch (error) {
    logger.error('Erro ao deletar investimento:', error);
    showNotification('Erro ao deletar investimento: ' + error.message, 'danger');
  }
}

window.confirmarExclusaoInvestimento = confirmarExclusaoInvestimento;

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
                <input type="number" class="form-input" name="valorAtual" step="0.01" value="${(investimento.valorMercado || investimento.valorInvestido || 0).toFixed(2)}" required>
              </div>

               <div class="form-group">
                <label class="form-label">Total Investido (Custo) (R$)</label>
                <input type="number" class="form-input" name="valorInvestido" step="0.01" value="${(investimento.valorInvestido || 0).toFixed(2)}" required>
                <small class="text-muted" style="display:block; margin-top:5px;">Ajuste apenas se o valor de custo estiver incorreto.</small>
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
    logger.error('Erro ao editar investimento:', error);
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
    const valorNovo = parseFloat(formData.get('valorAtual'));
    const valorInvestidoNovo = parseFloat(formData.get('valorInvestido'));

    const updateData = {
      nome: formData.get('nome'),
      produto: produto,
      categoria: getCategoriaFromProduto(produto), // Recalcular categoria
      valorMercado: valorNovo, // Atualizar valorMercado
      valorInvestido: valorInvestidoNovo, // Atualizar valorInvestido (Custo)
      dataAquisicao: firebase.firestore.Timestamp.fromDate(new Date(formData.get('dataAquisicao'))),
      instituicao: formData.get('instituicao') || '',
      observacoes: formData.get('observacoes') || '',
      objetivoId: formData.get('objetivoId')
    };

    // Se mudou o valor no modal de edição, assumimos que é uma CORREÇÃO de saldo atual.
    // Para manter consistência, se não houver diferença, mantemos.
    // NOTA: Para valorização de mercado, ideal é usar a tabela. Aqui é edição cadastral.

    await updateInvestimento(id, updateData);
    closeModal();
    await renderInvestimentos();
    await initDashboard(); // Atualizar dashboard
    showNotification('Investimento atualizado com sucesso!', 'success');
  } catch (error) {
    logger.error('Erro ao atualizar investimento:', error);
    showNotification('Erro ao atualizar investimento', 'danger');
  }
}
