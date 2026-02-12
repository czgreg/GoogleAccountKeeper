/**
 * 渲染进程 — UI 交互逻辑
 */

let accounts = [];
let currentView = 'list'; // 'list' | 'detail'
let editingAccountId = null;

// ============ DOM 元素 ============

const el = {
  listView: document.getElementById('list-view'),
  detailView: document.getElementById('detail-view'),
  detailContent: document.getElementById('detail-content'),
  accountList: document.getElementById('account-list'),
  emptyState: document.getElementById('empty-state'),
  modalOverlay: document.getElementById('modal-overlay'),
  modalTitle: document.getElementById('modal-title'),
  inputEmail: document.getElementById('input-email'),
  inputDate: document.getElementById('input-date'),
  inputNotes: document.getElementById('input-notes'),
  btnAdd: document.getElementById('btn-add'),
  btnAddEmpty: document.getElementById('btn-add-empty'),
  btnSave: document.getElementById('btn-save'),
  btnCancel: document.getElementById('btn-cancel'),
  btnQuit: document.getElementById('btn-quit'),
  footerCount: document.getElementById('footer-count'),
};

// ============ 初始化 ============

async function init() {
  accounts = await window.api.getAccounts();
  renderList();
  bindEvents();
}

function bindEvents() {
  el.btnAdd.addEventListener('click', () => openModal());
  el.btnAddEmpty.addEventListener('click', () => openModal());
  el.btnSave.addEventListener('click', handleSave);
  el.btnCancel.addEventListener('click', closeModal);
  el.btnQuit.addEventListener('click', () => window.api.quitApp());

  el.modalOverlay.addEventListener('click', (e) => {
    if (e.target === el.modalOverlay) closeModal();
  });

  // ESC 快捷键
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (el.modalOverlay.style.display !== 'none') {
        closeModal();
      } else if (currentView === 'detail') {
        showList();
      }
    }
  });
}

// ============ 列表视图 ============

function renderList() {
  el.footerCount.textContent = `${accounts.length} 个账号`;

  if (accounts.length === 0) {
    el.accountList.style.display = 'none';
    el.emptyState.style.display = '';
    return;
  }

  el.emptyState.style.display = 'none';
  el.accountList.style.display = '';

  // 按风险等级排序：高风险在前
  const riskOrder = { critical: 0, high: 1, medium: 2, low: 3, safe: 4 };
  const sorted = [...accounts].sort((a, b) => {
    const ra = NurturingEngine.currentPhase(a.purchaseDate).risk;
    const rb = NurturingEngine.currentPhase(b.purchaseDate).risk;
    return riskOrder[ra] - riskOrder[rb];
  });

  el.accountList.innerHTML = sorted.map(acc => {
    const phase = NurturingEngine.currentPhase(acc.purchaseDate);
    const days = NurturingEngine.daysSince(acc.purchaseDate);
    const progress = NurturingEngine.progressPercent(acc.purchaseDate);
    const riskMeta = NurturingEngine.RISK_META[phase.risk];

    return `
      <div class="account-card" data-id="${acc.id}" data-risk="${phase.risk}">
        <div class="risk-badge ${phase.risk}">${riskMeta.icon}</div>
        <div class="card-info">
          <div class="card-email">${escHtml(acc.email)}</div>
          <div class="card-meta">
            <span class="card-day">第 ${days} 天</span>
            <span>·</span>
            <span class="card-phase ${phase.risk}">${phase.title}</span>
          </div>
          <div class="card-progress">
            <div class="card-progress-bar bg-${phase.risk}" style="width: ${progress}%"></div>
          </div>
        </div>
        <span class="card-arrow">›</span>
      </div>
    `;
  }).join('');

  // 绑定点击事件
  el.accountList.querySelectorAll('.account-card').forEach(card => {
    card.addEventListener('click', () => {
      const id = card.dataset.id;
      const acc = accounts.find(a => a.id === id);
      if (acc) showDetail(acc);
    });
  });
}

// ============ 详情视图 ============

function showDetail(account) {
  currentView = 'detail';
  el.listView.style.display = 'none';
  el.detailView.style.display = '';
  el.detailView.classList.add('view-enter');

  renderDetail(account);
}

function showList() {
  currentView = 'list';
  el.detailView.style.display = 'none';
  el.listView.style.display = '';
  renderList();
}

function renderDetail(account) {
  const phase = NurturingEngine.currentPhase(account.purchaseDate);
  const days = NurturingEngine.daysSince(account.purchaseDate);
  const progress = NurturingEngine.progressPercent(account.purchaseDate);
  const riskMeta = NurturingEngine.RISK_META[phase.risk];
  const recommendations = NurturingEngine.recommendations(phase.key);
  const warnings = NurturingEngine.warnings(phase.key);
  const actionLinks = NurturingEngine.actionLinks(phase.key, account);
  const milestones = NurturingEngine.milestones(account);
  const showGolden = ['critical', 'high', 'medium'].includes(phase.risk);
  const goldenRules = showGolden ? NurturingEngine.goldenRules(phase.risk) : [];

  // 阶段时间轴 segments
  const allPhases = Object.values(NurturingEngine.PHASES);
  const phaseTimeline = allPhases.map(p => {
    const active = p.key === phase.key;
    const passed = NurturingEngine.daysSince(account.purchaseDate) > p.days[1];
    return `<div class="phase-segment bg-${p.risk}" style="opacity: ${active ? 1 : passed ? 0.6 : 0.15}"></div>`;
  }).join('');

  el.detailContent.innerHTML = `
    <div class="detail-header">
      <button class="detail-back" id="btn-back">‹ 返回列表</button>
      <div class="detail-email">${escHtml(account.email)}</div>
      <div class="detail-meta">
        <span>📅 第 ${days} 天</span>
        <span class="detail-risk ${phase.risk}">${riskMeta.icon} 风险: ${riskMeta.label}</span>
      </div>
      <div class="detail-subtitle">${phase.subtitle || phase.title}</div>
    </div>

    <div class="progress-section">
      <div class="progress-label">
        <span>养号进度</span>
        <span class="color-${phase.risk}">${progress}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill bg-${phase.risk}" style="width: ${progress}%"></div>
      </div>
      <div class="phase-timeline">${phaseTimeline}</div>
    </div>

    <div class="tips-section">
      ${recommendations.length > 0 ? `
        <div class="tips-card recommend">
          <div class="tips-title green">✅ 今日建议</div>
          ${recommendations.map(t => `<div class="tips-item">${escHtml(t)}</div>`).join('')}
        </div>
      ` : ''}

      ${warnings.length > 0 ? `
        <div class="tips-card warning">
          <div class="tips-title red">❌ 注意事项</div>
          ${warnings.map(w => `<div class="tips-item">${escHtml(w)}</div>`).join('')}
        </div>
      ` : ''}

      ${goldenRules.length > 0 ? `
        <div class="tips-card golden">
          <div class="tips-title orange">💎 黄金准则</div>
          ${goldenRules.map(r => `<div class="tips-item">· ${escHtml(r)}</div>`).join('')}
        </div>
      ` : ''}
    </div>

    ${actionLinks.length > 0 ? `
    <div class="action-links-section">
      <div class="action-links-title">🔗 快捷操作</div>
      <div class="action-links-grid">
        ${actionLinks.map(link => `
          <div class="action-link-row">
            <button class="action-link-btn" data-url="${escHtml(link.url)}">
              <span class="action-link-icon">${link.icon}</span>
              <span class="action-link-label">${escHtml(link.label)}</span>
              <span class="action-link-arrow">↗</span>
            </button>
            ${link.field ? `<button class="action-confirm-btn" data-field="${link.field}" title="确认已完成">✓</button>` : ''}
          </div>
        `).join('')}
      </div>
    </div>
    ` : ''}

    <div class="milestones-section">
      <div class="milestone-title">📋 里程碑</div>
      ${milestones.map((m, i) => `
        <div class="milestone-item" data-index="${i}" ${m.field ? `data-field="${m.field}"` : ''}>
          <div class="milestone-checkbox ${m.done ? 'checked' : ''}">${m.done ? '✓' : ''}</div>
          <span>${escHtml(m.label)}</span>
        </div>
      `).join('')}
    </div>

    <div class="detail-actions">
      <button class="btn-danger" id="btn-delete">🗑 删除账号</button>
    </div>
  `;

  // 绑定事件
  el.detailContent.querySelector('#btn-back').addEventListener('click', showList);

  el.detailContent.querySelector('#btn-delete').addEventListener('click', async () => {
    accounts = accounts.filter(a => a.id !== account.id);
    await window.api.saveAccounts(accounts);
    showList();
  });

  // 快捷操作链接 — 打开浏览器
  el.detailContent.querySelectorAll('.action-link-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      window.api.openURL(btn.dataset.url);
    });
  });

  // 快捷操作 — 确认已完成
  el.detailContent.querySelectorAll('.action-confirm-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const field = btn.dataset.field;
      const acc = accounts.find(a => a.id === account.id);
      if (!acc) return;
      acc[field] = true;
      await window.api.saveAccounts(accounts);
      renderDetail(acc); // 重新渲染，已完成的链接将消失
    });
  });

  // 里程碑 toggle
  el.detailContent.querySelectorAll('.milestone-item[data-field]').forEach(item => {
    item.addEventListener('click', async () => {
      const field = item.dataset.field;
      const acc = accounts.find(a => a.id === account.id);
      if (!acc) return;
      acc[field] = !acc[field];
      await window.api.saveAccounts(accounts);
      renderDetail(acc);
    });
  });
}

// ============ 模态框 ============

function openModal(account = null) {
  editingAccountId = account?.id || null;
  el.modalTitle.textContent = account ? '编辑账号' : '添加 Google 账号';
  el.inputEmail.value = account?.email || '';
  el.inputDate.value = account?.purchaseDate?.split('T')[0] || new Date().toISOString().split('T')[0];
  el.inputNotes.value = account?.notes || '';
  el.btnSave.textContent = account ? '保存' : '添加';
  el.modalOverlay.style.display = '';
  el.inputEmail.focus();
}

function closeModal() {
  el.modalOverlay.style.display = 'none';
  editingAccountId = null;
}

async function handleSave() {
  const email = el.inputEmail.value.trim();
  const date = el.inputDate.value;
  const notes = el.inputNotes.value.trim();

  if (!email || !email.includes('@')) {
    el.inputEmail.style.borderColor = 'var(--risk-critical)';
    el.inputEmail.focus();
    return;
  }
  el.inputEmail.style.borderColor = '';

  if (editingAccountId) {
    const acc = accounts.find(a => a.id === editingAccountId);
    if (acc) {
      acc.email = email;
      acc.purchaseDate = new Date(date).toISOString();
      acc.notes = notes;
    }
  } else {
    accounts.push({
      id: crypto.randomUUID(),
      email,
      purchaseDate: new Date(date).toISOString(),
      notes,
      recoveryEmailAdded: false,
      recoveryPhoneAdded: false,
      passwordChanged: false,
      originalInfoRemoved: false
    });
  }

  await window.api.saveAccounts(accounts);
  closeModal();
  renderList();
}

// ============ 工具函数 ============

function escHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ============ 阶段描述（详情页子标题用） ============
Object.values(NurturingEngine.PHASES).forEach(p => {
  const subtitles = {
    justRegistered: '请勿做任何操作，仅保持登录',
    initialStability: '轻度使用，模拟真实用户',
    deviceAdaptation: '逐步增加设备与服务使用',
    addRecoveryEmail: '添加自己的辅助邮箱',
    addRecoveryPhone: '添加自己的手机号',
    cleanupOriginal: '修改密码 & 移除原始信息',
    stable: '账号已稳定，可正常使用'
  };
  p.subtitle = subtitles[p.key] || '';
});

// ============ 启动 ============
init();
