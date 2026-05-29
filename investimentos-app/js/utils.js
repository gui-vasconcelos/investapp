// Utilitários compartilhados

// Logger condicional — ativar com window.DEBUG = true no console
const logger = {
  log(...args) {
    if (window.DEBUG) console.log(...args);
  },
  warn(...args) {
    if (window.DEBUG) console.warn(...args);
  },
  error(...args) {
    // Erros sempre aparecem para facilitar debug em produção
    console.error(...args);
  }
};

// Formatar valor monetário em BRL
function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value || 0);
}

// Formatar timestamp/date para pt-BR
function formatDate(timestamp) {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

// Gerar cores consistentes baseadas no nome (usada em dashboard e charts)
function generateUserColors(name) {
  if (!name) return { background: '#f8fafc', color: '#475569' };

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }

  const h = Math.abs(hash) % 360;
  const s = 70 + (Math.abs(hash) % 20);
  const bgL = 93 + (Math.abs(hash) % 5);
  const textL = 20 + (Math.abs(hash) % 15);

  const background = `hsl(${h}, ${s}%, ${bgL}%)`;
  const color = `hsl(${h}, ${s}%, ${textL}%)`;
  const border = `hsl(${h}, ${s}%, ${bgL - 10}%)`;

  return {
    background,
    color,
    style: `background-color: ${background}; color: ${color}; border: 1px solid ${border}; font-weight: 500;`
  };
}

// Gerar cor para gráficos (retorna background com alpha)
function generateUserColorsChart(name) {
  if (!name) return { background: '#cbd5e1' };
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return { background: `hsla(${h}, 70%, 60%, 0.8)` };
}

// Modal de confirmação reutilizável
// Chame: showConfirmModal('Mensagem?', () => { /* ação */ })
function showConfirmModal(message, onConfirm, { title = 'Confirmar', confirmLabel = 'Confirmar', danger = false } = {}) {
  // Remover modal anterior se houver
  const existing = document.getElementById('modal-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'modal-overlay';

  const btnClass = danger ? 'btn-danger' : 'btn-primary';

  overlay.innerHTML = `
    <div class="modal" style="max-width: 420px;">
      <div class="modal-header">
        <h2 class="modal-title">${title}</h2>
        <button class="modal-close" id="confirm-modal-close">&times;</button>
      </div>
      <div class="modal-body">
        <p style="margin-bottom: var(--spacing-lg); font-size: 1rem;">${message}</p>
        <div class="modal-footer" style="justify-content: flex-end; gap: 10px;">
          <button class="btn btn-secondary" id="confirm-modal-cancel">Cancelar</button>
          <button class="btn ${btnClass}" id="confirm-modal-ok">${confirmLabel}</button>
        </div>
      </div>
    </div>
  `;

  const close = () => overlay.remove();

  overlay.querySelector('#confirm-modal-close').addEventListener('click', close);
  overlay.querySelector('#confirm-modal-cancel').addEventListener('click', close);
  overlay.querySelector('#confirm-modal-ok').addEventListener('click', () => {
    close();
    onConfirm();
  });

  overlay.addEventListener('mousedown', (e) => {
    if (e.target === overlay) overlay.remove();
  });

  document.body.appendChild(overlay);
}

// Exportar dados para CSV e disparar download
function downloadCSV(filename, rows, headers) {
  const BOM = '﻿'; // BOM para compatibilidade com Excel (UTF-8)
  const escape = (val) => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    // Encapsular em aspas se tiver vírgula, aspas ou quebra de linha
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  };

  const csvContent = [
    headers.map(escape).join(','),
    ...rows.map(row => row.map(escape).join(','))
  ].join('\n');

  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Adicionar estilos de validação de formulário (injetado uma vez)
(function injectValidationStyles() {
  if (document.getElementById('utils-validation-styles')) return;
  const style = document.createElement('style');
  style.id = 'utils-validation-styles';
  style.textContent = `
    .field-error {
      border-color: #ef4444 !important;
      box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.15) !important;
    }
    .error-message {
      color: #ef4444;
      font-size: 0.78rem;
      margin-top: 4px;
      display: block;
    }
  `;
  document.head.appendChild(style);
})();

// Adicionar validação em tempo real a um formulário
// Chamar após o modal ser adicionado ao DOM
function setupFormValidation(formId) {
  const form = document.getElementById(formId);
  if (!form) return;

  const requiredFields = form.querySelectorAll('[required]');

  requiredFields.forEach(field => {
    field.addEventListener('blur', () => validateField(field));
    field.addEventListener('input', () => {
      if (field.classList.contains('field-error')) validateField(field);
    });
  });

  // Interceptar submit para validar todos de uma vez
  form.addEventListener('submit', (e) => {
    let valid = true;
    requiredFields.forEach(field => {
      if (!validateField(field)) valid = false;
    });
    if (!valid) e.stopImmediatePropagation();
  }, true);
}

function validateField(field) {
  const isEmpty = field.value.trim() === '';
  const errId = `err-${field.name || field.id}`;

  let errEl = field.parentElement.querySelector('.error-message');

  if (isEmpty) {
    field.classList.add('field-error');
    if (!errEl) {
      errEl = document.createElement('span');
      errEl.className = 'error-message';
      errEl.id = errId;
      field.parentElement.appendChild(errEl);
    }
    errEl.textContent = 'Este campo é obrigatório';
    return false;
  } else {
    field.classList.remove('field-error');
    if (errEl) errEl.remove();
    return true;
  }
}
