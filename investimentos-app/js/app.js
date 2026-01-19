// Lógica Principal da Aplicação

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
  // Aguardar autenticação
  auth.onAuthStateChanged((user) => {
    if (user) {
      initApp();
    }
  });
});

// Inicializar aplicação
async function initApp() {
  // Atualizar perfil do usuário
  updateUserProfile();

  // Configurar navegação
  setupNavigation();

  // Carregar dashboard inicial
  await initDashboard();
}

// Atualizar perfil do usuário na sidebar
function updateUserProfile() {
  const user = getCurrentUser();
  if (!user) return;

  const nameEl = document.getElementById('user-name');
  const emailEl = document.getElementById('user-email');
  const avatarEl = document.getElementById('user-avatar');

  if (nameEl) nameEl.textContent = user.displayName || 'Usuário';
  if (emailEl) emailEl.textContent = user.email || '';

  if (avatarEl) {
    if (user.photoURL) {
      avatarEl.innerHTML = `<img src="${user.photoURL}" alt="${user.displayName}">`;
    } else {
      const initial = (user.displayName || user.email || 'U').charAt(0).toUpperCase();
      avatarEl.textContent = initial;
    }
  }
}

// Configurar navegação entre seções
function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');

  navItems.forEach(item => {
    item.addEventListener('click', async (e) => {
      e.preventDefault();
      const sectionName = item.getAttribute('data-section');
      await navigateTo(sectionName);
    });
  });
}

// Navegar para seção
async function navigateTo(sectionName) {
  // Atualizar nav ativo
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });
  document.querySelector(`[data-section="${sectionName}"]`)?.classList.add('active');

  // Mostrar seção
  document.querySelectorAll('.section').forEach(section => {
    section.classList.add('hidden');
  });
  document.getElementById(`section-${sectionName}`)?.classList.remove('hidden');

  // Atualizar título
  // Atualizar título
  const titles = {
    dashboard: 'Dashboard',
    patrimonio: 'Meu Patrimônio',
    aportes: 'Aportes e Resgates',
    objetivos: 'Meus Objetivos',
    setup: 'Configurações do Sistema',
    simulador: 'Simulador FIRE'
  };
  const headerTitle = document.getElementById('header-title');
  if (headerTitle) headerTitle.textContent = titles[sectionName] || 'Dashboard';

  // Carregar dados da seção
  switch (sectionName) {
    case 'dashboard':
      await initDashboard();
      break;
    case 'patrimonio':
      await renderInvestimentos();
      break;
    case 'aportes':
      await renderAportes();
      break;
    case 'objetivos':
      await renderObjetivos();
      break;
    case 'simulador':
      // Garante que o script foi carregado e renderiza
      if (typeof initSimulador === 'function') {
        await initSimulador();
      } else {
        console.error('initSimulador não está definido!');
        alert('Erro: O script do Simulador não foi carregado corretamente. Verifique o console.');
      }
      break;
    case 'setup':
      await initSetup();
      break;
  }
}

// Logout
async function handleLogout() {
  const modal = createModal('Confirmar Saída', `
        <p style="margin-bottom: var(--spacing-lg);">Tem certeza que deseja sair?</p>
        <div class="modal-footer">
            <button type="button" class="btn btn-secondary" onclick="closeModal()">Cancelar</button>
            <button type="button" class="btn btn-danger" onclick="confirmLogout()">Sair</button>
        </div>
    `);

  document.body.appendChild(modal);
}

// Confirmar logout
async function confirmLogout() {
  try {
    closeModal();
    await logout();
  } catch (error) {
    console.error('Erro ao fazer logout:', error);
    showNotification('Erro ao sair', 'danger');
  }
}

// Utilitários de UI

// Criar modal
function createModal(title, content) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'modal-overlay';

  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h2 class="modal-title">${title}</h2>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>
      <div class="modal-body">
        ${content}
      </div>
    </div>
  `;

  // Rastrear onde o clique começou
  let isMouseDownOnOverlay = false;

  overlay.addEventListener('mousedown', (e) => {
    isMouseDownOnOverlay = (e.target === overlay);
  });

  // Fechar APENAS se o clique começou e terminou no overlay
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay && isMouseDownOnOverlay) {
      closeModal();
    }
  });

  // Remover listeners antigos ou redundantes se houver
  const modalContainer = overlay.querySelector('.modal');
  modalContainer.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  return overlay;
}

// Fechar modal
function closeModal() {
  const modal = document.getElementById('modal-overlay');
  if (modal) modal.remove();
}

// Mostrar notificação
function showNotification(message, type = 'info') {
  // Remover notificação anterior se existir
  const existing = document.getElementById('notification');
  if (existing) existing.remove();

  const notification = document.createElement('div');
  notification.id = 'notification';
  notification.className = `alert alert-${type}`;
  notification.style.cssText = `
    position: fixed;
    top: var(--spacing-lg);
    right: var(--spacing-lg);
    z-index: 9999;
    min-width: 300px;
    animation: slideIn var(--transition-base) ease-out;
  `;
  notification.textContent = message;

  document.body.appendChild(notification);

  // Remover após 3 segundos
  setTimeout(() => {
    notification.style.animation = 'fadeOut var(--transition-base) ease-out';
    setTimeout(() => notification.remove(), 250);
  }, 3000);
}

// Abrir modal de gerenciamento familiar
async function openFamilyModal() {
  const members = await getFamilyMembers();

  const modal = createModal('Gerenciar Família', `
    <div style="margin-bottom: var(--spacing-lg);">
      <h4 style="margin-bottom: var(--spacing-md);">Membros da Família</h4>
      <div id="family-members-list">
        ${members.map(member => `
          <div style="display: flex; align-items: center; gap: var(--spacing-md); padding: var(--spacing-md); background: var(--color-surface); border-radius: var(--radius-md); margin-bottom: var(--spacing-sm);">
            <div style="width: 32px; height: 32px; border-radius: 50%; background: var(--gradient-primary); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">
              ${member.photoURL ? `<img src="${member.photoURL}" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">` : member.displayName?.charAt(0) || member.email?.charAt(0)}
            </div>
            <div style="flex: 1;">
              <div style="font-weight: 500;">${member.displayName || 'Sem nome'}</div>
              <div style="font-size: var(--font-size-sm); color: var(--color-text-muted);">${member.email}</div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
    
    <div>
      <h4 style="margin-bottom: var(--spacing-md);">Convidar Membro</h4>
      <form id="form-invite" onsubmit="handleInviteMember(event)">
        <div class="form-group">
          <label class="form-label">Email do membro</label>
          <input type="email" class="form-input" id="invite-email" placeholder="email@exemplo.com" required>
          <small style="color: var(--color-text-muted); font-size: var(--font-size-xs); display: block; margin-top: var(--spacing-xs);">
            A pessoa precisa ter feito login no app pelo menos uma vez
          </small>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" onclick="closeModal()">Fechar</button>
          <button type="submit" class="btn btn-primary">Convidar</button>
        </div>
      </form>
    </div>
  `);

  document.body.appendChild(modal);
}

// Convidar membro
async function handleInviteMember(event) {
  event.preventDefault();

  const emailInput = document.getElementById('invite-email');
  const email = emailInput.value.trim();

  // Validação básica
  if (!email) {
    showNotification('Por favor, insira um email válido', 'warning');
    return;
  }

  // Verificar se não está tentando convidar a si mesmo
  const currentUser = getCurrentUser();
  if (currentUser && currentUser.email === email) {
    showNotification('Você não pode convidar a si mesmo!', 'warning');
    return;
  }

  try {
    // Mostrar feedback de carregamento
    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Convidando...';

    await inviteFamilyMember(email);

    showNotification(`${email} foi adicionado à família com sucesso!`, 'success');

    // Limpar campo e fechar modal
    emailInput.value = '';
    closeModal();

    // Reabrir modal para mostrar membro atualizado (opcional)
    setTimeout(() => openFamilyModal(), 500);
  } catch (error) {
    console.error('Erro ao convidar:', error);

    // Mensagens de erro mais amigáveis
    let errorMessage = error.message;

    if (error.message.includes('Usuário não encontrado')) {
      errorMessage = `⚠️ ${email} ainda não tem uma conta. A pessoa precisa fazer login no app pelo menos uma vez antes de ser convidada.`;
    } else if (error.message.includes('já está nesta família')) {
      errorMessage = `ℹ️ ${email} já faz parte desta família!`;
    }

    showNotification(errorMessage, 'warning');

    // Restaurar botão
    const submitBtn = event.target.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText || 'Convidar';
    }
  }
}

// Exportar funções para uso global
window.handleLogout = handleLogout;
window.confirmLogout = confirmLogout;
window.openFamilyModal = openFamilyModal;
window.handleInviteMember = handleInviteMember;
