export interface CodeTemplate {
  id: string
  title: string
  category: string
  icon: string
  description: string
  files: {
    html: string
    css: string
    js: string
  }
}

export const CODE_TEMPLATES: CodeTemplate[] = [
  {
    id: 'code-hello-world',
    title: 'Projeto Inicial (Olá Mundo)',
    category: 'Iniciante',
    icon: '🚀',
    description: 'Estrutura básica HTML5, CSS moderno e script com contador de cliques.',
    files: {
      html: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Meu Projeto</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="container">
    <h1>🚀 Olá, Mundo!</h1>
    <p>Bem-vindo ao editor de código do Typing Lab.</p>
    <button id="btn" onclick="handleClick()">Clique aqui</button>
    <div id="output"></div>
  </div>
  <script src="script.js"></script>
</body>
</html>`,
      css: `body {
  font-family: system-ui, -apple-system, sans-serif;
  background: #f8fafc;
  color: #1e293b;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  margin: 0;
}
.container {
  background: white;
  padding: 32px;
  border-radius: 12px;
  box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
  text-align: center;
  max-width: 420px;
}
h1 {
  color: #7c3aed;
  margin-top: 0;
}
button {
  background: #7c3aed;
  color: white;
  border: none;
  padding: 10px 20px;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  transition: opacity 0.2s;
}
button:hover {
  opacity: 0.9;
}
#output {
  margin-top: 16px;
  font-weight: 500;
  color: #059669;
}`,
      js: `let clicks = 0;
function handleClick() {
  clicks++;
  const out = document.getElementById('output');
  out.innerText = 'Você clicou ' + clicks + ' vez' + (clicks > 1 ? 'es' : '') + ' com sucesso! 🎉';
}`,
    },
  },
  {
    id: 'code-landing-page-curso',
    title: 'Landing Page de Curso Profissionalizante',
    category: 'Web & Marketing',
    icon: '🎓',
    description:
      'Página de captura moderna com hero, destaques em cards, chamada para ação e contador regressivo.',
    files: {
      html: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Curso de Digitação Profissional — Mudar Curso</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="hero">
    <span class="badge">Inscrições Abertas — Vagas Limitadas</span>
    <h1>Domine o Teclado com Velocidade e Precisão</h1>
    <p>Acelere sua digitação de 25 para mais de 60 WPM e conquiste as melhores vagas de concurso e escritório.</p>
    <div class="cta-row">
      <button class="btn-primary" onclick="inscrever()">Garantir Minha Vaga</button>
      <button class="btn-secondary" onclick="verGrade()">Ver Conteúdo Programático</button>
    </div>
    <div class="timer-box">
      ⏰ As condições especiais encerram em: <strong id="timer">02:45:18</strong>
    </div>
  </header>

  <section class="features">
    <div class="card">
      <div class="icon">⌨️</div>
      <h3>Método ABNT2</h3>
      <p>Posicionamento correto dos 10 dedos sem olhar para o teclado.</p>
    </div>
    <div class="card">
      <div class="icon">⏱️</div>
      <h3>Simulador Oficial</h3>
      <p>Provas práticas idênticas aos testes do TJ, SERPRÓ e Correios.</p>
    </div>
    <div class="card">
      <div class="icon">📜</div>
      <h3>Certificado Válido</h3>
      <p>Emissão imediata com validação nacional por QR Code.</p>
    </div>
  </section>

  <footer class="footer">
    <p>© 2026 Mudar Curso — Transformando Carreiras com Educação Prática.</p>
  </footer>
  <script src="script.js"></script>
</body>
</html>`,
      css: `* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #0f172a;
  color: #f8fafc;
  line-height: 1.6;
}
.hero {
  padding: 60px 24px 40px;
  text-align: center;
  max-width: 780px;
  margin: 0 auto;
}
.badge {
  display: inline-block;
  background: rgba(124, 58, 237, 0.2);
  color: #c084fc;
  border: 1px solid #7c3aed;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 20px;
}
h1 {
  font-size: 36px;
  line-height: 1.2;
  margin: 0 0 16px;
  background: linear-gradient(135deg, #ffffff, #cbd5e1);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
p {
  color: #94a3b8;
  font-size: 17px;
  margin: 0 0 28px;
}
.cta-row {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
  margin-bottom: 24px;
}
.btn-primary {
  background: linear-gradient(135deg, #7c3aed, #ec4899);
  color: white;
  border: none;
  padding: 14px 28px;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
}
.btn-secondary {
  background: #1e293b;
  color: #e2e8f0;
  border: 1px solid #334155;
  padding: 14px 24px;
  border-radius: 8px;
  font-size: 15px;
  cursor: pointer;
}
.timer-box {
  display: inline-block;
  background: #1e293b;
  border: 1px solid #334155;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 14px;
  color: #cbd5e1;
}
.features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 20px;
  max-width: 900px;
  margin: 20px auto 40px;
  padding: 0 20px;
}
.card {
  background: #1e293b;
  border: 1px solid #334155;
  padding: 24px;
  border-radius: 12px;
  text-align: center;
}
.card .icon { font-size: 32px; margin-bottom: 12px; }
.card h3 { margin: 0 0 8px; color: #f1f5f9; font-size: 18px; }
.card p { margin: 0; font-size: 14px; color: #94a3b8; }
.footer {
  text-align: center;
  padding: 24px;
  border-top: 1px solid #1e293b;
  font-size: 13px;
  color: #64748b;
}`,
      js: `function inscrever() {
  alert('Redirecionando para o formulário de matrícula oficial!');
}
function verGrade() {
  alert('Módulos: ABNT2 Básico, Teclas Guia, Acentuação, Números, Textos Jurídicos e Simulado 100%!');
}
let seconds = 9918;
setInterval(() => {
  if (seconds <= 0) return;
  seconds--;
  const h = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  const el = document.getElementById('timer');
  if (el) el.innerText = h + ':' + m + ':' + s;
}, 1000);`,
    },
  },
  {
    id: 'code-formulario-contato',
    title: 'Formulário de Contato com Validação em Tempo Real',
    category: 'Formulários & UX',
    icon: '📝',
    description:
      'Campos de nome, e-mail, telefone (máscara), assunto e mensagem com validações em JavaScript puro.',
    files: {
      html: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Fale Conosco — Atendimento ao Aluno</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="form-wrapper">
    <div class="header">
      <h2>📬 Fale com Nossa Equipe</h2>
      <p>Dúvidas sobre matrículas, certificados ou suporte técnico do Lab.</p>
    </div>
    <form id="contactForm" onsubmit="handleSubmit(event)">
      <div class="field">
        <label>Nome Completo *</label>
        <input type="text" id="nome" placeholder="Ex: Mariana Duarte" required>
        <small class="error-msg" id="nomeErr"></small>
      </div>

      <div class="row">
        <div class="field">
          <label>E-mail *</label>
          <input type="email" id="email" placeholder="nome@exemplo.com" required>
          <small class="error-msg" id="emailErr"></small>
        </div>
        <div class="field">
          <label>WhatsApp / Telefone *</label>
          <input type="tel" id="telefone" placeholder="(69) 99999-9999" maxlength="15" oninput="maskPhone(this)" required>
          <small class="error-msg" id="telErr"></small>
        </div>
      </div>

      <div class="field">
        <label>Assunto</label>
        <select id="assunto">
          <option value="matricula">Informações sobre Matrícula</option>
          <option value="certificado">Emissão de Certificado</option>
          <option value="suporte">Dúvidas sobre o Typing Lab</option>
          <option value="outro">Outro Assunto</option>
        </select>
      </div>

      <div class="field">
        <label>Mensagem *</label>
        <textarea id="mensagem" rows="4" placeholder="Descreva sua dúvida com detalhes..." required></textarea>
        <small class="error-msg" id="msgErr"></small>
      </div>

      <button type="submit" class="submit-btn" id="submitBtn">Enviar Mensagem</button>
      <div id="statusAlert" class="status-alert"></div>
    </form>
  </div>
  <script src="script.js"></script>
</body>
</html>`,
      css: `body {
  background: #f1f5f9;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  margin: 0;
  padding: 20px;
}
.form-wrapper {
  background: white;
  max-width: 520px;
  width: 100%;
  padding: 32px;
  border-radius: 14px;
  box-shadow: 0 10px 25px -5px rgb(0 0 0 / 0.08);
}
.header h2 { margin: 0 0 6px; color: #0f172a; font-size: 22px; }
.header p { margin: 0 0 24px; color: #64748b; font-size: 14px; }
.field { margin-bottom: 16px; display: flex; flex-direction: column; }
.row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
label { font-size: 13px; font-weight: 600; color: #334155; margin-bottom: 6px; }
input, select, textarea {
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 14px;
  outline: none;
  font-family: inherit;
  transition: border-color 0.2s;
}
input:focus, select:focus, textarea:focus {
  border-color: #7c3aed;
  box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.12);
}
.error-msg { color: #dc2626; font-size: 11px; margin-top: 4px; min-height: 14px; }
.submit-btn {
  width: 100%;
  background: #7c3aed;
  color: white;
  border: none;
  padding: 12px;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}
.submit-btn:hover { background: #6d28d9; }
.status-alert {
  margin-top: 14px;
  padding: 10px;
  border-radius: 8px;
  text-align: center;
  font-size: 13px;
  display: none;
}
.status-alert.success {
  display: block;
  background: #dcfce7;
  color: #166534;
  border: 1px solid #86efac;
}`,
      js: `function maskPhone(input) {
  let v = input.value.replace(/\\D/g, '');
  if (v.length > 11) v = v.slice(0, 11);
  if (v.length > 6) {
    input.value = '(' + v.slice(0, 2) + ') ' + v.slice(2, 7) + '-' + v.slice(7);
  } else if (v.length > 2) {
    input.value = '(' + v.slice(0, 2) + ') ' + v.slice(2);
  } else {
    input.value = v;
  }
}

function handleSubmit(e) {
  e.preventDefault();
  const nome = document.getElementById('nome').value.trim();
  const email = document.getElementById('email').value.trim();
  const alertEl = document.getElementById('statusAlert');
  if (nome.length < 3) {
    document.getElementById('nomeErr').innerText = 'Por favor, informe seu nome completo.';
    return;
  }
  document.getElementById('nomeErr').innerText = '';
  alertEl.className = 'status-alert success';
  alertEl.innerText = '✅ Obrigado, ' + nome.split(' ')[0] + '! Mensagem recebida. Responderemos em breve.';
  document.getElementById('contactForm').reset();
}`,
    },
  },
  {
    id: 'code-painel-tarefas',
    title: 'Painel Interativo de Tarefas (Kanban Simples)',
    category: 'Aplicações Interativas',
    icon: '📌',
    description:
      'Mini-aplicativo completo em JavaScript com adição de tarefas, filtro de status e contador em tempo real.',
    files: {
      html: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Quadro de Tarefas do Aluno</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="app-card">
    <div class="app-header">
      <div>
        <h2>📋 Minhas Metas de Estudo</h2>
        <span class="sub" id="counterText">2 tarefas pendentes</span>
      </div>
      <button class="add-btn" onclick="openInput()">+ Nova</button>
    </div>

    <div class="input-row" id="inputRow" style="display:none;">
      <input type="text" id="taskInput" placeholder="Ex: Praticar 20 min de teclas pontuação..." onkeydown="handleKey(event)">
      <button onclick="addTask()">Salvar</button>
    </div>

    <div class="filters">
      <button class="active" onclick="filterTasks('all', this)">Todas</button>
      <button onclick="filterTasks('pending', this)">Pendentes</button>
      <button onclick="filterTasks('done', this)">Concluídas</button>
    </div>

    <ul class="task-list" id="taskList"></ul>
  </div>
  <script src="script.js"></script>
</body>
</html>`,
      css: `body {
  background: #0f172a;
  color: #f8fafc;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  margin: 0;
  padding: 16px;
}
.app-card {
  background: #1e293b;
  border: 1px solid #334155;
  width: 100%;
  max-width: 460px;
  padding: 24px;
  border-radius: 14px;
}
.app-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.app-header h2 { margin: 0; font-size: 19px; }
.sub { font-size: 12px; color: #94a3b8; }
.add-btn {
  background: #7c3aed;
  color: white;
  border: none;
  padding: 6px 14px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  font-size: 13px;
}
.input-row { display: flex; gap: 8px; margin-bottom: 16px; }
.input-row input {
  flex: 1;
  background: #0f172a;
  border: 1px solid #475569;
  color: white;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
}
.input-row button {
  background: #10b981;
  color: white;
  border: none;
  padding: 8px 14px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
}
.filters { display: flex; gap: 6px; margin-bottom: 14px; }
.filters button {
  background: transparent;
  border: 1px solid #334155;
  color: #94a3b8;
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
}
.filters button.active {
  background: #7c3aed;
  border-color: #7c3aed;
  color: white;
}
.task-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
.task-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #0f172a;
  border: 1px solid #334155;
  padding: 10px 14px;
  border-radius: 8px;
  font-size: 14px;
}
.task-item.done span { text-decoration: line-through; color: #64748b; }
.check-btn { cursor: pointer; margin-right: 10px; font-size: 16px; }
.del-btn { background: none; border: none; color: #ef4444; cursor: pointer; font-size: 14px; }`,
      js: `let tasks = [
  { id: 1, text: 'Completar Aula 3 — Teclas Guia A S D F', done: true },
  { id: 2, text: 'Atingir 45 WPM no Simulado Semanal', done: false },
  { id: 3, text: 'Revisar digitação de números e acentos', done: false },
];
let currentFilter = 'all';

function render() {
  const list = document.getElementById('taskList');
  list.innerHTML = '';
  const filtered = tasks.filter(t => {
    if (currentFilter === 'pending') return !t.done;
    if (currentFilter === 'done') return t.done;
    return true;
  });
  filtered.forEach(t => {
    const li = document.createElement('li');
    li.className = 'task-item' + (t.done ? ' done' : '');
    li.innerHTML = \`
      <div style="display:flex;align-items:center;">
        <span class="check-btn" onclick="toggleTask(\${t.id})">\${t.done ? '✅' : '⚪'}</span>
        <span>\${t.text}</span>
      </div>
      <button class="del-btn" onclick="removeTask(\${t.id})">✕</button>
    \`;
    list.appendChild(li);
  });
  const pendingCount = tasks.filter(t => !t.done).length;
  document.getElementById('counterText').innerText = pendingCount + ' tarefa(s) pendente(s)';
}

function openInput() {
  const row = document.getElementById('inputRow');
  row.style.display = row.style.display === 'none' ? 'flex' : 'none';
  if (row.style.display === 'flex') document.getElementById('taskInput').focus();
}

function handleKey(e) { if (e.key === 'Enter') addTask(); }

function addTask() {
  const input = document.getElementById('taskInput');
  const text = input.value.trim();
  if (!text) return;
  tasks.unshift({ id: Date.now(), text, done: false });
  input.value = '';
  document.getElementById('inputRow').style.display = 'none';
  render();
}

function toggleTask(id) {
  const t = tasks.find(x => x.id === id);
  if (t) t.done = !t.done;
  render();
}

function removeTask(id) {
  tasks = tasks.filter(x => x.id !== id);
  render();
}

function filterTasks(f, btn) {
  currentFilter = f;
  document.querySelectorAll('.filters button').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  render();
}

render();`,
    },
  },
]
