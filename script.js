// ========================================
// イベント・模擬店運営タスク管理 ロジック
// ========================================

const STAFF_LIST = ['未定', '上田', '髙野', '長友', '高木'];
const STORAGE_KEY = 'event_tasks';
const NOTIFY_READ_KEY = 'event_tasks_notify_read';

// 状態 → バッジの見た目クラス
const STATUS_BADGE = {
  '未着手': '',
  '進行中': 'badge--doing',
  '完了': 'badge--done'
};
const STATUS_LIST = ['未着手', '進行中', '完了'];

let tasks = [];
try {
  tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  tasks = tasks.map(task => ({
    ...task,
    urgent: task.urgent === true
  }));
} catch (e) {
  tasks = [];
}

let currentTab = 'all';

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  render();
}

function setTab(tab) {
  currentTab = tab;
  render();
}

// datetime-local 用の初期値（2時間後の日時）
function defaultDeadlineValue() {
  const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function openModal(taskId = null) {
  const task = taskId === null ? null : tasks.find(t => t.id === taskId);
  if (taskId !== null && !task) return;

  const container = document.getElementById('modal-container');
  container.innerHTML = `
    <div class="modal-overlay">
      <form id="task-form" class="modal">
        <h2 class="modal__title">${task ? 'タスク編集' : '新規タスク登録'}</h2>
        <div class="form-group">
          <label for="f-title">タイトル <span class="required">*</span></label>
          <input id="f-title" class="input" required placeholder="例：受付テントの設営" value="${task ? escapeHtml(task.title) : ''}" />
        </div>
        <div class="form-group">
          <label for="f-assignee">担当者</label>
          <select id="f-assignee" class="input">
            ${STAFF_LIST.map(s => `<option value="${s}" ${(task ? task.assignee : '未定') === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label for="f-deadline">期限（年月日） <span class="required">*</span></label>
          <input id="f-deadline" class="input" type="datetime-local" value="${escapeHtml(task ? task.deadline : defaultDeadlineValue())}" required />
        </div>
        <div class="form-group">
          <label for="f-priority">優先順位（小さいほど優先度が高い）</label>
          <input id="f-priority" class="input" type="number" step="1" placeholder="例：1（未入力可）" value="${task && typeof task.priority === 'number' && Number.isFinite(task.priority) ? task.priority : ''}" />
        </div>
        <div class="form-group">
          <label for="f-urgent">
            <input id="f-urgent" type="checkbox" ${task && task.urgent ? 'checked' : ''} />
            急ぎ（優先順位によらず一番上に表示）
          </label>
        </div>
        <div class="form-actions">
          <button type="button" id="btn-cancel" class="btn">キャンセル</button>
          <button type="submit" class="btn btn-primary">${task ? '保存する' : '登録する'}</button>
        </div>
      </form>
    </div>`;

  document.getElementById('task-form').addEventListener('submit', event => addTask(event, taskId));
  document.getElementById('btn-cancel').addEventListener('click', closeModal);
}

// PB8改善: 急ぎタスク専用の簡易登録（タイトルのみ）
function openUrgentModal() {
  const container = document.getElementById('modal-container');
  container.innerHTML = `
    <div class="modal-overlay">
      <form id="urgent-form" class="modal">
        <h2 class="modal__title">🚨 急ぎタスク追加</h2>
        <div class="form-group">
          <label for="f-urgent-title">タイトル <span class="required">*</span></label>
          <input id="f-urgent-title" class="input" required placeholder="例：受付テントが倒れた" />
        </div>
        <p class="form-note">担当者は「未定」、期限は未設定で登録されます。あとから編集で埋めてください。</p>
        <div class="form-actions">
          <button type="button" id="btn-cancel" class="btn">キャンセル</button>
          <button type="submit" class="btn btn-urgent">急ぎで登録する</button>
        </div>
      </form>
    </div>`;

  document.getElementById('urgent-form').addEventListener('submit', addUrgentTask);
  document.getElementById('btn-cancel').addEventListener('click', closeModal);
  document.getElementById('f-urgent-title').focus();
}

function addUrgentTask(e) {
  e.preventDefault();
  const title = document.getElementById('f-urgent-title').value.trim();
  if (!title) return;

  const now = new Date().toISOString();
  tasks.push({
    id: Date.now().toString(),
    title: title,
    assignee: '未定',
    deadline: '',
    status: '未着手',
    priority: null,
    urgent: true,
    createdAt: now,
    updatedAt: now
  });

  closeModal();
  saveTasks();
}

function closeModal() {
  document.getElementById('modal-container').innerHTML = '';
}

function addTask(e, taskId = null) {
  e.preventDefault();
  const title = document.getElementById('f-title').value.trim();
  const assignee = document.getElementById('f-assignee').value || '未定';
  const deadline = document.getElementById('f-deadline').value;
  const urgent = document.getElementById('f-urgent').checked;
  const priorityValue = document.getElementById('f-priority').value.trim();
  const priority = priorityValue === '' ? null : Number(priorityValue);

  if (!title || !deadline || (priority !== null && !Number.isFinite(priority))) return;

  const now = new Date().toISOString();
  const updatedFields = {
    title: title,
    assignee: assignee,
    deadline: deadline,
    priority: urgent ? null : priority,   // 急ぎタスクには優先順位を付けない
    urgent: urgent,    // PB8（急ぎタスク）用
    updatedAt: now
  };

  if (taskId === null) {
    tasks.push({
      ...updatedFields,
      id: Date.now().toString(),
      status: '未着手',
      createdAt: now
    });
  } else {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    Object.assign(task, updatedFields);
  }

  closeModal();
  saveTasks();
}

function formatDate(dateStr) {
  if (!dateStr) return '期限未設定';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}年${m}月${day}日 ${hh}:${mm}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getDeadlineInfo(task, now = new Date()) {
  if (!task.deadline || task.status === '完了') {
    return { state: '', warning: '' };
  }

  const deadline = new Date(task.deadline);
  if (isNaN(deadline.getTime())) {
    return { state: '', warning: '' };
  }

  const remainingMs = deadline.getTime() - now.getTime();
  if (remainingMs < 0) {
    return {
      state: 'is-overdue',
      warning: `${formatOverdueTime(-remainingMs)}超過`
    };
  }

  if (remainingMs <= 24 * 60 * 60 * 1000) {
    return {
      state: 'is-due-soon',
      warning: `あと${formatRemainingTime(remainingMs)}`
    };
  }

  return { state: '', warning: '' };
}

function formatRemainingTime(remainingMs) {
  const minutes = Math.ceil(remainingMs / (60 * 1000));
  if (minutes < 60) return `${minutes}分`;

  const hours = Math.ceil(minutes / 60);
  if (hours < 24) return `${hours}時間`;

  return '1日';
}

function formatOverdueTime(overdueMs) {
  const minutes = Math.ceil(overdueMs / (60 * 1000));
  if (minutes < 60) return `${minutes}分`;

  const hours = Math.ceil(minutes / 60);
  if (hours < 24) return `${hours}時間`;

  return `${Math.ceil(hours / 24)}日`;
}

function changeTaskStatus(taskId, status) {
  if (!STATUS_LIST.includes(status)) return;

  const task = tasks.find(t => t.id === taskId);
  if (!task || task.status === status) return;

  task.status = status;
  task.updatedAt = new Date().toISOString();
  saveTasks();
}

function getDisplayTasks() {
  const currentUser = document.getElementById('current-user').value;
  const filtered = currentTab === 'mine'
    ? tasks.filter(t => t.assignee === currentUser)
    : tasks;

  return [...filtered].sort((a, b) => {
    // 急ぎタスクは優先順位によらず強制的に一番上
    if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;

    const aPriority = typeof a.priority === 'number' && Number.isFinite(a.priority) ? a.priority : null;
    const bPriority = typeof b.priority === 'number' && Number.isFinite(b.priority) ? b.priority : null;

    if (aPriority === null && bPriority !== null) return 1;
    if (aPriority !== null && bPriority === null) return -1;
    if (aPriority !== null && bPriority !== null && aPriority !== bPriority) {
      return aPriority - bPriority;
    }

    return new Date(a.deadline) - new Date(b.deadline);
  });
}

function updateProgressView() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === '完了').length;
  const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);
  const now = Date.now();
  const overdue = tasks.filter(t => {
    if (t.status === '完了' || !t.deadline) return false;
    const deadline = new Date(t.deadline).getTime();
    return Number.isFinite(deadline) && deadline < now;
  }).length;
  const unassigned = tasks.filter(t => !t.assignee || t.assignee === '未定').length;

  document.getElementById('progress-rate').textContent = `${completionRate}%`;
  document.getElementById('progress-bar-inner').style.width = `${completionRate}%`;
  document.getElementById('overdue-count').textContent = String(overdue);
  document.getElementById('unassigned-count').textContent = String(unassigned);
}

// ---------- PB9: 急ぎタスクの通知 ----------
let notifyReadIds = [];
try {
  notifyReadIds = JSON.parse(localStorage.getItem(NOTIFY_READ_KEY) || '[]');
} catch (e) {
  notifyReadIds = [];
}
let notifyOpen = false;

function getUrgentTasks() {
  return tasks.filter(t => t.urgent === true && t.status !== '完了');
}

function saveNotifyRead() {
  localStorage.setItem(NOTIFY_READ_KEY, JSON.stringify(notifyReadIds));
}

function renderNotify() {
  const urgentTasks = getUrgentTasks();
  const unread = urgentTasks.filter(t => !notifyReadIds.includes(t.id));
  const badge = document.getElementById('notify-badge');
  badge.textContent = String(unread.length);
  badge.hidden = unread.length === 0;

  const list = document.getElementById('notify-list');
  list.hidden = !notifyOpen;
  if (!notifyOpen) return;

  if (urgentTasks.length === 0) {
    list.innerHTML = '<div class="notify-item">急ぎタスクはありません</div>';
    return;
  }

  list.innerHTML = urgentTasks.map(t => `
    <div class="notify-item${notifyReadIds.includes(t.id) ? '' : ' is-unread'}" data-id="${escapeHtml(t.id)}">
      <span>🚨 急ぎ: <strong>${escapeHtml(t.title)}</strong>
        （担当者: ${escapeHtml(t.assignee || '未定')} / 期限: ${formatDate(t.deadline)}）</span>
      ${notifyReadIds.includes(t.id) ? '' : '<button type="button" class="btn btn-notify-read">確認</button>'}
    </div>`).join('');
}

function updateWorkloadView(now = new Date()) {
  const workload = STAFF_LIST.map(assignee => {
    const assignedTasks = tasks.filter(task => (task.assignee || '未定') === assignee);
    const unfinishedTasks = assignedTasks.filter(task => task.status !== '完了');
    const overdueCount = unfinishedTasks.filter(task =>
      getDeadlineInfo(task, now).state === 'is-overdue'
    ).length;

    return {
      assignee,
      unfinishedCount: unfinishedTasks.length,
      overdueCount
    };
  });
  const maxUnfinishedCount = Math.max(0, ...workload.map(row => row.unfinishedCount));

  document.querySelector('#workload-view > div').innerHTML = workload.map(row => {
    const barWidth = maxUnfinishedCount === 0
      ? 0
      : Math.round((row.unfinishedCount / maxUnfinishedCount) * 100);

    return `
      <div class="workload-row">
        <strong>${escapeHtml(row.assignee)}</strong>
        <div class="workload-bar" role="img" aria-label="${escapeHtml(row.assignee)}: 未完了 ${row.unfinishedCount} 件">
          <div class="workload-bar__inner" style="width: ${barWidth}%"></div>
        </div>
        <span>未完了 ${row.unfinishedCount} 件 / 期限超過 ${row.overdueCount} 件</span>
      </div>`;
  }).join('');
}

function render() {
  updateProgressView();
  renderNotify();
  updateWorkloadView();

  document.getElementById('tab-all').classList.toggle('is-active', currentTab === 'all');
  document.getElementById('tab-mine').classList.toggle('is-active', currentTab === 'mine');

  const list = getDisplayTasks();
  const listContainer = document.getElementById('task-list');
  document.getElementById('task-count').textContent = `表示件数: ${list.length} 件`;

  if (list.length === 0) {
    listContainer.innerHTML = `<div class="empty">タスクがありません</div>`;
    return;
  }

  const now = new Date();
  listContainer.innerHTML = list.map(t => {
    const deadlineInfo = getDeadlineInfo(t, now);
    const deadlineWarning = deadlineInfo.warning
      ? `<strong class="badge">${escapeHtml(deadlineInfo.warning)}</strong>`
      : '';

    return `
    <div class="task-card ${deadlineInfo.state}${t.assignee === '未定' ? ' is-unassigned' : ''}${t.urgent ? ' is-urgent' : ''}" data-id="${escapeHtml(t.id)}">
      <div>
        <p class="task-title">${escapeHtml(t.title)}</p>
        ${t.assignee === '未定' ? '<span class="badge">担当者を決めてください</span>' : ''}
        <div class="task-meta">
          <span>担当者: <strong>${escapeHtml(t.assignee || '未定')}</strong></span>
          <span>期限: <strong>${formatDate(t.deadline)}</strong> ${deadlineWarning}</span>
          <span class="badge">優先順位: <strong>${typeof t.priority === 'number' && Number.isFinite(t.priority) ? t.priority : '未設定'}</strong></span>
        </div>
      </div>
      <div class="task-card__actions">
        ${t.urgent ? '<span class="badge">急ぎ</span>' : ''}
        <span class="badge ${STATUS_BADGE[t.status] || ''}">${escapeHtml(t.status || '未着手')}</span>
        <select class="status-select" data-id="${escapeHtml(t.id)}" aria-label="タスクの状態">
          ${STATUS_LIST.map(status => `
            <option value="${status}" ${(t.status || '未着手') === status ? 'selected' : ''}>${status}</option>
          `).join('')}
        </select>
        <button type="button" class="btn-edit" data-id="${escapeHtml(t.id)}">編集</button>
      </div>
    </div>`;
  }).join('');
}

// ---------- イベント登録 ----------
document.getElementById('current-user').addEventListener('change', render);
document.getElementById('btn-new').addEventListener('click', () => openModal());
document.getElementById('btn-urgent-new').addEventListener('click', openUrgentModal);
document.getElementById('btn-notify').addEventListener('click', () => {
  notifyOpen = !notifyOpen;
  renderNotify();
});
document.getElementById('notify-list').addEventListener('click', event => {
  const item = event.target.closest('.notify-item');
  if (!item || !event.target.classList.contains('btn-notify-read')) return;
  if (!notifyReadIds.includes(item.dataset.id)) {
    notifyReadIds.push(item.dataset.id);
    saveNotifyRead();
  }
  renderNotify();
});
document.getElementById('tab-all').addEventListener('click', () => setTab('all'));
document.getElementById('tab-mine').addEventListener('click', () => setTab('mine'));
document.getElementById('task-list').addEventListener('click', event => {
  const editButton = event.target.closest('.btn-edit');
  if (!editButton) return;
  openModal(editButton.dataset.id);
});
document.getElementById('task-list').addEventListener('change', event => {
  if (!event.target.classList.contains('status-select')) return;
  changeTaskStatus(event.target.dataset.id, event.target.value);
});

render();
