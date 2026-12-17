(() => {
  'use strict';

  const O = window.DOCEO_ORIGIN;
  const P = window.DOCEO_PRD_DATA;
  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');

  const LAYERS = [
    { id: 1, code: '01', name: '为什么做' },
    { id: 2, code: '02', name: '好标准与案例' },
    { id: 3, code: '03', name: '我们怎么做' },
    { id: 4, code: '附录', name: '引用资料' },
  ];

  // 21 clean, spacious, zero-crowd pages:
  // Layer 1 (3) + Layer 2 (7: OpenAI + 3 cases + Semantic + 4 concrete deliverable views) + Layer 3 (10: overview + 9 stages 1-per-page) + Appendix (1)
  const PAGES = [
    { id: '1.1', layer: 1, title: '谁在买数据', pace: '00:00 – 01:40', source: '原站 0.2 谁会买 · 公开实名采购台账' },
    { id: '1.2', layer: 1, title: '三档标准', pace: '01:40 – 03:10', source: '原站 1.2 三档交付标准 · 12 维对照表' },
    { id: '1.3', layer: 1, title: '三档价格', pace: '03:10 – 04:40', source: '原站 1.4 市场参考价 · 访谈与同店价差' },

    { id: '2.1', layer: 2, title: 'OpenAI 标准', pace: '04:40 – 07:10', source: '原站 OpenAI 两版高规格要求 · 71 项原件' },
    { id: '2.2', layer: 2, title: '三例与手部点状图', pace: '07:10 – 09:40', source: '原站 3.2 三例同看 · 实拍视频 + 21 点骨架 + 全原字段' },
    { id: '2.3', layer: 2, title: '领域语义标注', pace: '09:40 – 11:00', source: '原站工步与动作原标注 · PRD 第 6 章 §6.3' },
    { id: '2.4', layer: 2, title: '设备与身材', pace: '11:00 – 12:00', source: '三例原始 /session/metadata 实测设备与人体尺寸' },
    { id: '2.5', layer: 2, title: '三维 21 点位姿', pace: '12:00 – 13:10', source: 'A/C 样本实测 8 路 3D 位姿 + 相机内外参矩阵' },
    { id: '2.6', layer: 2, title: '语义与坏帧标注', pace: '13:10 – 14:10', source: 'A/C 样本 4 路标注通道 + 实测坏帧明细' },
    { id: '2.7', layer: 2, title: 'MCAP 23 通道封装', pace: '14:10 – 15:10', source: 'A 样本 155,648 消息 MCAP + 赛源 B 轻量包对照' },

    { id: '3.0', layer: 3, title: '全链路总览', pace: '15:10 – 16:30', source: 'doceo 架构 v1.0 全链路泳道图 · PRD 第 1 章' },
    { id: '3.1', layer: 3, title: '订单卡', pace: '16:30 – 18:00', source: 'PRD 第 3 章 §3.2 + Demo 真实样单规格' },
    { id: '3.2', layer: 3, title: '历史匹配', pace: '18:00 – 19:30', source: 'PRD 第 4 章 + Demo 四道硬筛规则引擎' },
    { id: '3.3', layer: 3, title: '拆 Case', pace: '19:30 – 21:00', source: 'PRD 第 5 章 + 光轮 6 项标签体系 + Demo 拆解' },
    { id: '3.4', layer: 3, title: '拍前预标', pace: '21:00 – 22:20', source: 'PRD 第 6 章 + 原站 F4 预标 + C06 拦截反例' },
    { id: '3.5', layer: 3, title: '试拍派单', pace: '22:20 – 23:40', source: 'PRD 第 7 章 · 公共池/内部组 + 15 分钟验证门禁' },
    { id: '3.6', layer: 3, title: '验收时长', pace: '23:40 – 25:40', source: 'PRD 第 8 章 + 光轮 S2.1/S3 + Demo 四轨时序图' },
    { id: '3.7', layer: 3, title: '复审签收', pace: '25:40 – 27:00', source: 'PRD 第 9 章 · 出厂自检放行卡 + 逐条签收明细' },
    { id: '3.8', layer: 3, title: '复用与Skill', pace: '27:00 – 28:20', source: 'PRD 第 4/13 章 · 商业复卖库 + Ingenieur Skill 库' },
    { id: '3.9', layer: 3, title: '项目与ROI', pace: '28:20 – 29:20', source: 'PRD 第 10 章 · 五档完成度 + 真账 ROI + Bad Case' },

    { id: 'A.1', layer: 4, title: '引用材料总汇', pace: '29:20 – 30:00', source: '全部外部采购链接、价格依据与中英飞书 PRD' },
  ];

  const state = {
    pageIdx: 0,
    oaPhase: 'all',
    oaTopic: 'ALL',
    oaFilter: 'all',
    oaQuery: '',
    oaOpenEn: new Set(),
    semCase: 'A',
    fmtCase: 'A',
    orderIdx: 0,
    splitKey: 'A_SOP',
    preLevel: 'L1',
    accIdx: 0,
    accShowMeta: false,
  };

  // Preload sample data for Page 2.2
  const sampleCache = Object.create(null);
  let samplePreloadPromise = null;
  function preloadSamples() {
    if (samplePreloadPromise) return samplePreloadPromise;
    samplePreloadPromise = Promise.all(
      ['index', 'handA', 'handC'].map(async (k) => {
        const url = new URL('../samples/' + k + '.txt', document.baseURI);
        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed to load ' + k + ' (' + res.status + ')');
        sampleCache[k] = await res.text();
      })
    );
    return samplePreloadPromise;
  }
  preloadSamples().catch(() => {});

  window.doceoSamples = {
    openSteps(caseId) {
      if (caseId && ['A', 'B', 'C'].includes(caseId)) state.semCase = caseId;
      goToId('2.3');
    },
    read(k) {
      return sampleCache[k] || '';
    },
    local: false,
    video(k) {
      return new URL('../media/' + k + '.mp4', document.baseURI).href;
    },
    fieldFile() {
      openFullFieldsModal(state.fmtCase || 'A');
    },
    onFocus() {},
    key(e) {
      if (e && e.key === 'ArrowRight') turn(1);
      if (e && e.key === 'ArrowLeft') turn(-1);
    },
  };

  function openModal(title, html, wide = false) {
    $('dlgTitle').textContent = title;
    $('dlgBody').innerHTML = html;
    $('dlg').classList.toggle('wide', wide);
    if (!$('dlg').open) $('dlg').showModal();
  }
  function closeModal() {
    if ($('dlg').open) $('dlg').close();
  }

  function goToIdx(idx) {
    if (idx < 0 || idx >= PAGES.length) return;
    state.pageIdx = idx;
    const p = PAGES[idx];
    history.replaceState(null, '', '#' + p.id);
    renderChrome();
    renderPage();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function goToId(id) {
    const i = PAGES.findIndex((p) => p.id.toLowerCase() === String(id).toLowerCase());
    if (i >= 0) goToIdx(i);
  }
  function turn(delta) {
    goToIdx(state.pageIdx + delta);
  }

  function renderChrome() {
    const cur = PAGES[state.pageIdx];
    $('layerNav').innerHTML = LAYERS.map((l) => {
      const firstPage = PAGES.find((p) => p.layer === l.id);
      return `<button class="${cur.layer === l.id ? 'on' : ''}" data-go="${firstPage.id}"><i>${l.code}</i>${l.name}</button>`;
    }).join('');
    $('layerNav').querySelectorAll('button').forEach((b) => {
      b.onclick = () => goToId(b.dataset.go);
    });

    const layerPages = PAGES.filter((p) => p.layer === cur.layer);
    $('subNav').innerHTML = layerPages
      .map(
        (p) =>
          `<button data-go="${p.id}" ${p.id === cur.id ? 'aria-current="step"' : ''}><i>${p.id}</i>${p.title}</button>`
      )
      .join('');
    $('subNav').querySelectorAll('button').forEach((b) => {
      b.onclick = () => goToId(b.dataset.go);
    });

    $('paceLabel').textContent = `${cur.pace}　·　第 ${state.pageIdx + 1} / ${PAGES.length} 页`;
    $('sourceTag').textContent = `出处：${cur.source}`;
    $('pageCounter').textContent = `← → 翻页　${state.pageIdx + 1} / ${PAGES.length}`;
    $('btnPrev').disabled = state.pageIdx === 0;
    const nextP = PAGES[state.pageIdx + 1];
    $('btnNext').disabled = !nextP;
    $('btnNext').textContent = nextP ? `${nextP.title}　→` : '已到最后一页';

    $('stage').classList.toggle('full-bleed', cur.id === '2.2');
  }

  function calcEffectiveDuration(rec) {
    const [cStart, cEnd] = rec.commonInterval;
    const commonSec = Math.max(0, Number((cEnd - cStart).toFixed(2)));
    const handBadPct = rec.frames > 0 ? Number(((rec.handBadFrames / rec.frames) * 100).toFixed(2)) : 0;
    const upperBodyBadPct = rec.frames > 0 ? Number(((rec.upperBodyBadFrames / rec.frames) * 100).toFixed(2)) : 0;
    if (rec.pipelineErrorMsg) {
      return {
        commonSec,
        mergedDefects: [],
        defectUnionSec: 0,
        validSegments: [],
        maxContinuousSec: 0,
        effectiveSec: 0,
        handBadPct,
        upperBodyBadPct,
        handOobPct: rec.handOobPct,
        fused: false,
        fuseReasons: [],
        isPlatformError: true,
      };
    }
    const clipped = rec.defects
      .map((d) => ({ start: Math.max(cStart, d.start), end: Math.min(cEnd, d.end), label: d.label }))
      .filter((d) => d.end > d.start)
      .sort((a, b) => a.start - b.start);

    const merged = [];
    for (const d of clipped) {
      const last = merged[merged.length - 1];
      if (!last || d.start > last.end) {
        merged.push({ start: d.start, end: d.end, labels: [d.label] });
      } else {
        last.end = Math.max(last.end, d.end);
        if (!last.labels.includes(d.label)) last.labels.push(d.label);
      }
    }
    const defectUnionSec = Number(merged.reduce((acc, m) => acc + (m.end - m.start), 0).toFixed(2));

    const validSegments = [];
    let cursor = cStart;
    for (const m of merged) {
      if (m.start > cursor) {
        const dur = Number((m.start - cursor).toFixed(2));
        if (dur > 0.005) validSegments.push({ start: cursor, end: m.start, dur });
      }
      cursor = Math.max(cursor, m.end);
    }
    if (cEnd > cursor) {
      const dur = Number((cEnd - cursor).toFixed(2));
      if (dur > 0.005) validSegments.push({ start: cursor, end: cEnd, dur });
    }
    const maxContinuousSec = validSegments.reduce((mx, s) => Math.max(mx, s.dur), 0);
    const rawValidSec = Number(validSegments.reduce((s, x) => s + x.dur, 0).toFixed(2));

    const fuseReasons = [];
    if (commonSec <= 0) fuseReasons.push('多机位共同有效交集为空');
    if (maxContinuousSec < 5) fuseReasons.push(`扣后最长连续段仅 ${maxContinuousSec.toFixed(1)}s（< 5s 阈值）`);
    if (rec.keyCheckpointOccluded) fuseReasons.push('必拍关键点「沿箱缝贴带并切断」被全遮挡');
    if (rec.handOobPct >= 2) fuseReasons.push(`手出框率 ${rec.handOobPct}% ≥ 2% 红线`);
    if (handBadPct >= 10) fuseReasons.push(`手姿坏帧率 ${handBadPct}% ≥ 10% 红线`);
    if (upperBodyBadPct >= 20) fuseReasons.push(`上身坏帧率 ${upperBodyBadPct}% ≥ 20% 红线`);

    const fused = fuseReasons.length > 0;
    return {
      commonSec,
      mergedDefects: merged,
      defectUnionSec,
      validSegments,
      maxContinuousSec,
      effectiveSec: fused ? 0 : rawValidSec,
      handBadPct,
      upperBodyBadPct,
      handOobPct: rec.handOobPct,
      fused,
      fuseReasons,
      isPlatformError: false,
    };
  }

  // ==================== LAYER 1 ====================

  // 1.1 Airy, uncrowded buyer evidence + target market wedge
  function render1_1() {
    return `
      <div class="page-head" style="margin-bottom:22px">
        <div>
          <div class="eyebrow">第一层 · 为什么做 · 市场存在与细分切口</div>
          <h1>谁在买训练数据，<span>买的是什么？</span></h1>
          <p class="sub">进厂、组织熟练工、同步多台相机并逐条复核——三类公开实名采购证明市场真实存在。</p>
        </div>
        <button class="btn soft" onclick="window.__openRefs()">查看全部采购依据与链接 ＋</button>
      </div>

      <div class="buyer-shell">
        ${P.buyers
          .map(
            (b) => `
          <article class="buyer-card">
            <div>
              <h2>${esc(b.heading)}</h2>
              <div class="buyer-num">${esc(b.num)}<small>${esc(b.unit)}</small></div>
              <p>${esc(b.desc)}</p>
            </div>
            <div>
              <a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(b.sourceLabel)} ↗</a>
            </div>
          </article>
        `
          )
          .join('')}
      </div>

      <div class="callout-bar" style="margin-top:22px;padding:16px 22px">
        <b>目标切入市场</b>
        <span><b>中等难度工业细分场景采集市场</b>——面向需要复杂装配与工具示范的具身模型及工业机器人团队；先对齐他们最近退回的批次缺什么、补齐后愿付多少钱。</span>
      </div>

      <div class="proof-chips">
        <div class="proof-chip">
          <b>通用大厂池排斥工厂</b>
          <span>OpenAI 两版原件均明文限制工厂/流水线 &lt;5%</span>
        </div>
        <div class="proof-chip">
          <b>复杂工业同店加价 +33%</b>
          <span>DataClue：仓储折箱 $20/$30 vs 工业螺母 $25/$40</span>
        </div>
        <div class="proof-chip">
          <b>内外双轨协同沉淀</b>
          <span>外单跑现金流，同步沉淀 <b>Ingenieur</b> / S1 技能库</span>
        </div>
      </div>
    `;
  }

  // 1.2 Three-tier delivery standards
  function render1_2() {
    const rows = O.matrix;
    const head = rows[0];
    const body = rows.slice(1);
    return `
      <div class="page-head">
        <div>
          <div class="eyebrow">第一层 · 为什么做 · 行业三大交付标准</div>
          <h1>真人操作数据的<span>三档交付标准</span></h1>
          <p class="sub">✓ 必交或沿用　　＋ 本档新增必交　　○ 按需选配　　— 不含　｜　<b>主推切入中档「工步标注」</b>，在合格原片上补齐工步切分、左右手动作与结果复核。</p>
        </div>
        <button class="btn soft" onclick="window.__go('1.3')">对照三档参考价格 →</button>
      </div>

      <div class="table-wrap">
        <table class="std matrix">
          <thead>
            <tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${body.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </div>
      <p class="muted" style="font-size:12.5px;margin:10px 2px 0">注：三档是 doceo 拟议的交付组合。高档以手持夹爪（UMI）为例，单独采购轨迹时另约工步标注。</p>
    `;
  }

  // 1.3 Three-tier pricing — balanced full viewport with crisp card gaps & bottom evidence row
  function render1_3() {
    return `
      <div class="page-head" style="margin-bottom:20px">
        <div>
          <div class="eyebrow">第一层 · 为什么做 · 三档市场参考价格</div>
          <h1>真人操作数据的<span>每小时参考价</span></h1>
          <p class="sub">中档按工序难度分两类。低档和中档以人民币计价，高档以美元计价；每档标明真实出处与口径。</p>
        </div>
        <button class="btn soft" onclick="window.__openPriceProof()">计价依据与采购公告 ＋</button>
      </div>

      <div class="price-shell">
        ${P.prices
          .map(
            (item, idx) => `
          <section class="price-card">
            <div>
              <div class="price-rank">${esc(item.rank)}</div>
              <h2>${esc(item.name)}</h2>
              <div class="price-val">${esc(item.amount)}</div>
              <div class="price-unit">${esc(item.unit)}</div>
              <p>${esc(item.desc)}</p>
            </div>
            <div class="price-links">
              ${
                item.srcUrl
                  ? `<a href="${esc(item.srcUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.srcLabel)} ↗</a>`
                  : `<button class="btn link sm" style="padding:0" onclick="window.__openPriceProof(${idx})">${esc(item.srcLabel)} ＋</button>`
              }
              <span class="sep"></span>
              <a href="${esc(item.buyUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.buyLabel)} ↗</a>
            </div>
          </section>
        `
          )
          .join('')}
      </div>

      <div class="grid-2" style="margin-top:18px">
        <div class="card tight mint" style="display:flex;justify-content:space-between;align-items:center;gap:12px">
          <div>
            <b style="color:var(--teal);font-size:14px">同店复杂度价差佐证（DataClue 公开报价）</b>
            <div class="muted" style="font-size:13.5px;margin-top:3px">同一数据商店非独占价：仓储折箱原片 <b>$20 / 标注 $30</b> → 工业螺母装配原片 <b>$25 / 标注 $40（+33%）</b>。</div>
          </div>
          <a class="btn sm" href="https://dataclue.app/datasets/manufacturing-operations" target="_blank" rel="noopener noreferrer">原价页 ↗</a>
        </div>

        <div class="card tight" style="display:flex;justify-content:space-between;align-items:center;gap:12px">
          <div>
            <b style="font-size:14px">严谨计价口径边界</b>
            <div class="muted" style="font-size:13.5px;margin-top:3px">四档交易角色、分母（原片 / 有效小时）与币种各异；中档复杂工序与高档均待首单同规格成交价核实。</div>
          </div>
          <button class="btn sm" onclick="window.__go('A.1')">附录原链 →</button>
        </div>
      </div>
    `;
  }

  // ==================== LAYER 2 ====================

  const OA_PHASES = {
    all: { label: '总览', topics: null },
    capture: { label: '怎么采', topics: ['任务与人员', '相机配置', '同步与标定', '夹爪与手套', '音视频'] },
    deliver: { label: '交什么', topics: ['时间与元数据', '任务标注', '封装与接口'] },
    verify: { label: '怎么验', topics: ['质量检查', '随批文档', '批次限制'] },
  };

  function reqTagClass(s) {
    if (!s || s === '暂无') return 'scope';
    if (s.includes('必需') || s.includes('必')) return 'must';
    if (s.includes('条件') || s.includes('应')) return 'cond';
    if (s.includes('建议') || s.includes('可选')) return 'opt';
    return 'scope';
  }

  function render2_1() {
    const allRows = O.openaiReq.slice(1).map((r, i) => ({
      idx: i,
      id: r[0],
      topic: r[1],
      item: r[2],
      m1: r[3],
      v1: r[4],
      p1: r[5],
      m2: r[6],
      v2: r[7],
      p2: r[8],
      same: r[3] === r[6] && r[4] === r[7],
    }));

    const byPhase = (r, ph) => !OA_PHASES[ph].topics || OA_PHASES[ph].topics.includes(r.topic);
    const byFilter = (r) => {
      if (state.oaFilter === 'diff') return !r.same;
      if (state.oaFilter === 'same') return r.same;
      if (state.oaFilter === 'must') return r.m1 === '必需' || r.m2 === '必需';
      return true;
    };
    const q = state.oaQuery.trim().toLowerCase();
    const byQuery = (r) => {
      if (!q) return true;
      return `${r.id} ${r.topic} ${r.item} ${r.v1} ${r.v2}`.toLowerCase().includes(q);
    };

    const phaseCounts = {};
    Object.keys(OA_PHASES).forEach((ph) => {
      phaseCounts[ph] = allRows.filter((r) => byPhase(r, ph) && byFilter(r) && byQuery(r)).length;
    });

    const subTopics = OA_PHASES[state.oaPhase].topics || [
      ...OA_PHASES.capture.topics,
      ...OA_PHASES.deliver.topics,
      ...OA_PHASES.verify.topics,
    ];
    if (state.oaTopic !== 'ALL' && !subTopics.includes(state.oaTopic)) state.oaTopic = 'ALL';

    const visible = allRows.filter(
      (r) =>
        byPhase(r, state.oaPhase) &&
        (state.oaTopic === 'ALL' || r.topic === state.oaTopic) &&
        byFilter(r) &&
        byQuery(r)
    );

    const grouped = [];
    const seen = new Map();
    for (const r of visible) {
      if (!seen.has(r.topic)) {
        const g = { topic: r.topic, rows: [] };
        seen.set(r.topic, g);
        grouped.push(g);
      }
      seen.get(r.topic).rows.push(r);
    }

    return `
      <div class="page-head" style="margin-bottom:12px">
        <div>
          <div class="eyebrow">第二层 · 做的好的是什么样 · 高价值订单标杆</div>
          <h1>OpenAI <span>高价值订单交付标准（71 项原件）</span></h1>
          <p class="sub">集中对照「增强头戴版」与「第一视角 + UMI 版」两份原件。相同要求自动合并，点右侧 <b>＋</b> 展开英文原文与页码。</p>
        </div>
        <div class="pill-tabs" id="oaPhaseTabs">
          ${Object.entries(OA_PHASES)
            .map(
              ([k, v]) =>
                `<button class="${state.oaPhase === k ? 'on' : ''}" data-phase="${k}">${v.label} <i>${phaseCounts[k]}</i></button>`
            )
            .join('')}
        </div>
      </div>

      <div class="oa-toolbar">
        <div class="pill-tabs soft-on" id="oaTopicTabs">
          <button class="${state.oaTopic === 'ALL' ? 'on' : ''}" data-topic="ALL">全部主题 <i>${phaseCounts[state.oaPhase]}</i></button>
          ${subTopics
            .map((t) => {
              const cnt = allRows.filter((r) => r.topic === t && byFilter(r) && byQuery(r)).length;
              return `<button class="${state.oaTopic === t ? 'on' : ''}" data-topic="${esc(t)}" ${cnt ? '' : 'disabled'}>${esc(t)} <i>${cnt}</i></button>`;
            })
            .join('')}
        </div>
        <div class="oa-search">
          <input type="search" id="oaSearchInput" placeholder="搜索编号或内容，如 R09 / 工厂" value="${esc(state.oaQuery)}" />
          <select id="oaFilterSel">
            <option value="all" ${state.oaFilter === 'all' ? 'selected' : ''}>全部要求 · 71</option>
            <option value="must" ${state.oaFilter === 'must' ? 'selected' : ''}>仅看必需项</option>
            <option value="diff" ${state.oaFilter === 'diff' ? 'selected' : ''}>仅看两版差异</option>
            <option value="same" ${state.oaFilter === 'same' ? 'selected' : ''}>仅看两版一致</option>
          </select>
        </div>
      </div>

      <div class="table-wrap" style="max-height:calc(100vh - 340px);min-height:360px">
        <table class="oa-table">
          <thead>
            <tr>
              <th style="width:18%">编号与核对项</th>
              <th style="width:37%">增强头戴版</th>
              <th class="umi-col" style="width:37%">第一视角 + UMI 版</th>
              <th style="width:8%;text-align:center">英文原文</th>
            </tr>
          </thead>
          <tbody>
            ${
              grouped.length === 0
                ? `<tr><td colspan="4" class="muted" style="text-align:center;padding:28px">没有匹配的要求，换个关键词或筛选条件试试。</td></tr>`
                : grouped
                    .map(
                      (g) => `
                  <tr class="group-row"><td colspan="4">${esc(g.topic)}（${g.rows.length} 项）</td></tr>
                  ${g.rows
                    .map((r) => {
                      const open = state.oaOpenEn.has(r.id);
                      const qObj = O.openaiQuotes[r.idx] || [[], []];
                      const en1 = (qObj[0] || []).map((x) => `[p.${x[0]}] ${x[1]}`).join('\n');
                      const en2 = (qObj[1] || []).map((x) => `[p.${x[0]}] ${x[1]}`).join('\n');
                      const enHtml =
                        en1 === en2
                          ? `<div class="muted" style="font-size:12px">两版一致原文：</div><div class="en-quote">${esc(en1 || '暂无原文摘录')}</div>`
                          : `<div class="grid-2">
                              <div><div class="muted" style="font-size:12px">Enhanced Head Camera：</div><div class="en-quote">${esc(en1 || '暂无')}</div></div>
                              <div><div class="muted" style="font-size:12px">Ego + UMI：</div><div class="en-quote">${esc(en2 || '暂无')}</div></div>
                            </div>`;
                      return `
                        <tr>
                          <td><span class="mono muted" style="font-size:12px;margin-right:6px">${esc(r.id)}</span><b>${esc(r.item)}</b></td>
                          ${
                            r.same
                              ? `<td colspan="2"><span class="req-tag ${reqTagClass(r.m1)}">${esc(r.m1)}</span>${esc(r.v1)} <span class="muted" style="font-size:11.5px;margin-left:6px">（两版一致）</span></td>`
                              : `<td><span class="req-tag ${reqTagClass(r.m1)}">${esc(r.m1)}</span>${esc(r.v1)}</td>
                                 <td style="background:#f5fbf9"><span class="req-tag ${reqTagClass(r.m2)}">${esc(r.m2)}</span>${esc(r.v2)}</td>`
                          }
                          <td style="text-align:center"><button class="btn sm" data-oaen="${esc(r.id)}">${open ? '−' : '＋'}</button></td>
                        </tr>
                        ${open ? `<tr class="en-row"><td colspan="4">${enHtml}</td></tr>` : ''}
                      `;
                    })
                    .join('')}
                `
                    )
                    .join('')
            }
          </tbody>
        </table>
      </div>
    `;
  }

  function bind2_1() {
    $('oaPhaseTabs').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        state.oaPhase = b.dataset.phase;
        state.oaTopic = 'ALL';
        renderPage();
      };
    });
    $('oaTopicTabs').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        state.oaTopic = b.dataset.topic;
        renderPage();
      };
    });
    const inp = $('oaSearchInput');
    inp.oninput = () => {
      state.oaQuery = inp.value;
      const pos = inp.selectionStart;
      renderPage();
      const newInp = $('oaSearchInput');
      newInp.focus();
      newInp.setSelectionRange(pos, pos);
    };
    $('oaFilterSel').onchange = (e) => {
      state.oaFilter = e.target.value;
      renderPage();
    };
    document.querySelectorAll('[data-oaen]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.oaen;
        if (state.oaOpenEn.has(id)) state.oaOpenEn.delete(id);
        else state.oaOpenEn.add(id);
        renderPage();
      };
    });
  }

  // Page 2.2: 3 public cases with 21-point hand skeleton scatter plot + FIXED '../samples/' chunk path!
  function render2_2() {
    return `
      <div class="page-head" style="margin-bottom:8px">
        <div>
          <div class="eyebrow">第二层 · 做的好的是什么样 · 公开三例集中实拍演示</div>
          <h1>公开三个 Case 集中展示：<span>多视角视频 + 双手 21 点骨架点状图 + IMU</span></h1>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn soft sm" onclick="window.__go('2.3')">看三例语义预标 →</button>
          <button class="btn sm" onclick="window.__go('2.4')">看交付产品形态（4 页拆解）→</button>
        </div>
      </div>
      <div class="sample-iframe-wrap">
        <iframe id="sampleFrame" title="三条公开示范样本与双手 21 点骨架点状图"></iframe>
      </div>
    `;
  }

  function bind2_2() {
    const iframe = $('sampleFrame');
    const mount = () => {
      const tweak = `<style>
        header .brand, header .chapter { display:none !important; }
        header { padding-block: 6px !important; }
        main.wrap { padding-top: 8px !important; }
        .motion { background: #f6fbf9 !important; border: 1px solid #cce6de !important; border-radius: 10px !important; padding: 8px 10px !important; }
        .motion canvas, .motion svg { min-height: 78px !important; }
      </style>`;
      // CRITICAL FIX: patch './samples/' -> '../samples/' so chunked pose/hand/body/intrinsic .js files load cleanly from /v2/!
      const patchedDoc = O.sampleDoc
        .replaceAll("'./samples/'", "'../samples/'")
        .replaceAll('"./samples/"', '"../samples/"')
        .replace('</head>', tweak + '</head>');
      iframe.srcdoc = patchedDoc;
    };
    if (sampleCache.index && sampleCache.handA && sampleCache.handC) {
      mount();
    } else {
      iframe.srcdoc =
        '<!doctype html><body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:90vh;color:#506676">正在加载三例原始骨架（handA / handC）与通道数据…</body>';
      preloadSamples()
        .then(mount)
        .catch((err) => {
          iframe.srcdoc = `<!doctype html><body style="font-family:sans-serif;padding:30px;color:#b91c1c">样本数据加载失败：${esc(err.message)}。请通过本地 HTTP 服务或 GitHub Pages 打开。</body>`;
        });
    }
  }

  // Page 2.3: Semantic / domain annotation
  function render2_3() {
    const k = state.semCase;
    let rowsHtml = '';
    let overviewZh = '';
    let overviewEn = '';
    let extraNote = '';

    if (k === 'A' || k === 'C') {
      const segs = O.stepBook[k].static['/annotation/semantic_segments'];
      const zhArr = O.stepBookTx[k] || [];
      overviewZh =
        k === 'A'
          ? '操作员用胶带切割器连续封装 5 只纸箱并堆放，按真实工步起止时间切分为 16 段（层级 1 · 工步级标准）。'
          : '操作员用螺丝刀拆下多台黑色设备和支架上的螺丝，切分为 7 个工步。';
      overviewEn = segs[0]?.[3]?.task_description || '';
      if (k === 'C') {
        extraNote = `<div class="alert-strip amber" style="margin-bottom:12px"><span><b>真实原件检出避坑：</b>任务名原文写 <code>Tighten Loose Screws with Screwdriver</code>（拧紧），但下方工步原文全部为 <code>remove</code>（拆卸）。拍前语义预标与人工核对能在开拍前直接拦住这类方向矛盾！</span></div>`;
      }
      rowsHtml = `
        <div class="table-wrap">
          <table class="std">
            <thead>
              <tr>
                <th style="width:11%">工步编号<br><small class="muted">按原顺序</small></th>
                <th style="width:15%">起止时间（秒）<br><small class="muted">start_time / end_time</small></th>
                <th>工步与操作对象<br><small class="muted">subtask_description（中英对照）</small></th>
                <th style="width:12%">技能<br><small class="muted">skill</small></th>
              </tr>
            </thead>
            <tbody>
              ${segs
                .map((item, i) => {
                  const seg = item[3].segment;
                  return `<tr>
                    <td><b style="color:var(--teal)">第 ${i + 1} 段</b></td>
                    <td class="mono">${seg.start_time} – ${seg.end_time}</td>
                    <td><b>${esc(zhArr[i] || seg.subtask_description)}</b><br><span class="muted" style="font-size:12.5px">${esc(seg.subtask_description)}</span></td>
                    <td class="muted">${seg.skill && seg.skill.length ? esc(seg.skill.join(', ')) : '空列表'}</td>
                  </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      overviewZh = '工人将已装饰外壳移到右侧托盘，揭起印花贴片并贴合到青绿色外壳，随后移交并准备下一张（层级 2 · 工步 + 逐手并行动作双层标注）。';
      overviewEn = O.bData.task_overview.observed_activity;
      const bSubZh = O.stepBookTx.B || [];
      const actZh = O.stepBookBActionZh || [];
      rowsHtml = `
        <div class="grid-2">
          <div class="table-wrap">
            <table class="std compact">
              <thead><tr><th colspan="3" style="background:var(--ink);color:#fff">层级 1｜6 个工步（subtasks）</th></tr>
              <tr><th>编号</th><th>起止（秒）</th><th>工步描述（中英）</th></tr></thead>
              <tbody>
                ${O.bData.subtasks
                  .map(
                    (s, i) => `<tr ${s.id === 'input.s4' ? 'style="background:var(--mist-soft)"' : ''}>
                      <td class="mono"><b>${esc(s.id)}</b></td>
                      <td class="mono">${s.start_s} – ${Number(s.end_s).toFixed(1)}</td>
                      <td><b>${esc(bSubZh[i] || s.label)}</b><br><span class="muted" style="font-size:12px">${esc(s.label)}</span></td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
          <div class="table-wrap" style="max-height:480px">
            <table class="std compact">
              <thead><tr><th colspan="4" style="background:var(--teal);color:#fff">层级 2｜15 条逐手并行动作（含 9–12.5s 并行重叠 3.5s）</th></tr>
              <tr><th>编号</th><th>起止（秒）</th><th>左手动作</th><th>右手动作</th></tr></thead>
              <tbody>
                ${O.bData.actions
                  .map((a, i) => {
                    const z = actZh[i] || [null, null];
                    const isParallel = a.id === 'input.a8' || a.id === 'input.a9';
                    return `<tr ${isParallel ? 'style="background:var(--mist)"' : ''}>
                      <td class="mono"><b>${esc(a.id)}</b>${isParallel ? '<br><span class="badge green">并行</span>' : ''}</td>
                      <td class="mono">${a.start_s} – ${Number(a.end_s).toFixed(1)}</td>
                      <td>${z[0] ? esc(z[0]) : '<span class="muted">—</span>'}</td>
                      <td>${z[1] ? esc(z[1]) : '<span class="muted">—</span>'}</td>
                    </tr>`;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    return `
      <div class="page-head" style="margin-bottom:12px">
        <div>
          <div class="eyebrow">第二层 · 做的好的是什么样 · 领域/工步语义标注</div>
          <h1>高标准怎么打标：<span>工步级 vs 逐手并行级</span></h1>
          <p class="sub">常规工业单标到「工步级（A / C）」；精细双手装配按需展开「逐手并行级（B）」，且左右手重叠时段只计 1 次有效时长。</p>
        </div>
        <div class="pill-tabs teal-on" id="semTabs">
          <button class="${k === 'A' ? 'on' : ''}" data-sem="A">A 胶带封箱 <i>16 工步</i></button>
          <button class="${k === 'B' ? 'on' : ''}" data-sem="B">B 外壳贴片 <i>6 工步 · 15 动作</i></button>
          <button class="${k === 'C' ? 'on' : ''}" data-sem="C">C 螺丝刀操作 <i>7 工步</i></button>
        </div>
      </div>

      <div class="card tight mint" style="margin-bottom:12px">
        <b>整条任务语义总览：</b>${esc(overviewZh)}
        <div class="muted" style="font-size:12.5px;margin-top:3px">${esc(overviewEn)}</div>
      </div>
      ${extraNote}
      ${rowsHtml}
    `;
  }

  function bind2_3() {
    $('semTabs').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        state.semCase = b.dataset.sem;
        renderPage();
      };
    });
  }

  // Page 2.4: Deliverable View ① — Cameras (with Chinese device names!) + Operator Stature
  function render2_4() {
    const k = state.fmtCase;
    const isB = k === 'B';
    const meta = O.sampleMeta[k];

    let body = '';
    if (!isB) {
      const m = meta.metadata;
      const op = m.operator || {};
      const oi = op.operator_info || {};
      const devs = m.devices || [];
      const paradigmKey = op.collection_method?.paradigm || '';
      const paradigmZh = P.paradigmNameMap[paradigmKey] || paradigmKey;

      body = `
        <div class="grid-2" style="gap:18px">
          <div class="card">
            <div class="eyebrow">交付维度 ① · 相机设备与同步配置（实测 5 路传感器）</div>
            <h2>${devs.length} 路相机同钟采集（${meta.fps} FPS · 共 ${meta.total.toLocaleString()} 帧）</h2>
            <div class="table-wrap" style="margin-top:12px">
              <table class="std">
                <thead><tr><th>具体设备（中文名 / 通道）</th><th>采集模态</th><th>分辨率</th><th>帧率</th><th>固件</th></tr></thead>
                <tbody>
                  ${devs
                    .map((d) => {
                      const info = P.deviceNameMap[d.device_type] || { zh: d.device_type, role: '' };
                      const modZh = P.modalityNameMap[d.modality] || d.modality;
                      return `<tr>
                        <td>
                          <b>${esc(info.zh)}</b>
                          <div class="mono muted" style="font-size:11.5px">${esc(d.device_type)}</div>
                          ${info.role ? `<div class="muted" style="font-size:11.5px">${esc(info.role)}</div>` : ''}
                        </td>
                        <td><span class="badge ${d.modality === 'depth' ? 'blue' : 'green'}">${esc(modZh)}</span></td>
                        <td class="mono">${d.resolution.width} × ${d.resolution.height}</td>
                        <td class="mono">${esc(d.fps)} Hz</td>
                        <td class="mono muted">${esc(d.firmware_version)}</td>
                      </tr>`;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <div class="eyebrow">交付维度 ② · 操作员身材尺寸与采集范式（实测原件）</div>
            <h2>实测人体尺寸 + 匿名 ID，支撑机器人运动学重定向</h2>
            <div class="grid-3" style="margin:14px 0 16px">
              <div class="card tight mint" style="text-align:center;padding:18px 12px">
                <div class="muted" style="font-size:13px">操作员身高</div>
                <div style="font-size:30px;font-weight:850;color:var(--teal);margin-top:4px">${oi.height ?? '—'} <small style="font-size:14px">${esc(oi.unit || 'm')}</small></div>
              </div>
              <div class="card tight mint" style="text-align:center;padding:18px 12px">
                <div class="muted" style="font-size:13px">双臂臂展</div>
                <div style="font-size:30px;font-weight:850;color:var(--teal);margin-top:4px">${oi.arm_span ?? '—'} <small style="font-size:14px">${esc(oi.unit || 'm')}</small></div>
              </div>
              <div class="card tight mint" style="text-align:center;padding:18px 12px">
                <div class="muted" style="font-size:13px">下肢腿长</div>
                <div style="font-size:30px;font-weight:850;color:var(--teal);margin-top:4px">${oi.leg_length ?? '—'} <small style="font-size:14px">${esc(oi.unit || 'm')}</small></div>
              </div>
            </div>
            <div class="table-wrap">
              <table class="std">
                <tbody>
                  <tr><td class="muted" style="width:28%">操作采集范式</td><td><span class="badge blue">${esc(paradigmZh)}</span> <span class="mono muted" style="font-size:11.5px">${esc(paradigmKey)}</span><div class="muted" style="font-size:12px;margin-top:3px">${esc(op.collection_method?.description || '')}</div></td></tr>
                  <tr><td class="muted">操作员匿名号</td><td class="mono">${esc(op.operator_id || '—')}</td></tr>
                  <tr><td class="muted">环境与工位编号</td><td class="mono">${esc(m.task_info?.environment_id)} / ${esc(m.task_info?.scene_id)}</td></tr>
                  <tr><td class="muted">UTC 起止时间</td><td class="mono">${esc(m.global_time?.start_time_iso)} → ${esc(m.global_time?.end_time_iso)}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    } else {
      const srcs = Object.entries(meta.sources || {});
      body = `
        <div class="grid-2" style="gap:18px">
          <div class="card">
            <div class="eyebrow">赛源 B 外壳贴片 · 硬件与交付原文件清单</div>
            <h2>头戴双目相机（30 FPS）+ 6 轴惯导（300 Hz）</h2>
            <div class="table-wrap" style="margin-top:12px">
              <table class="std">
                <thead><tr><th>交付原文件</th><th>类型</th><th>文件大小</th><th>原字段数</th></tr></thead>
                <tbody>
                  ${srcs
                    .map(
                      ([, v]) => `<tr>
                        <td><b>${esc(v.title)}</b><div class="mono muted" style="font-size:11.5px">${esc(v.name)}</div></td>
                        <td><span class="badge green">${esc(v.kind)}</span></td>
                        <td class="mono">${v.size ? (v.size / 1048576).toFixed(2) + ' MB' : '—'}</td>
                        <td class="mono">${v.fieldCount} 字段</td>
                      </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
          <div class="card">
            <div class="eyebrow">赛源 B 实测核验项</div>
            <h2>硬件参数与待确认项</h2>
            <div class="table-wrap" style="margin-top:12px">
              <table class="std compact">
                <tbody>
                  ${(meta.checks || [])
                    .slice(0, 8)
                    .map((c) => `<tr><td style="width:32%"><b>${esc(c[0])}</b></td><td class="muted">${esc(c[1])}</td></tr>`)
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="page-head" style="margin-bottom:16px">
        <div>
          <div class="eyebrow">第二层 · 高标准交付形态拆解（1/4）· 硬件与人体参数</div>
          <h1>相机设备（中文名）与<span>操作员身材尺寸</span></h1>
          <p class="sub">下面用 4 个独立页面把高标准交付形态逐块摊开：本页看硬件机位与人体身材，后 3 页重点展开「三维 21 点位姿」「语义与坏帧标注」「MCAP 23 通道封装」。</p>
        </div>
        <div class="pill-tabs teal-on" id="fmtTabs">
          <button class="${k === 'A' ? 'on' : ''}" data-fmt="A">A 胶带封箱</button>
          <button class="${k === 'C' ? 'on' : ''}" data-fmt="C">C 螺丝刀</button>
          <button class="${k === 'B' ? 'on' : ''}" data-fmt="B">B 外壳贴片</button>
        </div>
      </div>
      ${body}
    `;
  }

  function bind2_4() {
    $('fmtTabs').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        state.fmtCase = b.dataset.fmt;
        renderPage();
      };
    });
  }

  // Page 2.5: Deliverable View ② — 3D Space & 21-Point Hand/Body Poses + Camera Intrinsics/Extrinsics (DEDICATED FOCUS PAGE!)
  function render2_5() {
    const dd = P.deliverableDetails;
    const rf = dd.realFrameSample;
    return `
      <div class="page-head" style="margin-bottom:16px">
        <div>
          <div class="eyebrow">第二层 · 高标准交付形态拆解（2/4）· 重点卡片具体展示</div>
          <h1>三维空间与 <span>21 点手部/全身位姿 + 相机标定</span></h1>
          <p class="sub">每一帧画面背后，同步交付 8 路 3D 位姿通道（双手各 21 关节点 + 全身骨架 + 相机 6DoF 位姿）与 6 路相机内外参标定矩阵。</p>
        </div>
        <button class="btn soft" onclick="window.__go('2.2')">回到 2.2 看实时 21 点点状图 →</button>
      </div>

      <div class="split-wide" style="gap:18px">
        <div class="card">
          <div class="eyebrow">8 路逐帧 3D 位姿通道（全部取自 A 封箱原件 · 共 7,411 帧）</div>
          <h2>具体交付哪些三维位姿通道？</h2>
          <div class="table-wrap" style="margin-top:10px">
            <table class="std compact">
              <thead><tr><th>中文通道名与原路径</th><th>输出结构</th><th>工程用途</th></tr></thead>
              <tbody>
                ${dd.poseChannels
                  .map(
                    (c, i) => `<tr ${i < 2 ? 'style="background:var(--mist-soft)"' : ''}>
                      <td><b>${esc(c.zh)}</b><div class="mono muted" style="font-size:11.5px">${esc(c.topic)}</div></td>
                      <td class="mono" style="font-size:12px">${esc(c.fields)}</td>
                      <td class="muted" style="font-size:12.5px">${esc(c.note)}</td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:14px">
          <div class="card mint">
            <div class="eyebrow">实测原始数据样板（${esc(rf.frameNo)}）</div>
            <h2>双手 21 关节点三维坐标（单位：米 + 旋转四元数）</h2>
            <div class="table-wrap" style="margin-top:8px">
              <table class="std compact">
                <tbody>
                  <tr><td style="width:24%"><b>左手腕实测值</b></td><td class="mono" style="font-size:12.5px">${esc(rf.leftWrist)}</td></tr>
                  <tr><td><b>右手腕实测值</b></td><td class="mono" style="font-size:12.5px">${esc(rf.rightWrist)}</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="card">
            <div class="eyebrow">6 路相机标定通道（头戴双目内外参 + 双腕内参）</div>
            <h2>实测相机内参（K / R / P）与世界坐标系外参</h2>
            <div class="table-wrap" style="margin-top:8px">
              <table class="std compact">
                <tbody>
                  <tr><td style="width:24%"><b>相机内参实测</b></td><td style="font-size:13px">${esc(rf.intrinsic)}</td></tr>
                  <tr><td><b>相机外参实测</b></td><td style="font-size:13px">${esc(rf.extrinsic)}</td></tr>
                  <tr><td><b>统一坐标约定</b></td><td style="font-size:13px;color:var(--teal);font-weight:600">${esc(rf.coordRule)}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // Page 2.6: Deliverable View ③ — Domain Semantic & Bad-Frame QC Annotations (DEDICATED FOCUS PAGE!)
  function render2_6() {
    const dd = P.deliverableDetails;
    return `
      <div class="page-head" style="margin-bottom:16px">
        <div>
          <div class="eyebrow">第二层 · 高标准交付形态拆解（3/4）· 重点卡片具体展示</div>
          <h1>领域语义标注与<span>分部位坏帧质检通道</span></h1>
          <p class="sub">4 路标注通道随包交付：既告诉模型「每几秒在做什么工步」，又精确到帧标记手部、上身、下身的坏帧原因，直接输入下游有效时长扣段。</p>
        </div>
        <button class="btn soft" onclick="window.__go('3.6')">看坏帧如何输入有效时长核算 →</button>
      </div>

      <div class="card" style="margin-bottom:16px">
        <div class="eyebrow">4 路标注通道实测对比（A 胶带封箱 7,411 帧 vs C 螺丝刀 9,080 帧）</div>
        <div class="table-wrap" style="margin-top:10px">
          <table class="std">
            <thead>
              <tr>
                <th style="width:24%">标注通道（中文名 / 路径）</th>
                <th style="width:22%">案例 A 封箱实测</th>
                <th style="width:20%">案例 C 螺丝刀实测</th>
                <th>业务与质检用途</th>
              </tr>
            </thead>
            <tbody>
              ${dd.annotationChannels
                .map(
                  (c, i) => `<tr ${i === 0 ? 'style="background:var(--mist-soft)"' : ''}>
                    <td><b>${esc(c.zh)}</b><div class="mono muted" style="font-size:11.5px">${esc(c.topic)}</div></td>
                    <td><b>${esc(c.countA)}</b></td>
                    <td>${esc(c.countC)}</td>
                    <td class="muted">${esc(c.usage)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid-2" style="gap:16px">
        <div class="card tight">
          <div class="eyebrow">原件 JSON 示例 ① · 逐段工步语义（第 2 段贴带并切断）</div>
          <pre class="code-block">${esc(dd.semanticJsonSample)}</pre>
        </div>
        <div class="card tight">
          <div class="eyebrow">原件 JSON 示例 ② · 单帧手姿坏帧精准标记（帧 #3379）</div>
          <pre class="code-block">${esc(dd.badFrameJsonSample)}</pre>
          <p class="muted" style="font-size:12.5px;margin:8px 0 0">每帧独立记录 <code>is_bad</code> 与 <code>problem_type</code>（如 <code>left:occlusion</code>、<code>joint_jerk</code>、<code>foot_float</code>），下游无需人工一帧帧重找。</p>
        </div>
      </div>
    `;
  }

  // Page 2.7: Deliverable View ④ — Final Packaging & Full 23 MCAP Topics (DEDICATED FOCUS PAGE!)
  function render2_7() {
    const dd = P.deliverableDetails;
    const metaA = O.sampleMeta.A;
    const metaB = O.sampleMeta.B;
    return `
      <div class="page-head" style="margin-bottom:14px">
        <div>
          <div class="eyebrow">第二层 · 高标准交付形态拆解（4/4）· 重点卡片具体展示</div>
          <h1>最终文件包封装与 <span>MCAP 23 个消息通道全景</span></h1>
          <p class="sub">单条 A 胶带封箱完整封装为 1 个 MCAP 文件（582.5 MiB · 155,648 条消息 · 608 个块 · 附 SHA-256 防篡改哈希），同时兼容赛源 B 的 MP4+JSON+IMU 轻量包。</p>
        </div>
        <button class="btn teal sm" onclick="window.__openFullFields('A')">查看完整原始元数据 JSON ＋</button>
      </div>

      <div class="grid-3" style="gap:14px;margin-bottom:14px">
        ${dd.mcapGroups
          .slice(0, 3)
          .map(
            (g) => `
          <div class="card tight">
            <div style="margin-bottom:8px"><span class="badge ${g.tone}" style="font-size:13px">${esc(g.group)}</span></div>
            <div style="display:grid;gap:6px">
              ${g.items
                .map(
                  ([path, zh]) => `<div style="border-bottom:1px solid #edf2f5;padding-bottom:5px">
                    <b style="font-size:13px">${esc(zh)}</b>
                    <div class="mono muted" style="font-size:11.5px">${esc(path)}</div>
                  </div>`
                )
                .join('')}
            </div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="grid-3" style="gap:14px">
        ${dd.mcapGroups
          .slice(3)
          .map(
            (g) => `
          <div class="card tight">
            <div style="margin-bottom:8px"><span class="badge ${g.tone}" style="font-size:13px">${esc(g.group)}</span></div>
            <div style="display:grid;gap:6px">
              ${g.items
                .map(
                  ([path, zh]) => `<div style="border-bottom:1px solid #edf2f5;padding-bottom:5px">
                    <b style="font-size:13px">${esc(zh)}</b>
                    <div class="mono muted" style="font-size:11.5px">${esc(path)}</div>
                  </div>`
                )
                .join('')}
            </div>
          </div>
        `
          )
          .join('')}

        <div class="card tight mint">
          <div style="margin-bottom:8px"><span class="badge green" style="font-size:13px">多格式兼容对照（A/C vs B）</span></div>
          <div style="font-size:13px;display:grid;gap:7px">
            <div><b>重规格单包（光轮 A / C）：</b>MCAP + Protobuf（23 主题 · ${(metaA.size / 1048576).toFixed(1)} MiB），含 SHA-256 校验：<div class="mono muted" style="font-size:10.5px;word-break:break-all;margin-top:2px">${esc(metaA.sha)}</div></div>
            <div><b>轻量多文件包（赛源 B）：</b>双目 MP4 + 逐手 JSON + YAML + 300Hz IMU（共 ${metaB.total} 帧），无需强转 MCAP。</div>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== LAYER 3 (Overview + 9 DEDICATED SPACIOUS PAGES!) ====================

  // 3.0 Full workflow swimlane + 9 1-to-1 stage cards
  function render3_0() {
    return `
      <div class="page-head" style="margin-bottom:10px">
        <div>
          <div class="eyebrow">第三层 · 我们怎么做 · 平台全局架构</div>
          <h1>doceo 全链路工作流程：<span>9 个核心环节一环一页逐个拆解</span></h1>
          <p class="sub">点击大图可全屏放大细看；下方 9 个阶段每个对应后面 1 个独立宽敞界面（3.1 至 3.9），点击任意卡片直接跳转。</p>
        </div>
        <button class="btn soft" onclick="window.__zoomWorkflow()">全屏放大泳道图 ⛶</button>
      </div>

      <div class="workflow-box">
        <img src="./assets/doceo-v1-workflow.png" alt="doceo 架构 v1.0 全链路泳道图（详细版）" onclick="window.__zoomWorkflow()" />
      </div>

      <div class="stage-strip">
        ${P.workflowStages
          .map(
            (s) => `
          <button class="stage-chip" onclick="window.__go('${s.page}')">
            <div class="st-num">${esc(s.step)} → ${esc(s.page)}</div>
            <div class="st-name">${esc(s.name)}</div>
            <div class="st-desc">${esc(s.desc)}</div>
          </button>
        `
          )
          .join('')}
      </div>
    `;
  }

  // 3.1 Stage ①: Order Card
  function render3_1() {
    const oc = P.orderCards[state.orderIdx];
    return `
      <div class="page-head" style="margin-bottom:14px">
        <div>
          <div class="eyebrow">第三层 · 环节 ① / 9（对应 PRD 第 3 章）</div>
          <h1>客户原始需求 → <span>内部标准订单卡（初版标准与填法）</span></h1>
          <p class="sub">AI 先把客户非标 PDF / 邮件摘进 6 维标准表，运营人工核对定稿冻结；关键项（如复卖权属）未填清系统硬拦截，绝不带着歧义发单。</p>
        </div>
        <div class="pill-tabs teal-on" id="orderTabs">
          ${P.orderCards
            .map((c, i) => `<button class="${state.orderIdx === i ? 'on' : ''}" data-oi="${i}">${esc(c.tabLabel)}</button>`)
            .join('')}
        </div>
      </div>

      <div class="split-wide" style="gap:16px">
        <div class="card">
          <div class="eyebrow">PRD 第 3 章 §3.2 · 订单卡必锁定的 6 大维度</div>
          <div class="table-wrap" style="margin-top:10px">
            <table class="std compact">
              <tbody>
                ${P.orderCardRules
                  .map((r) => `<tr><td style="width:34%;font-weight:700;color:var(--teal)">${esc(r.dim)}</td><td class="muted">${esc(r.desc)}</td></tr>`)
                  .join('')}
              </tbody>
            </table>
          </div>
          <div class="alert-strip blue" style="margin-top:12px">
            <span><b>当前样单原件留底：</b><code>${esc(oc.sourceDoc)}</code><br><span style="font-size:12px;opacity:.9">${esc(oc.sourceExcerpt)}</span></span>
          </div>
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px">
            <div>
              <span class="mono muted" style="font-size:12px">${esc(oc.id)} · ${esc(oc.orderType)}</span>
              <h2 style="margin:2px 0 0">${esc(oc.tabLabel)}</h2>
            </div>
            <span class="badge ${oc.badgeTone}">${esc(oc.badge)}</span>
          </div>
          <div class="table-wrap">
            <table class="std compact">
              <tbody>
                <tr><td class="muted" style="width:26%">客户代号（脱敏）</td><td><b>${esc(oc.customerCode)}</b></td></tr>
                ${oc.fields
                  .map(
                    ([k, v]) =>
                      `<tr><td class="muted">${esc(k)}</td><td ${String(v).includes('⚠️') ? 'style="color:var(--amber);font-weight:650;background:var(--amber-bg)"' : ''}>${esc(v)}</td></tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function bind3_1() {
    $('orderTabs').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        state.orderIdx = Number(b.dataset.oi);
        renderPage();
      };
    });
  }

  // 3.2 Stage ②: History Library Matching Mechanism (DEDICATED SPACIOUS PAGE!)
  function render3_2() {
    const hm = P.historyMatchMechanism;
    return `
      <div class="page-head" style="margin-bottom:14px">
        <div>
          <div class="eyebrow">第三层 · 环节 ② / 9（对应 PRD 第 4 章 · 存量复用机制）</div>
          <h1>历史库匹配机制：<span>双路召回 + 四道硬筛 → 算清净新增缺口</span></h1>
          <p class="sub">订单卡定稿后、安排供应商新拍前，系统自动过一遍历史资产库；只有通过全部 4 道硬筛的已签收成品才能直接抵扣目标量。</p>
        </div>
        <span class="badge green" style="font-size:13.5px;padding:6px 14px">封箱单实算：目标 3 条 − 复用 1 条 ＝ 净新增 2 条</span>
      </div>

      <div class="flow-4" style="margin-bottom:16px">
        ${hm.steps
          .map(
            (s) => `
          <div class="flow-step">
            <div class="f-no">${esc(s.no)}</div>
            <h3>${esc(s.title)}</h3>
            <p>${esc(s.desc)}</p>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="card tight" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
          <h2 style="margin:0">真实候选库逐条过筛演示（以封箱订单 ORD-GL-2026-01 · 四路 36fps 为例）</h2>
          <span class="muted" style="font-size:12.5px">规则引擎逐条判定，绝不误卖独占单、未上架单、同客户已交单或低配硬件单</span>
        </div>
        <div class="table-wrap">
          <table class="std compact">
            <thead>
              <tr>
                <th>候选资产</th>
                <th>筛子 ① 签收上架</th>
                <th>筛子 ② 复卖权属</th>
                <th>筛子 ③ 同客户防重</th>
                <th>筛子 ④ 硬件兼容</th>
                <th>最终匹配结果</th>
              </tr>
            </thead>
            <tbody>
              ${hm.candidates
                .map(
                  (c) => `<tr>
                    <td><b class="mono" style="color:var(--teal)">${esc(c.id)}</b> · <b>${esc(c.title)}</b><div class="muted" style="font-size:11.5px">${esc(c.sku)}</div></td>
                    <td>${esc(c.gate1)}</td>
                    <td>${esc(c.gate2)}</td>
                    <td>${esc(c.gate3)}</td>
                    <td>${esc(c.gate4)}</td>
                    <td><span class="badge ${c.tone}">${esc(c.result)}</span></td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid-4">
        ${hm.fourOutcomes
          .map(
            ([a, b]) => `<div class="card tight mint"><b style="color:var(--teal);font-size:13.5px">${esc(a)}</b><div class="muted" style="font-size:12.5px;margin-top:4px">${esc(b)}</div></div>`
          )
          .join('')}
      </div>
    `;
  }

  // 3.3 Stage ③: Case Decomposition Checklist + Tags + Do/Don't Filming Rules (DEDICATED SPACIOUS PAGE!)
  function render3_3() {
    const sp = P.caseSplits[state.splitKey];
    return `
      <div class="page-head" style="margin-bottom:14px">
        <div>
          <div class="eyebrow">第三层 · 环节 ③ / 9（对应 PRD 第 5 章 · 壁垒 ①）</div>
          <h1>拆 Case 清单、<span>6 项标签体系与拍摄细则</span></h1>
          <p class="sub">只对净新增缺口拆 Case；支持「平台自上而下拆解（母任务 → 变体）」与「供应商/工厂反提高难现场任务 + 真实场所备案」双向入口。</p>
        </div>
        <div class="pill-tabs teal-on" id="splitTabs">
          ${Object.entries(P.caseSplits)
            .map(([k, v]) => `<button class="${state.splitKey === k ? 'on' : ''}" data-sk="${k}">${esc(v.label)}</button>`)
            .join('')}
        </div>
      </div>

      <div class="card tight mint" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
          <b style="color:var(--teal);font-size:14px">6 项标准分类标签骨架（对齐光轮标签表，防后期库大搜不到）</b>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            ${sp.tags.map((t) => `<span class="badge green">${esc(t)}</span>`).join('')}
          </div>
        </div>
        <div class="grid-3" style="gap:8px;font-size:12.5px">
          ${P.tagSkeleton.map(([k, v]) => `<div><b>${esc(k)}：</b><span class="muted">${esc(v)}</span></div>`).join('')}
        </div>
      </div>

      <div class="card tight">
        <div style="margin-bottom:10px">
          <b style="font-size:15px">${esc(sp.label)}</b>
          <span class="muted" style="font-size:13px;margin-left:10px">${esc(sp.modeNote)}</span>
        </div>

        <div class="table-wrap">
          <table class="std">
            <thead>
              <tr>
                <th style="width:13%">Case 编号</th>
                <th style="width:25%">工序步骤与起止状态</th>
                <th style="width:31%;color:var(--teal)">要做到什么 · 必拍关键画面（✓）</th>
                <th style="width:31%;color:var(--red)">绝对不要做什么 · 避坑红线（✗）</th>
              </tr>
            </thead>
            <tbody>
              ${sp.cases
                .map(
                  (c) => `<tr>
                    <td>
                      <b class="mono" style="color:var(--teal)">${esc(c.id)}</b>
                      <div class="muted" style="font-size:12px">${esc(c.stepRange)}</div>
                      ${c.pilot ? '<span class="badge blue" style="margin-top:5px">试拍必测</span>' : ''}
                      ${c.suspectWait ? '<span class="badge amber" style="margin-top:5px">尾段等待存疑</span>' : ''}
                    </td>
                    <td>
                      <b>${esc(c.title)}</b>
                      <div class="muted" style="font-size:12px;margin-top:4px"><b>初始：</b>${esc(c.initialState)}</div>
                      <div class="muted" style="font-size:12px"><b>结束：</b>${esc(c.endState)}</div>
                      <div class="muted" style="font-size:11.5px"><b>物料：</b>${esc(c.materials)}</div>
                    </td>
                    <td style="background:#f4fbf8;color:#0b4f47"><b>✓</b> ${esc(c.mustCapture)}</td>
                    <td style="background:#fff7f7;color:#991b1b"><b>✗</b> ${esc(c.forbidden)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function bind3_3() {
    $('splitTabs').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        state.splitKey = b.dataset.sk;
        renderPage();
      };
    });
  }

  // 3.4 Stage ④: Pre-capture Semantic Prelabeling (DEDICATED SPACIOUS PAGE!)
  function render3_4() {
    const lv = state.preLevel;
    return `
      <div class="page-head" style="margin-bottom:14px">
        <div>
          <div class="eyebrow">第三层 · 环节 ④ / 9（对应 PRD 第 6 章 · 壁垒 ②）</div>
          <h1>拍前语义预标：<span>同一工步编号双发拍摄端与标注端</span></h1>
          <p class="sub">开拍前先用大模型提前写透动作剧本与标签（人工审改定稿），一键脱敏合成标准任务包，大幅压低拍后标注成本并提前堵住方向错误。</p>
        </div>
        <div class="pill-tabs teal-on" id="preLevelTabs">
          <button class="${lv === 'L1' ? 'on' : ''}" data-lv="L1">层级 1 · 工步级预标（封箱 A）</button>
          <button class="${lv === 'L2' ? 'on' : ''}" data-lv="L2">层级 2 · 逐手并行预标（贴片 B04）</button>
        </div>
      </div>

      <div class="grid-3" style="margin-bottom:16px">
        ${P.prelabelDualSheets
          .map(
            (s) => `
          <div class="card ${s.warn ? '' : 'mint'}" ${s.warn ? 'style="background:#fffaf0;border-color:#f2d18c"' : ''}>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <b style="font-size:15px;color:${s.warn ? 'var(--amber)' : 'var(--teal)'}">${esc(s.code)} · ${esc(s.name)}</b>
              <span class="badge ${s.warn ? 'amber' : 'green'}">${s.warn ? '拍前拦截' : '同源双单'}</span>
            </div>
            <div style="font-size:13px;margin-bottom:7px"><b>发给拍摄端：</b><span class="muted">${esc(s.shootCard)}</span></div>
            <div style="font-size:13px;margin-bottom:8px"><b>发给标注端：</b><span class="muted">${esc(s.labelCard)}</span></div>
            <div style="font-size:12.5px;padding-top:8px;border-top:1px dashed var(--line);color:var(--ink)"><b>要点：</b>${esc(s.insight)}</div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="card">
        <div class="eyebrow">拍前预标结果示例（与 PRD 第 6 章 §6.3 完全一致 · 拍后回填新片真实帧号）</div>
        ${
          lv === 'L1'
            ? `<h2 style="margin-bottom:10px">常规默认｜层级 1 工步级预标（胶带封箱前 4 段示范）</h2>
               <div class="table-wrap"><table class="std">
                 <thead><tr><th style="width:12%">工步编号</th><th style="width:14%">样片参考区间</th><th>预标工步与操作对象（中英对照）</th><th style="width:14%">对应参考帧号</th></tr></thead>
                 <tbody>
                   <tr><td class="mono"><b>A01</b></td><td class="mono">0 – 4.9s</td><td><b>拿起胶带切割器并拉出胶带</b><br><span class="muted" style="font-size:12px">Pick up the tape dispenser and pull out the tape</span></td><td class="mono">0 – 176</td></tr>
                   <tr style="background:var(--mist-soft)"><td class="mono"><b>A02</b></td><td class="mono">4.9 – 18s</td><td><b>沿纸箱接缝贴胶带并切断</b><br><span class="muted" style="font-size:12px">Apply the tape to the seam of the cardboard box and cut it</span></td><td class="mono">177 – 648</td></tr>
                   <tr><td class="mono"><b>A03</b></td><td class="mono">18 – 36s</td><td><b>抚平胶带并贴到纸箱侧面</b><br><span class="muted" style="font-size:12px">Smooth the tape and apply it to the side of the cardboard box</span></td><td class="mono">649 – 1296</td></tr>
                   <tr><td class="mono"><b>A04</b></td><td class="mono">36 – 52s</td><td><b>把封好的纸箱移到一旁</b><br><span class="muted" style="font-size:12px">Move the sealed cardboard box aside</span></td><td class="mono">1297 – 1872</td></tr>
                 </tbody>
               </table></div>`
            : `<h2 style="margin-bottom:10px">精细专单｜层级 2 逐手并行预标（贴片 B04 · 重叠 3.5s 只计 1 次时长）</h2>
               <div class="table-wrap"><table class="std">
                 <thead><tr><th style="width:13%">动作 ID</th><th style="width:13%">区间</th><th style="width:10%">手别</th><th>左手动作与对象</th><th>右手动作与对象</th></tr></thead>
                 <tbody>
                   <tr style="background:var(--mist-soft)"><td class="mono"><b>input.a8</b></td><td class="mono">9 – 12.5s</td><td><span class="badge green">左手</span></td><td><b>在贴片下方托住外壳</b><br><span class="muted" style="font-size:12px">Supports the housing beneath the cutout</span></td><td class="muted">—（与 a9 并行）</td></tr>
                   <tr style="background:var(--mist-soft)"><td class="mono"><b>input.a9</b></td><td class="mono">9 – 12.5s</td><td><span class="badge blue">右手</span></td><td class="muted">—（与 a8 并行重叠 3.5s，只计 1 次时长）</td><td><b>定位贴片并压在外壳上</b><br><span class="muted" style="font-size:12px">Positions and presses the cutout against the housing</span></td></tr>
                   <tr><td class="mono"><b>input.a10</b></td><td class="mono">12.5 – 13.5s</td><td><span class="badge gray">双手</span></td><td><b>转动外壳</b><br><span class="muted" style="font-size:12px">Turns the housing body</span></td><td><b>转动时引导另一侧边缘</b><br><span class="muted" style="font-size:12px">Guides the opposite edge during the turn</span></td></tr>
                 </tbody>
               </table></div>`
        }
      </div>
    `;
  }

  function bind3_4() {
    $('preLevelTabs').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        state.preLevel = b.dataset.lv;
        renderPage();
      };
    });
  }

  // 3.5 Stage ⑤: 15-Minute Pilot Verification & Two-Stage Dispatch (DEDICATED SPACIOUS PAGE!)
  function render3_5() {
    return `
      <div class="page-head" style="margin-bottom:16px">
        <div>
          <div class="eyebrow">第三层 · 环节 ⑤ / 9（对应 PRD 第 7 章 · 公共池与两阶段发包）</div>
          <h1>15 分钟试拍验样门禁：<span>先验合格再放正式大单</span></h1>
          <p class="sub">外部公共任务池自主认领 + 内部采集组定向指派统一纳管；把理解偏差、俯角错误和遮挡风险全部挡在批量开拍之前。</p>
        </div>
      </div>

      <div class="flow-4" style="margin-bottom:18px">
        ${P.pilotFlowRules
          .map(
            (r) => `
          <div class="flow-step">
            <div class="f-no">${esc(r.step)}</div>
            <h3>${esc(r.title)}</h3>
            <p>${esc(r.desc)}</p>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="card">
        <div class="eyebrow">真实工单状态演示（源自上午 Demo 工单台账 · 覆盖通过 / 退回整改 / 内部特批三种情形）</div>
        <div class="grid-3" style="margin-top:12px;gap:14px">
          ${P.pilotWorkOrders
            .map(
              (w) => `
            <div style="border:1px solid var(--line);border-radius:12px;padding:16px;background:var(--paper);display:flex;flex-direction:column;justify-content:space-between;gap:10px">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">
                  <span class="mono muted" style="font-size:12px">${esc(w.id)}</span>
                  <span class="badge ${w.tone}">${esc(w.status)}</span>
                </div>
                <h3 style="margin:0 0 6px;font-size:15px">${esc(w.supplier)}</h3>
                <div style="font-size:12.5px;color:var(--teal);font-weight:650;margin-bottom:8px">${esc(w.meta)}</div>
                <p class="muted" style="margin:0;font-size:13.5px;line-height:1.6">${esc(w.detail)}</p>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  // 3.6 Stage ⑥: Production Acceptance (Veto Redlines + Multi-Track Effective Duration Timeline synced with real video!)
  function render3_6() {
    const rec = P.acceptanceCases[state.accIdx];
    const rpt = calcEffectiveDuration(rec);
    const totalSec = Math.max(rec.rawDurationSec, 1);

    const timelineHtml = rpt.isPlatformError
      ? `<div class="alert-strip purple" style="margin-top:12px">
          <div><b>平台加工异常已隔离（不进入供方有效时长扣减）：</b>${esc(rec.pipelineErrorMsg)}</div>
         </div>`
      : `
        <div class="timeline-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px">
            <b style="font-size:14px">多轨有效时长核算时序图（点击任意工步或红色缺陷块可直接跳帧核对）</b>
            <span class="mono muted" style="font-size:12.5px">0.0s — ${totalSec.toFixed(1)}s</span>
          </div>

          <div class="track-row">
            <div class="track-label">1. 共同有效交集</div>
            <div class="track-bar">
              <div class="track-seg" style="left:0%;width:100%;background:#8fa3b4;color:#fff">
                T_common: ${rpt.commonSec.toFixed(1)}s（4 路同步仅算 1 份时长，多视角绝不叠加）
              </div>
              <div class="track-seg playhead-line" id="ph1" style="left:0%"></div>
            </div>
          </div>

          <div class="track-row">
            <div class="track-label">2. 真实工步分段</div>
            <div class="track-bar">
              ${rec.steps
                .map((s, idx) => {
                  const left = (s.startSec / totalSec) * 100;
                  const width = Math.max(1.2, ((s.endSec - s.startSec) / totalSec) * 100);
                  const lbl = width < 1.8 ? '' : width < 3.4 ? `${s.seq}` : `S${s.seq}`;
                  return `<button class="track-seg" data-seek="${s.startSec}" title="工步 ${s.seq} [${s.startSec}s–${s.endSec}s] ${esc(s.zh)}" style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%;background:${idx % 2 === 0 ? '#2f6fd6' : '#5790eb'};color:#fff;border-right:1px solid #fff;font-size:${width < 3.4 ? '10px' : '11.5px'}">${lbl}</button>`;
                })
                .join('')}
              <div class="track-seg playhead-line" id="ph2" style="left:0%"></div>
            </div>
          </div>

          <div class="track-row">
            <div class="track-label">3. 缺陷并集扣减</div>
            <div class="track-bar" style="background:#f1f5f9">
              ${rpt.mergedDefects
                .map((d) => {
                  const left = (d.start / totalSec) * 100;
                  const dur = d.end - d.start;
                  const width = Math.max(1.4, (dur / totalSec) * 100);
                  const lbl = width < 4.5 ? '' : `-${dur.toFixed(1)}s`;
                  return `<button class="track-seg" data-seek="${d.start}" title="缺陷并集 [${d.start.toFixed(2)}s–${d.end.toFixed(2)}s]：${esc(d.labels.join(' + '))}" style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%;background:#dc3545;color:#fff">${lbl}</button>`;
                })
                .join('')}
              <div class="track-seg playhead-line" id="ph3" style="left:0%"></div>
            </div>
          </div>

          <div class="track-row">
            <div class="track-label">4. 最终有效片段</div>
            <div class="track-bar" style="background:#f1f5f9">
              ${
                rpt.fused
                  ? `<div class="track-seg" style="left:0%;width:100%;background:#fee2e2;color:#b91c1c">整条触发硬熔断归 0.00s（${esc(rpt.fuseReasons.join('；'))}）</div>`
                  : rpt.validSegments
                      .map((seg) => {
                        const left = (seg.start / totalSec) * 100;
                        const width = Math.max(1.4, (seg.dur / totalSec) * 100);
                        const lbl = width < 4.0 ? '' : `${seg.dur.toFixed(1)}s`;
                        return `<button class="track-seg" data-seek="${seg.start}" title="有效片段 [${seg.start.toFixed(2)}s–${seg.end.toFixed(2)}s] 共 ${seg.dur.toFixed(2)}s" style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%;background:#009973;color:#fff;border-right:1px solid #fff">${lbl}</button>`;
                      })
                      .join('')
              }
              <div class="track-seg playhead-line" id="ph4" style="left:0%"></div>
            </div>
          </div>

          <div class="defect-legend">
            <span style="font-size:12px;font-weight:700;color:var(--ink)">缺陷扣减明细（点一下跳帧）：</span>
            ${rpt.mergedDefects
              .map(
                (d) => `<button class="defect-pill" data-seek="${d.start}"><span class="mono"><b>${d.start.toFixed(1)}–${d.end.toFixed(1)}s</b> (-${(d.end - d.start).toFixed(2)}s)</span> ${esc(d.labels.join(' ＋ '))}</button>`
              )
              .join('')}
            ${
              !rpt.fused && rpt.validSegments.length
                ? `<span class="badge green mono" style="margin-left:auto">最终有效段：${rpt.validSegments.map((s) => s.dur.toFixed(1) + 's').join(' + ')} = ${rpt.effectiveSec.toFixed(2)}s</span>`
                : ''
            }
          </div>
        </div>
      `;

    return `
      <div class="page-head" style="margin-bottom:10px">
        <div>
          <div class="eyebrow">第三层 · 环节 ⑥ / 9（对应 PRD 第 8 章 · 一票否决 + 多轨有效时长）</div>
          <h1>生产验收标准：<span>一票否决红线 &amp; 四轨有效时长核算</span></h1>
          <p class="sub">先用两类红线拦住废片，再用「共同交集 − 重叠缺陷并集」算清供方结账有效时长（支持模式 A 分段扣减 / 模式 B 整条连续不裁切）。</p>
        </div>
        <button class="btn soft sm" onclick="window.__openQ5Modal()">光轮 45 项质量核对表 ＋</button>
      </div>

      <div class="grid-2" style="margin-bottom:12px">
        ${P.vetoRules
          .map(
            (g, i) => `
          <div class="card tight" style="border-left:4px solid ${i === 0 ? '#d97706' : '#dc2626'}">
            <b style="color:${i === 0 ? 'var(--amber)' : 'var(--red)'};font-size:13.5px;display:block;margin-bottom:6px">${esc(g.group)}</b>
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              ${g.items.map((it) => `<span class="badge ${i === 0 ? 'amber' : 'red'}" style="border-radius:7px;padding:3px 8px">✗ ${esc(it)}</span>`).join('')}
            </div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="card tight">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px">
          <div class="pill-tabs teal-on" id="accTabs">
            ${P.acceptanceCases
              .map((c, i) => `<button class="${state.accIdx === i ? 'on' : ''}" data-ai="${i}">${esc(c.tabLabel)}</button>`)
              .join('')}
          </div>
          <span class="badge ${rec.badgeTone}">${esc(rec.badge)}</span>
        </div>

        <div class="split-media">
          <div>
            <div class="media-shell">
              <video id="accVideo" src="../media/${rec.videoKey}.mp4" controls playsInline preload="metadata"></video>
              <span class="media-tag">真实样片 · ${rec.fps} FPS · ${rec.frames.toLocaleString()} 帧 · 4 路同步</span>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <button class="btn sm" id="accPlayBtn">▶ 播放</button>
                <span class="mono" id="accClock" style="font-size:13px">0.0s / ${rec.rawDurationSec.toFixed(1)}s</span>
                <span class="badge blue" id="accStepPill">${rec.steps[0] ? `工步 1：${esc(rec.steps[0].zh)}` : '平台工程排查中'}</span>
              </div>
              <button class="btn sm" id="accMetaBtn">${state.accShowMeta ? '收起 MCAP 字段' : '查 MCAP 原件字段'}</button>
            </div>
          </div>

          <div class="card tight" style="background:var(--paper);display:flex;flex-direction:column;justify-content:space-between;gap:8px">
            <div>
              <div class="muted" style="font-size:12px">${esc(rec.supplier)}</div>
              <h3 style="margin:2px 0 8px">${esc(rec.title)}</h3>
              <table class="std compact" style="background:#fff;border-radius:8px;overflow:hidden">
                <tbody>
                  <tr><td class="muted">四路共同有效交集（不叠加）</td><td class="mono" style="text-align:right"><b>${rpt.commonSec.toFixed(2)}s</b></td></tr>
                  <tr><td class="muted">重叠缺陷并集扣减（重叠只扣 1 次）</td><td class="mono" style="text-align:right;color:var(--red)"><b>−${rpt.defectUnionSec.toFixed(2)}s</b></td></tr>
                </tbody>
              </table>
              <div class="alert-strip ${rpt.isPlatformError ? 'purple' : rpt.fused ? 'red' : 'green'}" style="margin-top:8px;align-items:center">
                <b>${rpt.isPlatformError ? '平台转码异常 · 保护供方不扣款' : rpt.fused ? '触发一票否决熔断 · 核定有效时长' : '未触发熔断 · 核定有效时长'}</b>
                <strong class="mono" style="font-size:21px">${rpt.isPlatformError ? '待重跑' : rpt.effectiveSec.toFixed(2) + 's'}</strong>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                <span class="badge ${rpt.handBadPct >= 10 ? 'red' : 'gray'}">手姿坏帧 ${rpt.handBadPct}% (&lt;10%)</span>
                <span class="badge ${rpt.upperBodyBadPct >= 20 ? 'red' : 'gray'}">上身坏帧 ${rpt.upperBodyBadPct}% (&lt;20%)</span>
                <span class="badge ${rpt.handOobPct >= 2 ? 'red' : 'gray'}">手出框 ${rpt.handOobPct}% (&lt;2%)</span>
              </div>
            </div>
            <div style="font-size:12.5px;color:var(--ink);line-height:1.5;border-top:1px dashed var(--line);padding-top:8px">
              ${rec.semanticConflict ? `<div style="color:var(--amber);font-weight:650;margin-bottom:4px">⚠️ ${esc(rec.semanticConflict)}</div>` : ''}
              <b>结论：</b>${esc(rec.verdictNote)}
            </div>
          </div>
        </div>

        ${
          state.accShowMeta
            ? `<div style="margin-top:10px;padding:10px 12px;background:var(--paper);border:1px solid var(--line);border-radius:9px;font-size:12.5px;display:flex;flex-wrap:wrap;gap:14px">
                 <span><b>Episode UUID：</b><span class="mono">${esc(rec.episodeUuid)}</span></span>
                 <span><b>MCAP：</b><span class="mono">${esc(rec.mcapInfo)}</span></span>
                 <span><b>范式：</b>${esc(rec.paradigm)}</span>
                 <span><b>工位：</b><span class="mono">${esc(rec.sceneInfo)}</span></span>
               </div>`
            : ''
        }

        ${timelineHtml}
      </div>

      <div class="grid-3" style="margin-top:12px">
        ${P.acceptancePitfalls
          .map((x) => `<div class="card tight mint"><b style="color:var(--teal);font-size:13px">${esc(x.title)}</b><p class="muted" style="margin:4px 0 0;font-size:12.5px">${esc(x.desc)}</p></div>`)
          .join('')}
      </div>
    `;
  }

  function bind3_6() {
    const rec = P.acceptanceCases[state.accIdx];
    const totalSec = Math.max(rec.rawDurationSec, 1);
    $('accTabs').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        state.accIdx = Number(b.dataset.ai);
        renderPage();
      };
    });
    $('accMetaBtn').onclick = () => {
      state.accShowMeta = !state.accShowMeta;
      renderPage();
    };
    const v = $('accVideo');
    const playBtn = $('accPlayBtn');
    const clock = $('accClock');
    const stepPill = $('accStepPill');

    function syncTime(t) {
      clock.textContent = `${t.toFixed(1)}s / ${rec.rawDurationSec.toFixed(1)}s`;
      const pct = Math.min(100, Math.max(0, (t / totalSec) * 100)).toFixed(2) + '%';
      ['ph1', 'ph2', 'ph3', 'ph4'].forEach((id) => {
        const el = $(id);
        if (el) el.style.left = pct;
      });
      if (rec.steps.length) {
        const st = rec.steps.find((s) => t >= s.startSec && t < s.endSec) || rec.steps[rec.steps.length - 1];
        stepPill.textContent = `工步 ${st.seq}：${st.zh}`;
      }
    }
    if (v) {
      v.ontimeupdate = () => syncTime(v.currentTime);
      v.onplay = () => (playBtn.textContent = '⏸ 暂停');
      v.onpause = () => (playBtn.textContent = '▶ 播放');
      playBtn.onclick = () => {
        if (v.paused) v.play().catch(() => {});
        else v.pause();
      };
      document.querySelectorAll('[data-seek]').forEach((el) => {
        el.onclick = () => {
          const sec = Number(el.dataset.seek);
          const applySeek = () => {
            v.currentTime = sec;
            syncTime(sec);
            v.play().catch(() => {});
          };
          if (v.readyState >= 1) applySeek();
          else {
            syncTime(sec);
            v.addEventListener('loadedmetadata', applySeek, { once: true });
            v.load();
          }
        };
      });
    }
  }

  // 3.7 Stage ⑦: Final Review, Outbound Sanity Check & Per-Item Client Sign-off (DEDICATED SPACIOUS PAGE!)
  function render3_7() {
    const dr = P.deliveryReviewData;
    return `
      <div class="page-head" style="margin-bottom:16px">
        <div>
          <div class="eyebrow">第三层 · 环节 ⑦ / 9（对应 PRD 第 9 章 · 客户卡口）</div>
          <h1>最终复审与客户签收：<span>签收通过才算能复卖的真资产</span></h1>
          <p class="sub">严守边界：供应商交货合格 ≠ 整批可交付 ≠ 客户签收通过 ≠ 可以对外复卖。出厂过 4 项放行卡，回执逐条登记 5 种状态。</p>
        </div>
      </div>

      <div class="flow-4" style="margin-bottom:16px">
        ${dr.sanityChecks
          .map(
            (s) => `
          <div class="flow-step">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span class="f-no">${esc(s.item)}</span>
              <span class="badge green">${esc(s.status)}</span>
            </div>
            <p style="margin-top:4px">${esc(s.desc)}</p>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
          <h2 style="margin:0">批次逐条签收与异常处置明细（BATCH-20261215-01 真实示范）</h2>
          <span class="badge blue">5 态回执：接收 / 部分接收 / 补交 / 退回 / 待回复</span>
        </div>
        <div class="table-wrap">
          <table class="std">
            <thead>
              <tr>
                <th style="width:12%">交付项号</th>
                <th style="width:27%">交付样本与来源</th>
                <th style="width:16%">客户回执状态</th>
                <th>平台自动流转与财务保护规则</th>
              </tr>
            </thead>
            <tbody>
              ${dr.batchItems
                .map(
                  (it) => `<tr>
                    <td class="mono"><b>${esc(it.id)}</b></td>
                    <td><b>${esc(it.title)}</b><div class="muted" style="font-size:12px">${esc(it.origin)}</div></td>
                    <td><span class="badge ${it.tone}">${esc(it.receipt)}</span></td>
                    <td class="muted">${esc(it.nextAction)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // 3.8 Stage ⑧: Case Reuse Library + Ingenieur Skill Library (DEDICATED SPACIOUS PAGE!)
  function render3_8() {
    const ing = P.ingenieurSkillData;
    return `
      <div class="page-head" style="margin-bottom:14px">
        <div>
          <div class="eyebrow">第三层 · 环节 ⑧ / 9（对应 PRD 第 4 / 13 章 · 双库沉淀）</div>
          <h1>历史复卖资产库 &amp; <span>Ingenieur Skill 原始技能库</span></h1>
          <p class="sub">左边沉淀「签收通过 + 允许复卖」的商业复卖资产降本增利；右边用 3 个轻量挂载点把工业操作与卡滞纠偏沉淀进 <b>Ingenieur</b> Skill 库训练原始技能。</p>
        </div>
      </div>

      <div class="grid-2" style="gap:16px">
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <h2 style="margin:0">对外商业复卖库（签收准入 + 权属防线）</h2>
            <span class="badge green">严禁混入独占与内部单</span>
          </div>
          <div class="table-wrap">
            <table class="std compact">
              <thead><tr><th>资产</th><th>池级与状态</th><th>权属与防重规则</th></tr></thead>
              <tbody>
                ${P.reuseAssets
                  .map(
                    (a) => `<tr>
                      <td><b class="mono" style="color:var(--teal)">${esc(a.id)}</b> · <b>${esc(a.title)}</b><div class="muted" style="font-size:11.5px">${esc(a.sku)}</div></td>
                      <td><span class="badge ${a.tone}">${esc(a.status)}</span></td>
                      <td class="muted" style="font-size:12px">${esc(a.rule)}</td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card mint">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <h2 style="margin:0;color:var(--teal)">Ingenieur Skill 库（原始技能训练与纠偏沉淀）</h2>
            <span class="badge blue">V1 埋 3 个轻量挂载点</span>
          </div>
          <div class="grid-3" style="gap:8px;margin-bottom:12px">
            ${ing.mounts
              .map(
                (m) => `<div style="background:#fff;border:1px solid #c5e3db;border-radius:9px;padding:9px 10px">
                  <div class="eyebrow" style="margin-bottom:2px">${esc(m.id)}</div>
                  <b style="font-size:12.5px;display:block;margin-bottom:3px">${esc(m.title)}</b>
                  <span class="muted" style="font-size:11.5px;line-height:1.45;display:block">${esc(m.desc)}</span>
                </div>`
              )
              .join('')}
          </div>

          <div style="display:grid;gap:8px">
            ${ing.skills
              .map(
                (s) => `
              <div style="border:1px solid #c5e3db;border-radius:10px;padding:10px 12px;background:#fff">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px">
                  <b style="font-size:13.5px">${esc(s.title)}</b>
                  <span class="badge blue mono">Ingenieur · ${esc(s.ingCode)}</span>
                </div>
                <div class="muted" style="font-size:12px">${esc(s.detail)}</div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="card tight" style="margin-top:14px">
        <div class="grid-3" style="gap:12px">
          ${ing.roadmap
            .map(([st, desc]) => `<div><b style="color:var(--teal);font-size:13.5px">${esc(st)}：</b><span class="muted" style="font-size:13px">${esc(desc)}</span></div>`)
            .join('')}
        </div>
      </div>
    `;
  }

  // 3.9 Stage ⑨: Project Management, 5-Tier Progress, True ROI & Bad Case Loop (DEDICATED SPACIOUS PAGE!)
  function render3_9() {
    const mon = P.monitoringData;
    return `
      <div class="page-head" style="margin-bottom:16px">
        <div>
          <div class="eyebrow">第三层 · 环节 ⑨ / 9（对应 PRD 第 10 章 · 经营监控）</div>
          <h1>项目管理、<span>五档完成度与真账 ROI / Bad Case 闭环</span></h1>
          <p class="sub">每天一眼看清「哪单差几条收尾」「哪单零采预警」「本单真金白银赚没赚钱」，并把踩过的坑写回下一单避坑清单。</p>
        </div>
        <a class="btn teal" href="${esc(P.links.workbenchLocal)}" target="_blank" rel="noopener noreferrer">进入 5173 交互工作台实操 ↗</a>
      </div>

      <div class="grid-4" style="margin-bottom:16px">
        ${mon.kpis
          .map(
            (k) => `
          <div class="card">
            <div class="muted" style="font-size:13px">${esc(k.label)}</div>
            <div style="font-size:28px;font-weight:850;color:var(--teal);margin:6px 0">${esc(k.value)}</div>
            <div class="muted" style="font-size:12.5px">${esc(k.sub)}</div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="grid-2" style="gap:16px">
        <div class="card">
          <div class="eyebrow">PRD 第 10 章 · 按任务「五档完成度」实时进度</div>
          <h2>预测折算与实际交付严格分开，优先催收临近打满任务</h2>
          <div class="stacked-bar" style="height:28px;margin:14px 0 16px">
            ${mon.fiveTiers.map((t) => `<div style="width:${t.pct}%;background:${t.color}" title="${esc(t.label)} ${t.pct}%">${t.pct}%</div>`).join('')}
          </div>
          <div style="display:grid;gap:8px;font-size:13.5px">
            ${mon.fiveTiers
              .map(
                (t) => `<div style="display:flex;align-items:center;gap:10px"><span style="width:12px;height:12px;border-radius:3px;background:${t.color};flex-shrink:0"></span><b>${esc(t.label)}（${t.pct}%）</b><span class="muted">${esc(t.note)}</span></div>`
              )
              .join('')}
          </div>
        </div>

        <div class="card">
          <div class="eyebrow">0→1 真账 ROI 铁律与 Bad Case 反哺闭环</div>
          <h2>算钱算量靠程序不靠 AI 瞎估，踩过的坑直接反哺第 3/5/6 章</h2>
          <ul style="margin:8px 0 14px;padding-left:18px;font-size:13px;color:var(--ink);line-height:1.65">
            ${mon.roiRules.map((r) => `<li style="margin-bottom:6px">${esc(r)}</li>`).join('')}
          </ul>
          <div class="table-wrap">
            <table class="std compact">
              <thead><tr><th>编号</th><th>已归档 Bad Case</th><th>反哺改进措施</th></tr></thead>
              <tbody>
                ${mon.badCases
                  .map((b) => `<tr><td class="mono"><b>${esc(b.id)}</b></td><td><b>${esc(b.cat)}</b><div class="muted" style="font-size:11.5px">${esc(b.src)}</div></td><td class="muted">${esc(b.action)}</td></tr>`)
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== APPENDIX ====================

  function renderA_1() {
    const groups = [];
    const map = new Map();
    for (const item of P.referencesList) {
      if (!map.has(item.group)) {
        const g = { name: item.group, items: [] };
        map.set(item.group, g);
        groups.push(g);
      }
      map.get(item.group).items.push(item);
    }

    return `
      <div class="page-head">
        <div>
          <div class="eyebrow">附录 · 引用材料与原始出处总汇</div>
          <h1>全部公开采购证据、定价依据与 <span>PRD / 工作台直达</span></h1>
          <p class="sub">本汇报第一层市场证据、第二层高价值交付标准与第三层 9 环节实景所引用的全部一手链接与文档均收录在此。</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn teal" href="${esc(P.links.feishuPrdZh)}" target="_blank" rel="noopener noreferrer">打开中文飞书总 PRD ↗</a>
          <a class="btn" href="${esc(P.links.workbenchOnline)}" target="_blank" rel="noopener noreferrer">打开在线互动工作台 ↗</a>
        </div>
      </div>

      <div class="grid-3">
        ${groups
          .map(
            (g) => `
          <div class="card">
            <div class="eyebrow">${esc(g.name)}</div>
            <div style="display:grid;gap:10px;margin-top:8px">
              ${g.items
                .map(
                  (it) => `
                <div style="padding-bottom:9px;border-bottom:1px solid #edf2f5">
                  <a href="${esc(it.url)}" target="_blank" rel="noopener noreferrer" style="font-weight:700;font-size:13.5px;display:block">${esc(it.title)} ↗</a>
                  <span class="muted" style="font-size:12px">${esc(it.meta)}</span>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="callout-bar" style="margin-top:16px">
        <b>本地与原站链接</b>
        <span>
          <a href="${esc(P.links.workbenchLocal)}" target="_blank" rel="noopener noreferrer">本地 5173 工作台 ↗</a>　·　
          <a href="${esc(P.links.workbenchOnline)}" target="_blank" rel="noopener noreferrer">在线版工作台镜像 ↗</a>　·　
          <a href="${esc(P.links.legacySite)}" target="_blank" rel="noopener noreferrer">保留的原版 doceo-demo 站点 ↗</a>
        </span>
      </div>
    `;
  }

  // ==================== MODALS ====================

  function openCatalogModal() {
    const html = LAYERS.map((l) => {
      const ps = PAGES.filter((p) => p.layer === l.id);
      return `
        <div class="card tight" style="margin-bottom:10px">
          <div class="eyebrow">${l.code} · ${l.name}（${ps.length} 页）</div>
          <div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:6px">
            ${ps
              .map(
                (p) =>
                  `<button class="btn sm ${PAGES[state.pageIdx].id === p.id ? 'teal' : ''}" onclick="window.__jumpModal('${p.id}')"><span class="mono">${p.id}</span> ${esc(p.title)}</button>`
              )
              .join('')}
          </div>
        </div>
      `;
    }).join('');
    openModal(`汇报目录 · 3 层 ${PAGES.length} 页快速跳转`, html);
  }

  function openRefsModal() {
    openModal('参考资料库 · 全部引用出处', renderA_1(), true);
  }

  function openCueModal() {
    const cur = PAGES[state.pageIdx];
    const cue = P.speakerNotes[cur.id] || '暂无本页讲解提示。';
    openModal(
      `讲解卡 · ${cur.id} ${cur.title}（${cur.pace}）`,
      `<div class="card"><p style="font-size:16px;line-height:1.75;margin:0;color:var(--ink)">${esc(cue)}</p></div>
       <p class="muted" style="font-size:12.5px;margin:12px 2px 0">数据出处：${esc(cur.source)}</p>`
    );
  }

  function openPriceProofModal(focusIdx = -1) {
    const rows = P.prices
      .map(
        (p, i) => `
      <tr ${i === focusIdx ? 'style="background:var(--mist)"' : ''}>
        <td style="white-space:nowrap"><b>${esc(p.rank)} · ${esc(p.name)}</b></td>
        <td class="mono" style="white-space:nowrap;color:var(--teal);font-weight:700">${esc(p.amount)} ${esc(p.unit)}</td>
        <td>${esc(p.proofNote)}</td>
      </tr>
    `
      )
      .join('');
    openModal(
      '计价依据与采购公告说明',
      `<div class="table-wrap"><table class="std"><thead><tr><th>档位</th><th>参考区间</th><th>原始出处与口径说明</th></tr></thead><tbody>${rows}</tbody></table></div>
       <div class="callout-bar" style="margin-top:12px"><b>补充佐证</b><span>DataClue 同店非独占公开价：仓储折箱原片 $20 / 标注 $30 vs 工业螺母装配原片 $25 / 标注 $40（+33%）。所有原链均已收录在附录 A.1。</span></div>`
    );
  }

  function openQ5Modal() {
    const rows = O.q5Rows
      .map(
        (r) => `<tr>
          <td class="mono" style="white-space:nowrap;color:var(--teal)"><b>${esc(r[0])}</b></td>
          <td style="white-space:nowrap"><b>${esc(r[1])}</b></td>
          <td>${esc(r[2])}</td>
          <td class="muted" style="font-size:12.5px">${esc(r[3])}</td>
        </tr>`
      )
      .join('');
    openModal(
      '光轮生产交付与验收 45 项核对表（S1–S5 原件摘录）',
      `<div class="table-wrap"><table class="std compact"><thead><tr><th>编号</th><th>项目</th><th>核心标准</th><th>核验说明</th></tr></thead><tbody>${rows}</tbody></table></div>`,
      true
    );
  }

  function openFullFieldsModal(caseId = 'A') {
    const k = ['A', 'B', 'C'].includes(caseId) ? caseId : 'A';
    const meta = O.sampleMeta[k];
    let body = '';
    if (k === 'A' || k === 'C') {
      const m = meta.metadata;
      const topicNames = Array.isArray(meta.topics) ? meta.topics : Object.keys(meta.topics || {});
      body = `
        <div class="grid-2" style="margin-bottom:12px">
          <div class="card tight">
            <h3>MCAP 全部 ${topicNames.length} 个消息通道</h3>
            <div style="display:flex;flex-wrap:wrap;gap:6px">${topicNames.map((t) => `<span class="badge gray mono">${esc(t)}</span>`).join('')}</div>
          </div>
          <div class="card tight">
            <h3>/session/metadata 原始 JSON</h3>
            <pre class="en-quote" style="max-height:360px;overflow:auto;margin:0">${esc(JSON.stringify(m, null, 2))}</pre>
          </div>
        </div>
      `;
    } else {
      body = `
        <div class="card tight">
          <h3>B 外壳贴片（${esc(meta.uid)}）原始交付包与核验记录</h3>
          <pre class="en-quote" style="max-height:460px;overflow:auto;margin:0">${esc(JSON.stringify(meta, null, 2))}</pre>
        </div>
      `;
    }
    openModal(
      `全部原字段清单 · 案例 ${k}`,
      `<div class="pill-tabs teal-on" style="margin-bottom:12px">
         <button class="${k === 'A' ? 'on' : ''}" onclick="window.__openFullFields('A')">A 胶带封箱</button>
         <button class="${k === 'B' ? 'on' : ''}" onclick="window.__openFullFields('B')">B 外壳贴片</button>
         <button class="${k === 'C' ? 'on' : ''}" onclick="window.__openFullFields('C')">C 螺丝刀操作</button>
       </div>${body}`,
      true
    );
  }

  function openWorkflowZoom() {
    openModal(
      'doceo 架构 v1.0 · 全链路泳道图（详细版）',
      `<img src="./assets/doceo-v1-workflow.png" alt="全链路泳道图" style="width:100%;height:auto;display:block;border-radius:8px" />`,
      true
    );
  }

  window.__go = (id) => goToId(id);
  window.__jumpModal = (id) => {
    closeModal();
    goToId(id);
  };
  window.__openRefs = openRefsModal;
  window.__openPriceProof = openPriceProofModal;
  window.__openQ5Modal = openQ5Modal;
  window.__openFullFields = openFullFieldsModal;
  window.__zoomWorkflow = openWorkflowZoom;

  const RENDERERS = {
    '1.1': [render1_1, null],
    '1.2': [render1_2, null],
    '1.3': [render1_3, null],
    '2.1': [render2_1, bind2_1],
    '2.2': [render2_2, bind2_2],
    '2.3': [render2_3, bind2_3],
    '2.4': [render2_4, bind2_4],
    '2.5': [render2_5, null],
    '2.6': [render2_6, null],
    '2.7': [render2_7, null],
    '3.0': [render3_0, null],
    '3.1': [render3_1, bind3_1],
    '3.2': [render3_2, null],
    '3.3': [render3_3, bind3_3],
    '3.4': [render3_4, bind3_4],
    '3.5': [render3_5, null],
    '3.6': [render3_6, bind3_6],
    '3.7': [render3_7, null],
    '3.8': [render3_8, null],
    '3.9': [render3_9, null],
    'A.1': [renderA_1, null],
  };

  function renderPage() {
    const cur = PAGES[state.pageIdx];
    const [fn, bind] = RENDERERS[cur.id];
    $('stage').innerHTML = fn();
    if (bind) bind();
  }

  $('brandHome').onclick = () => goToIdx(0);
  $('btnCatalog').onclick = openCatalogModal;
  $('btnRefs').onclick = openRefsModal;
  $('btnCue').onclick = openCueModal;
  $('dlgClose').onclick = closeModal;
  $('dlg').onclick = (e) => {
    if (e.target === $('dlg')) closeModal();
  };
  $('btnPrev').onclick = () => turn(-1);
  $('btnNext').onclick = () => turn(1);
  $('btnFull').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };

  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if ($('dlg').open) return;
    if (e.key === 'ArrowRight') turn(1);
    else if (e.key === 'ArrowLeft') turn(-1);
  });

  window.addEventListener('hashchange', () => {
    const h = location.hash.replace(/^#/, '');
    if (h) {
      const idx = PAGES.findIndex((p) => p.id.toLowerCase() === h.toLowerCase());
      if (idx >= 0 && idx !== state.pageIdx) goToIdx(idx);
    }
  });

  const initHash = location.hash.replace(/^#/, '');
  const initIdx = PAGES.findIndex((p) => p.id.toLowerCase() === initHash.toLowerCase());
  goToIdx(initIdx >= 0 ? initIdx : 0);
})();
