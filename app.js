// ==================== 应用状态 ====================
let currentQuestion = 0;
let answers = new Array(QUESTIONS.length).fill(null);
let autoAdvancing = false;

// ==================== 初始化着陆页 ====================
function initLanding() {
  renderDimensions();
  renderTypes();
}

function renderDimensions() {
  const grid = document.getElementById('dimensions-grid');
  grid.innerHTML = DIMENSIONS.map(d => `
    <div class="dimension-card">
      <div class="dimension-icon">${d.icon}</div>
      <div class="dimension-name">${d.name}</div>
      <div class="dimension-desc">${d.desc}</div>
    </div>
  `).join('');
}

function renderTypes() {
  const list = document.getElementById('types-list');
  // 只显示前3个主要类型
  const mainTypes = TALENT_TYPES.filter(t => t.id !== 'balanced_generalist').slice(0, 3);
  list.innerHTML = mainTypes.map(t => `
    <div class="type-card">
      <div class="type-name">${t.name}</div>
      <div class="type-dims">${t.dimensions.map(dimId => {
        const dim = DIMENSIONS.find(d => d.id === dimId);
        return dim ? dim.name.replace('天赋', '') : dimId;
      }).join(' + ')}</div>
      <div class="type-desc">${t.desc}</div>
    </div>
  `).join('');
}

// ==================== 页面导航 ====================
function scrollToBottom() {
  const ctaSection = document.querySelector('.cta-section');
  ctaSection.scrollIntoView({ behavior: 'smooth' });
}

function startQuiz() {
  document.getElementById('landing-page').style.display = 'none';
  document.getElementById('quiz-page').style.display = 'block';
  document.getElementById('result-page').style.display = 'none';
  currentQuestion = 0;
  answers = new Array(QUESTIONS.length).fill(null);
  renderQuestion();
  window.scrollTo(0, 0);
}

function goHome() {
  document.getElementById('landing-page').style.display = 'block';
  document.getElementById('quiz-page').style.display = 'none';
  document.getElementById('result-page').style.display = 'none';
  window.scrollTo(0, 0);
}

// ==================== 测试页面逻辑 ====================
function renderQuestion() {
  const q = QUESTIONS[currentQuestion];
  const total = QUESTIONS.length;

  // 更新标题和进度
  document.getElementById('quiz-title').textContent = `天赋潜能测评 · ${currentQuestion + 1}/${total}`;
  document.getElementById('progress-fill').style.width = `${((currentQuestion + 1) / total) * 100}%`;

  // 更新题目
  document.getElementById('question-number').textContent = `QUESTION ${currentQuestion + 1} / ${total}`;
  document.getElementById('question-text').textContent = q.text;

  // 渲染选项
  const optionsList = document.getElementById('options-list');
  optionsList.innerHTML = OPTIONS.map(opt => `
    <div class="option-item ${answers[currentQuestion] === opt.value ? 'selected' : ''}"
         onclick="selectOption(${opt.value})">
      <div class="option-radio"></div>
      <span class="option-label">${opt.label}</span>
    </div>
  `).join('');

  // 更新导航按钮
  document.getElementById('btn-prev').style.visibility = currentQuestion === 0 ? 'hidden' : 'visible';
  document.getElementById('nav-hint').textContent =
    currentQuestion === total - 1 ? '选完自动查看结果' : '选完自动进入下一题';
}

let autoTimer = null;
function selectOption(value) {
  if (autoAdvancing) return;
  answers[currentQuestion] = value;
  renderQuestion();
  autoAdvancing = true;
  clearTimeout(autoTimer);
  autoTimer = setTimeout(() => {
    autoAdvancing = false;
    nextQuestion();
  }, 220);
}

function nextQuestion() {
  if (answers[currentQuestion] === null) return;
  if (currentQuestion < QUESTIONS.length - 1) {
    currentQuestion++;
    renderQuestion();
    window.scrollTo(0, 0);
  } else {
    // 所有题目答完，显示结果
    showResult();
  }
}

function prevQuestion() {
  clearTimeout(autoTimer);
  autoAdvancing = false;
  if (currentQuestion > 0) {
    currentQuestion--;
    renderQuestion();
    window.scrollTo(0, 0);
  }
}

// ==================== 退出确认 ====================
function confirmExit() {
  document.getElementById('exit-modal').style.display = 'flex';
}

function closeModal() {
  document.getElementById('exit-modal').style.display = 'none';
}

function exitQuiz() {
  closeModal();
  goHome();
}

// ==================== 计分逻辑 ====================
function calculateScores() {
  const scores = {};
  DIMENSIONS.forEach(d => { scores[d.id] = 0; });

  QUESTIONS.forEach((q, i) => {
    if (answers[i] !== null) {
      scores[q.dimension] += answers[i];
    }
  });

  // 每个维度5题，满分25分，转换为百分制
  const percentScores = {};
  DIMENSIONS.forEach(d => {
    percentScores[d.id] = Math.round((scores[d.id] / 25) * 100);
  });

  return percentScores;
}

function matchTalentType(scores) {
  // 计算每个类型的匹配度
  let bestType = TALENT_TYPES[TALENT_TYPES.length - 1]; // 默认均衡型
  let bestScore = 0;

  TALENT_TYPES.forEach(type => {
    if (type.dimensions.length === 0) return; // 跳过均衡型
    let totalScore = 0;
    type.dimensions.forEach(dimId => {
      totalScore += scores[dimId] || 0;
    });
    const avgScore = totalScore / type.dimensions.length;
    if (avgScore > bestScore) {
      bestScore = avgScore;
      bestType = type;
    }
  });

  // 如果最高分低于30，返回均衡型
  if (bestScore < 30) {
    bestType = TALENT_TYPES[TALENT_TYPES.length - 1];
  }

  return bestType;
}

// ==================== 适合的工作 · 深度职业推荐 ====================
function careerCard(id, rank) {
  const c = (window.CAREER_LIBRARY || {})[id];
  if (!c) return '';
  return `
    <div class="job-card">
      <div class="job-head">
        <div class="job-icon" style="background:${c.color}1a">${c.icon}</div>
        <div class="job-headinfo">
          <div class="job-title">${c.title}</div>
          <div class="job-cat" style="color:${c.color}">${c.category}</div>
        </div>
        ${rank ? `<span class="job-rank">首选 ${rank}</span>` : ''}
      </div>
      <div class="job-desc">${c.desc}</div>
      <div class="job-traits">${c.traits.map(t => `<span>${t}</span>`).join('')}</div>
      <div class="job-meta">
        <div class="job-meta-row"><span class="job-meta-k">薪资参考</span><span class="job-meta-v">${c.salary}</span></div>
        <div class="job-meta-row"><span class="job-meta-k">前景</span><span class="job-meta-v">${c.outlook}</span></div>
        <div class="job-meta-row"><span class="job-meta-k">发展方向</span><span class="job-meta-v">${c.direction}</span></div>
      </div>
      <div class="job-path">${c.pathHint}</div>
      <div class="job-tags">${c.tags.map(t => `<span class="job-tag" style="background:${c.color}14;color:${c.color}">${t}</span>`).join('')}</div>
    </div>
  `;
}

function renderCareers(talentType) {
  const cfg = (window.TYPE_CAREERS || {})[talentType.id];
  if (!cfg) return '';
  const featured = cfg.featured.map((id, i) => careerCard(id, i + 1)).join('');
  const more = cfg.more.map(id => {
    const c = (window.CAREER_LIBRARY || {})[id];
    return c ? `<span class="career-more">${c.icon} ${c.title}</span>` : '';
  }).join('');
  return `
    <div class="result-card">
      <div class="result-section-title">适合你的工作方向</div>
      <div class="career-logic">${cfg.matchLogic}</div>
      <div class="best-roles">
        ${talentType.bestRoles.map(r => `<span class="best-role">${r}</span>`).join('')}
      </div>
      <div class="result-subtitle">首选推荐职业</div>
      <div class="job-list">${featured}</div>
      <div class="result-subtitle">也可以看看</div>
      <div class="career-more-list">${more}</div>
      <div class="career-note">薪资与前景为市场调研参考，因城市、经验与个人能力而异，仅供方向参考。</div>
    </div>
  `;
}

// ==================== 天赋深度解析渲染 ====================
function levelOf(score) {
  if (score >= 75) return 'high';
  if (score >= 50) return 'mid';
  return 'low';
}

function renderCoreCombo(talentType, scores) {
  const dims = (talentType.dimensions || []).map(id => {
    const d = DIMENSIONS.find(x => x.id === id);
    if (!d) return '';
    return `<div class="core-dim">
      <span class="core-dim-icon">${d.icon}</span>
      <span class="core-dim-name">${d.name.replace('天赋', '')}</span>
      <span class="core-dim-score">${scores[id]}%</span>
    </div>`;
  }).join('');
  return `
    <div class="result-card">
      <div class="result-section-title">核心天赋组合</div>
      <div class="core-intro">${talentType.coreCombo || ''}</div>
      ${dims ? `<div class="core-dims">${dims}</div>` : ''}
    </div>
  `;
}

function renderTalentDepth(talentType) {
  const blocks = [
    { k: '思维模式', v: talentType.thinking, c: '🧠' },
    { k: '行为风格', v: talentType.behavior, c: '✨' },
    { k: '潜在盲区', v: talentType.blindspot, c: '🌱' }
  ].filter(b => b.v);
  if (!blocks.length) return '';
  return `
    <div class="result-card">
      <div class="result-section-title">天赋深度解析</div>
      <div class="analysis-text" style="margin-bottom:16px">${talentType.analysis}</div>
      ${blocks.map(b => `
        <div class="depth-item">
          <div class="depth-k">${b.c} ${b.k}</div>
          <div class="depth-v">${b.v}</div>
        </div>
      `).join('')}
    </div>
  `;
}

// ==================== 结果页面 ====================
function showResult() {
  const scores = calculateScores();
  const talentType = matchTalentType(scores);

  document.getElementById('quiz-page').style.display = 'none';
  document.getElementById('result-page').style.display = 'block';

  const content = document.getElementById('result-content');
  const keywords = (talentType.keywords || []).map(k => `<span class="type-kw">${k}</span>`).join('');

  // 维度按得分从高到低排序，附逐档解读
  const sortedDims = [...DIMENSIONS].sort((a, b) => scores[b.id] - scores[a.id]);
  const dimBars = sortedDims.map(d => {
    const lv = levelOf(scores[d.id]);
    const txt = (d.levels && d.levels[lv]) || d.desc;
    return `
      <div class="score-bar-item">
        <div class="score-bar-header">
          <span class="score-bar-name">${d.icon} ${d.name}</span>
          <span class="score-bar-value">${scores[d.id]}%</span>
        </div>
        <div class="score-bar-track">
          <div class="score-bar-fill lv-${lv}" style="width: ${scores[d.id]}%"></div>
        </div>
        <div class="score-bar-desc lv-${lv}">${txt}</div>
      </div>
    `;
  }).join('');

  content.innerHTML = `
    <!-- 天赋类型卡片 -->
    <div class="result-card type-hero">
      <div class="result-type-badge">你的天赋类型</div>
      <div class="result-type-name">${talentType.name}</div>
      <div class="result-type-desc">${talentType.desc}</div>
      ${keywords ? `<div class="type-kws">${keywords}</div>` : ''}
    </div>

    <!-- 专属金句 -->
    <div class="quote-hero">“${talentType.quote}”</div>

    <!-- 核心天赋组合 -->
    ${renderCoreCombo(talentType, scores)}

    <!-- 天赋深度解析（思维 / 行为 / 盲区） -->
    ${renderTalentDepth(talentType)}

    <!-- 历史原型人物 -->
    <div class="result-card archetype-card">
      <div class="result-section-title">你的历史原型人物</div>
      <div class="arch-inner">
        <div class="arch-avatar">${talentType.archetype.name.charAt(0)}</div>
        <div class="arch-info">
          <div class="arch-name">${talentType.archetype.name}</div>
          <div class="arch-title">${talentType.archetype.title}</div>
        </div>
      </div>
      <div class="arch-words">「${talentType.archetype.words}」</div>
      <div class="arch-why">${talentType.archetype.why}</div>
    </div>

    <!-- 天赋优点 -->
    <div class="result-card">
      <div class="result-section-title">你的天赋优点</div>
      <ul class="strengths-list">
        ${talentType.strengths.map(s => `<li>${s}</li>`).join('')}
      </ul>
    </div>

    <!-- 十大维度得分 + 逐档解读 -->
    <div class="result-card">
      <div class="result-section-title">十大维度得分 · 逐项解读</div>
      <div class="score-legend">
        <span><i class="lg lv-high"></i>突出优势 ≥75%</span>
        <span><i class="lg lv-mid"></i>稳定能力 50-74%</span>
        <span><i class="lg lv-low"></i>成长空间 &lt;50%</span>
      </div>
      ${dimBars}
    </div>

    <!-- 适合的工作（深度职业推荐） -->
    ${renderCareers(talentType)}

    <!-- 成长建议 -->
    <div class="result-card">
      <div class="result-section-title">专属成长建议</div>
      <div class="advice-text">${talentType.advice}</div>
    </div>

    <!-- 重新测试 -->
    <button class="btn-restart" onclick="startQuiz()">重新测试</button>
  `;

  window.scrollTo(0, 0);

  // 保存结果到本地
  try {
    localStorage.setItem('quiz_result', JSON.stringify({
      scores,
      talentType: talentType.name,
      date: new Date().toISOString()
    }));
  } catch(e) {}
}

// ==================== 启动 ====================
initLanding();
