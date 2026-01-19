// Módulo Setup - Configurações do Sistema

let currentFamilyId = null;
let configuracoes = null;

// Inicializar módulo Setup
async function initSetup() {
    try {
        const user = auth.currentUser;
        if (!user) {
            window.location.href = 'login.html';
            return;
        }

        // Obter familyId
        const userDoc = await db.collection('users').doc(user.uid).get();
        const userData = userDoc.data();
        currentFamilyId = userData?.familyId;

        if (!currentFamilyId) {
            showError('Você precisa estar em uma família para configurar parâmetros');
            return;
        }

        // Carregar configurações existentes
        await carregarConfiguracoes();

        // Renderizar formulário
        renderFormulario();
    } catch (error) {
        console.error('Erro ao inicializar setup:', error);
        showError('Erro ao carregar configurações');
    }
}

// Carregar configurações da família
async function carregarConfiguracoes() {
    try {
        configuracoes = await getConfiguracoes(currentFamilyId);
        console.log('Configurações carregadas:', configuracoes);
    } catch (error) {
        console.error('Erro ao carregar configurações:', error);
        throw error;
    }
}

// Renderizar formulário de configurações
function renderFormulario() {
    const container = document.getElementById('setup-form-container');
    if (!container) return;

    // Calcular soma das porcentagens para validação visual
    const somaPercentagens = Object.values(configuracoes.porcentagensIdeais || {})
        .reduce((sum, val) => sum + (parseFloat(val) || 0), 0);

    const isValid = Math.abs(somaPercentagens - 100) < 0.01;

    // Calcular porcentagens por categoria
    const porcentagensPorCategoria = {};
    Object.entries(PRODUTOS_POR_CATEGORIA).forEach(([categoria, produtos]) => {
        if (categoria === 'Previdência') return; // Ignorar previdência
        porcentagensPorCategoria[categoria] = produtos.reduce((sum, produto) => {
            return sum + (parseFloat(configuracoes.porcentagensIdeais?.[produto]) || 0);
        }, 0);
    });

    const percReserva = porcentagensPorCategoria['Reserva'] || 0;
    const percRendaFixa = porcentagensPorCategoria['Renda Fixa'] || 0;
    const percRendaVariavel = porcentagensPorCategoria['Renda Variável'] || 0;

    // Injetar CSS personalizado para o Setup
    injetarEstilosSetup();

    container.innerHTML = `
        <!-- Indicadores Econômicos -->
        <div class="setup-card">
            <div class="setup-card-header">
                <span class="setup-card-icon">📈</span>
                <h3>Indicadores Econômicos</h3>
            </div>
            <div class="setup-card-body">
                <div class="setup-indicators-grid">
                    <div class="setup-indicator">
                        <label for="inflacao-anual">Inflação Média Anual</label>
                        <div class="setup-input-wrapper">
                            <input type="number" id="inflacao-anual" 
                                   value="${configuracoes.inflacaoAnual || 0}" 
                                   step="0.01" min="0" max="100">
                            <span class="setup-input-suffix">%</span>
                        </div>
                        <small>Estimativa de inflação anual (IPCA)</small>
                    </div>

                    <div class="setup-indicator">
                        <label for="selic-anual">Taxa Selic Anual</label>
                        <div class="setup-input-wrapper">
                            <input type="number" id="selic-anual" 
                                   value="${configuracoes.selicAnual || 0}" 
                                   step="0.01" min="0" max="100">
                            <span class="setup-input-suffix">%</span>
                        </div>
                        <small>Taxa básica de juros + benchmark RF</small>
                    </div>
                </div>
            </div>
        </div>

        <!-- Distribuição Ideal por Produto -->
        <div class="setup-card">
            <div class="setup-card-header">
                <span class="setup-card-icon">🎯</span>
                <h3>Distribuição Ideal por Produto</h3>
            </div>
            <div class="setup-card-body">
                <p class="setup-note">ℹ️ Produtos de Previdência não estão incluídos pois possuem aportes obrigatórios.</p>
                ${Object.entries(PRODUTOS_POR_CATEGORIA)
            .filter(([categoria]) => categoria !== 'Previdência')
            .map(([categoria, produtos]) => `
                    <div class="setup-category-section">
                        <h4 class="setup-category-title">${categoria}</h4>
                        <div class="setup-products-grid">
                            ${produtos.map(produto => `
                                <div class="setup-product-item">
                                    <span class="setup-product-name">${produto}</span>
                                    <div class="setup-input-wrapper compact">
                                        <input type="number" 
                                               id="perc-${produto.toLowerCase().replace(/\s+/g, '-')}" 
                                               class="porcentagem-ideal" 
                                               data-produto="${produto}"
                                               value="${configuracoes.porcentagensIdeais?.[produto] || 0}" 
                                               step="0.5" min="0" max="100">
                                        <span class="setup-input-suffix">%</span>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `).join('')}

                <!-- Barra de validação segmentada por categoria -->
                <div class="setup-validation ${isValid ? 'valid' : 'invalid'}">
                    <div class="setup-validation-bar segmented">
                        <div class="segment reserva" style="width: ${percReserva}%" title="Reserva: ${percReserva.toFixed(1)}%"></div>
                        <div class="segment renda-fixa" style="width: ${percRendaFixa}%" title="Renda Fixa: ${percRendaFixa.toFixed(1)}%"></div>
                        <div class="segment renda-variavel" style="width: ${percRendaVariavel}%" title="Renda Variável: ${percRendaVariavel.toFixed(1)}%"></div>
                    </div>
                    <div class="setup-validation-legend">
                        <span class="legend-item"><span class="legend-color reserva"></span> Reserva ${percReserva.toFixed(0)}%</span>
                        <span class="legend-item"><span class="legend-color renda-fixa"></span> Renda Fixa ${percRendaFixa.toFixed(0)}%</span>
                        <span class="legend-item"><span class="legend-color renda-variavel"></span> Renda Variável ${percRendaVariavel.toFixed(0)}%</span>
                    </div>
                    <div class="setup-validation-text">
                        <span class="setup-validation-value" id="soma-percentagens">${somaPercentagens.toFixed(1)}%</span>
                        <span>${isValid ? '✓ Soma correta' : '⚠️ Deve ser 100%'}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Metas Financeiras -->
        <div class="setup-card">
            <div class="setup-card-header">
                <span class="setup-card-icon">💰</span>
                <h3>Metas Financeiras</h3>
            </div>
            <div class="setup-card-body">
                <div class="setup-meta-group">
                    <label for="meta-aportes">Meta de Aportes Mensais</label>
                    <div class="setup-input-wrapper currency">
                        <span class="setup-input-prefix">R$</span>
                        <input type="number" id="meta-aportes" 
                               value="${configuracoes.metaAportesMensal || 0}" 
                               step="100" min="0">
                    </div>
                    <small>Valor mensal que planeja investir (opcional)</small>
                </div>
            </div>
        </div>

        ${configuracoes.atualizadoEm ? `
            <div class="setup-last-update">
                🕐 Última atualização: ${formatarDataHora(configuracoes.atualizadoEm)}
            </div>
        ` : ''}

        <div class="setup-actions">
            <button class="setup-btn primary" onclick="salvarConfiguracoesForm()" id="btn-salvar">
                💾 Salvar Configurações
            </button>
            <button class="setup-btn secondary" onclick="resetarConfiguracoesForm()">
                🔄 Resetar para Padrão
            </button>
        </div>
    `;

    // Adicionar event listeners para validação em tempo real
    document.querySelectorAll('.porcentagem-ideal').forEach(input => {
        input.addEventListener('input', validarSomaPercentagens);
    });
}

// Injetar estilos CSS personalizados para o Setup
function injetarEstilosSetup() {
    if (document.getElementById('setup-styles')) return;

    const styles = document.createElement('style');
    styles.id = 'setup-styles';
    styles.textContent = `
        /* Cards Setup */
        .setup-card {
            background: var(--color-bg-light);
            border-radius: 16px;
            padding: 0;
            margin-bottom: 24px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
            overflow: hidden;
        }

        .setup-card-header {
            background: linear-gradient(135deg, var(--color-primary), #667eea);
            padding: 16px 24px;
            display: flex;
            align-items: center;
            gap: 12px;
            color: white;
        }

        .setup-card-icon {
            font-size: 1.5rem;
        }

        .setup-card-header h3 {
            margin: 0;
            font-size: 1.1rem;
            font-weight: 600;
        }

        .setup-card-body {
            padding: 24px;
        }

        /* Indicators Grid */
        .setup-indicators-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
        }

        .setup-indicator {
            text-align: center;
        }

        .setup-indicator label {
            display: block;
            font-weight: 600;
            color: var(--color-text);
            margin-bottom: 8px;
            font-size: 0.9rem;
        }

        .setup-indicator small {
            display: block;
            color: var(--color-text-muted);
            font-size: 0.75rem;
            margin-top: 6px;
        }

        /* Input Wrapper */
        .setup-input-wrapper {
            display: flex;
            align-items: center;
            background: var(--color-surface);
            border: 2px solid var(--color-border-light);
            border-radius: 12px;
            padding: 4px;
            transition: all 0.2s ease;
        }

        .setup-input-wrapper:focus-within {
            border-color: var(--color-primary);
            box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.15);
        }

        .setup-input-wrapper input {
            flex: 1;
            border: none;
            background: transparent;
            padding: 10px 12px;
            font-size: 1.1rem;
            font-weight: 600;
            text-align: center;
            color: var(--color-text);
            width: 100%;
            min-width: 0;
        }

        .setup-input-wrapper input:focus {
            outline: none;
        }

        .setup-input-wrapper.compact {
            padding: 2px;
        }

        .setup-input-wrapper.compact input {
            padding: 6px 8px;
            font-size: 0.95rem;
        }

        .setup-input-wrapper.currency {
            max-width: 250px;
        }

        .setup-input-prefix,
        .setup-input-suffix {
            padding: 0 12px;
            font-weight: 600;
            color: var(--color-text-muted);
            font-size: 0.9rem;
        }

        /* Category Sections */
        .setup-category-section {
            margin-bottom: 24px;
            padding-bottom: 24px;
            border-bottom: 1px solid var(--color-border-light);
        }

        .setup-category-section:last-child {
            margin-bottom: 0;
            padding-bottom: 0;
            border-bottom: none;
        }

        .setup-category-title {
            font-size: 0.9rem;
            font-weight: 600;
            color: var(--color-primary);
            margin: 0 0 16px 0;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        /* Info Note */
        .setup-note {
            font-size: 0.85rem;
            color: var(--color-text-muted);
            background: var(--color-surface);
            padding: 12px 16px;
            border-radius: 8px;
            margin-bottom: 20px;
            border-left: 3px solid var(--color-primary);
        }

        /* Products Grid - Layout com tabela para melhor alinhamento */
        .setup-products-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
            gap: 10px;
        }

        .setup-product-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 12px;
            background: var(--color-surface);
            border-radius: 8px;
            gap: 16px;
        }

        .setup-product-name {
            font-size: 0.9rem;
            font-weight: 500;
            color: var(--color-text);
            min-width: 120px;
        }

        .setup-product-item .setup-input-wrapper {
            width: 90px;
            flex-shrink: 0;
        }


        /* Validation Bar */
        .setup-validation {
            margin-top: 20px;
            padding: 16px;
            background: var(--color-surface);
            border-radius: 12px;
        }

        .setup-validation-bar {
            height: 8px;
            background: var(--color-border-light);
            border-radius: 4px;
            overflow: hidden;
            margin-bottom: 10px;
        }

        /* Barra segmentada por categoria */
        .setup-validation-bar.segmented {
            display: flex;
            height: 12px;
        }

        .setup-validation-bar .segment {
            height: 100%;
            transition: width 0.3s ease;
        }

        .setup-validation-bar .segment.reserva {
            background: linear-gradient(90deg, #f5f5f5, #e8e8e8);
            border: 1px solid #ccc;
        }

        .setup-validation-bar .segment.renda-fixa {
            background: linear-gradient(90deg, #10b981, #22c55e);
        }

        .setup-validation-bar .segment.renda-variavel {
            background: linear-gradient(90deg, #f59e0b, #fb923c);
        }

        /* Legenda */
        .setup-validation-legend {
            display: flex;
            gap: 16px;
            margin-bottom: 8px;
            flex-wrap: wrap;
        }

        .legend-item {
            display: flex;
            align-items: center;
            gap: 6px;
            font-size: 0.8rem;
            color: var(--color-text-muted);
        }

        .legend-color {
            width: 14px;
            height: 14px;
            border-radius: 3px;
        }

        .legend-color.reserva {
            background: #f5f5f5;
            border: 1px solid #aaa;
        }

        .legend-color.renda-fixa {
            background: #10b981;
        }

        .legend-color.renda-variavel {
            background: #f59e0b;
        }

        .setup-validation-fill {
            height: 100%;
            border-radius: 4px;
            transition: width 0.3s ease;
        }

        .setup-validation.valid .setup-validation-fill {
            background: linear-gradient(90deg, #10b981, #22c55e);
        }

        .setup-validation.invalid .setup-validation-fill {
            background: linear-gradient(90deg, #f59e0b, #ef4444);
        }

        .setup-validation-text {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 0.85rem;
        }

        .setup-validation-value {
            font-weight: 700;
            font-size: 1.1rem;
        }

        .setup-validation.valid .setup-validation-value {
            color: #10b981;
        }
        .setup-validation.invalid .setup-validation-value {
            color: #ef4444;
        }

        /* Meta Group */
        .setup-meta-group {
            max-width: 400px;
        }

        .setup-meta-group label {
            display: block;
            font-weight: 600;
            margin-bottom: 8px;
        }

        .setup-meta-group small {
            display: block;
            color: var(--color-text-muted);
            font-size: 0.8rem;
            margin-top: 8px;
        }

        /* Last Update */
        .setup-last-update {
            text-align: center;
            color: var(--color-text-muted);
            font-size: 0.85rem;
            padding: 12px;
            background: var(--color-surface);
            border-radius: 8px;
            margin-bottom: 20px;
        }

        /* Action Buttons */
        .setup-actions {
            display: flex;
            gap: 12px;
            justify-content: center;
        }

        .setup-btn {
            padding: 14px 28px;
            border: none;
            border-radius: 12px;
            font-size: 1rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .setup-btn.primary {
            background: linear-gradient(135deg, var(--color-primary), #667eea);
            color: white;
        }

        .setup-btn.primary:hover:not(:disabled) {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(99, 102, 241, 0.4);
        }

        .setup-btn.primary:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }

        .setup-btn.secondary {
            background: var(--color-surface);
            color: var(--color-text);
            border: 2px solid var(--color-border-light);
        }

        .setup-btn.secondary:hover {
            background: var(--color-border-light);
        }

        /* Remove spinner from number inputs */
        .setup-input-wrapper input[type="number"]::-webkit-outer-spin-button,
        .setup-input-wrapper input[type="number"]::-webkit-inner-spin-button {
            -webkit-appearance: none;
            margin: 0;
        }

        .setup-input-wrapper input[type="number"] {
            -moz-appearance: textfield;
        }
    `;
    document.head.appendChild(styles);
}

// Validar soma das porcentagens
function validarSomaPercentagens() {
    const inputs = document.querySelectorAll('.porcentagem-ideal');
    let soma = 0;

    // Calcular porcentagens por categoria
    const porcentagensPorCategoria = { 'Reserva': 0, 'Renda Fixa': 0, 'Renda Variável': 0 };

    inputs.forEach(input => {
        const valor = parseFloat(input.value) || 0;
        soma += valor;

        // Determinar categoria do produto
        const produto = input.dataset.produto;
        if (produto && typeof PRODUTOS_POR_CATEGORIA !== 'undefined') {
            for (const [categoria, produtos] of Object.entries(PRODUTOS_POR_CATEGORIA)) {
                if (produtos.includes(produto) && porcentagensPorCategoria.hasOwnProperty(categoria)) {
                    porcentagensPorCategoria[categoria] += valor;
                    break;
                }
            }
        }
    });

    const somaSpan = document.getElementById('soma-percentagens');
    const validationDiv = document.querySelector('.setup-validation');
    const btnSalvar = document.getElementById('btn-salvar');

    if (somaSpan) somaSpan.textContent = soma.toFixed(1) + '%';

    const isValid = Math.abs(soma - 100) < 0.01;

    if (validationDiv) {
        validationDiv.className = `setup-validation ${isValid ? 'valid' : 'invalid'}`;

        // Atualizar segmentos da barra
        const segReserva = validationDiv.querySelector('.segment.reserva');
        const segRendaFixa = validationDiv.querySelector('.segment.renda-fixa');
        const segRendaVariavel = validationDiv.querySelector('.segment.renda-variavel');

        if (segReserva) segReserva.style.width = porcentagensPorCategoria['Reserva'] + '%';
        if (segRendaFixa) segRendaFixa.style.width = porcentagensPorCategoria['Renda Fixa'] + '%';
        if (segRendaVariavel) segRendaVariavel.style.width = porcentagensPorCategoria['Renda Variável'] + '%';

        // Atualizar legenda
        const legendItems = validationDiv.querySelectorAll('.legend-item');
        if (legendItems.length >= 3) {
            legendItems[0].innerHTML = `<span class="legend-color reserva"></span> Reserva ${porcentagensPorCategoria['Reserva'].toFixed(0)}%`;
            legendItems[1].innerHTML = `<span class="legend-color renda-fixa"></span> Renda Fixa ${porcentagensPorCategoria['Renda Fixa'].toFixed(0)}%`;
            legendItems[2].innerHTML = `<span class="legend-color renda-variavel"></span> Renda Variável ${porcentagensPorCategoria['Renda Variável'].toFixed(0)}%`;
        }

        const textSpan = validationDiv.querySelector('.setup-validation-text span:last-child');
        if (textSpan) textSpan.textContent = isValid ? '✓ Soma correta' : '⚠️ Deve ser 100%';
    }

    if (btnSalvar) {
        btnSalvar.disabled = !isValid;
    }

    return isValid;
}


// Salvar configurações do formulário
async function salvarConfiguracoesForm() {
    try {
        // Validar soma das porcentagens
        if (!validarSomaPercentagens()) {
            showError('A soma das porcentagens deve ser igual a 100%');
            return;
        }

        // Coletar dados do formulário
        const novasConfiguracoes = {
            inflacaoAnual: parseFloat(document.getElementById('inflacao-anual').value) || 0,
            selicAnual: parseFloat(document.getElementById('selic-anual').value) || 0,
            porcentagensIdeais: {},
            metaAportesMensal: parseFloat(document.getElementById('meta-aportes').value) || 0
        };

        // Coletar porcentagens ideais por PRODUTO (não mais por categoria)
        document.querySelectorAll('.porcentagem-ideal').forEach(input => {
            const produto = input.dataset.produto;
            novasConfiguracoes.porcentagensIdeais[produto] = parseFloat(input.value) || 0;
        });

        // Salvar no Firestore
        await salvarConfiguracoes(currentFamilyId, novasConfiguracoes);

        // Recarregar configurações
        await carregarConfiguracoes();
        renderFormulario();

        showSuccess('Configurações salvas com sucesso!');
    } catch (error) {
        console.error('Erro ao salvar configurações:', error);
        showError('Erro ao salvar configurações: ' + error.message);
    }
}

// Resetar configurações para padrão
async function resetarConfiguracoesForm() {
    const confirmar = confirm(
        '⚠️ ATENÇÃO!\n\n' +
        'Isso irá resetar todas as configurações para os valores padrão.\n\n' +
        'Deseja continuar?'
    );

    if (!confirmar) return;

    try {
        await resetConfiguracoes(currentFamilyId);
        await carregarConfiguracoes();
        renderFormulario();
        showSuccess('Configurações resetadas para valores padrão!');
    } catch (error) {
        console.error('Erro ao resetar configurações:', error);
        showError('Erro ao resetar configurações: ' + error.message);
    }
}

// Formatação de data e hora
function formatarDataHora(timestamp) {
    if (!timestamp) return '';

    let date;
    if (timestamp.toDate) {
        date = timestamp.toDate();
    } else if (timestamp instanceof Date) {
        date = timestamp;
    } else {
        return '';
    }

    const options = {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };

    return date.toLocaleString('pt-BR', options);
}

// Funções de feedback
function showSuccess(message) {
    showNotification(message, 'success');
}

function showError(message) {
    showNotification(message, 'warning');
}

// Auto-inicializar quando a seção Setup for ativada
document.addEventListener('DOMContentLoaded', () => {
    // O init será chamado quando o usuário navegar para a seção
});
