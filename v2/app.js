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

  const PAGES = [
    { id: '1.1', layer: 1, title: '谁在买数据', pace: '00:00 – 02:00', source: '原站 0.2 谁会买 · 公开实名采购台账' },
    { id: '1.2', layer: 1, title: '三档标准', pace: '02:00 – 03:30', source: '原站 1.2 三档交付标准 · 12 维对照表' },
    { id: '1.3', layer: 1, title: '三档价格', pace: '03:30 – 05:00', source: '原站 1.4 市场参考价 · 访谈与采购公告' },
    { id: '2.1', layer: 2, title: 'OpenAI 交付标准', pace: '05:00 – 08:00', source: '原站 OpenAI 两版高规格要求 · 71 项原件' },
    { id: '2.2', layer: 2, title: '公开三例与手部点状图', pace: '08:00 – 11:30', source: '原站 3.2 三例同看 · 实拍视频 + 21 点骨架' },
    { id: '2.3', layer: 2, title: '领域语义标注', pace: '11:30 – 13:00', source: '原站工步与动作原标注 · PRD 第 6 章 §6.3' },
    { id: '2.4', layer: 2, title: '高标准交付形态', pace: '13:00 – 15:00', source: '三例原始 metadata + 23 通道 MCAP 实测字段' },
    { id: '3.1', layer: 3, title: '全链路产品架构', pace: '15:00 – 17:00', source: 'doceo 架构 v1.0 全链路泳道图 · PRD 第 1 章' },
    { id: '3.2', layer: 3, title: '订单卡标准', pace: '17:00 – 19:00', source: 'PRD 第 3 章 §3.2 + Demo 真实样单规格' },
    { id: '3.3', layer: 3, title: '查库与拆 Case 清单', pace: '19:00 – 21:30', source: 'PRD 第 4–5 章 + 光轮标签体系 + Demo 拆解' },
    { id: '3.4', layer: 3, title: '拍前预标与试拍', pace: '21:30 – 23:30', source: 'PRD 第 6–7 章 + 原站 F4 预标 + Demo 工单' },
    { id: '3.5', layer: 3, title: '验收与有效时长', pace: '23:30 – 26:30', source: 'PRD 第 8 章 + 光轮 S2.1/S3 + Demo 四轨时序图' },
    { id: '3.6', layer: 3, title: '复用·Skill库·监控', pace: '26:30 – 29:00', source: 'PRD 第 4/9/10/13 章 + Ingenieur 协同 + Demo' },
    { id: 'A.1', layer: 4, title: '引用材料总汇', pace: '29:00 – 30:00', source: '全部外部采购链接、价格依据与中英飞书 PRD' },
  ];

  // App state
  const state = {
    pageIdx: 0,
    // 2.1 OpenAI state
    oaPhase: 'all', // all | capture | deliver | verify
    oaTopic: 'ALL',
    oaFilter: 'all', // all | diff | same | must
    oaQuery: '',
    oaOpenEn: new Set(),
    // 2.3 Semantic steps case
    semCase: 'A',
    // 2.4 Deliverable format case
    fmtCase: 'A',
    // 3.2 Order card index
    orderIdx: 0,
    // 3.3 Case split tab
    splitKey: 'A_SOP',
    // 3.4 Prelabel level tab
    preLevel: 'L1',
    // 3.5 Acceptance case index + meta toggle
    accIdx: 0,
    accShowMeta: false,
    // 3.6 Reuse / Skill / Monitoring tab
    hubTab: 'reuse', // reuse | skill | monitor
  };

  // Preload sample text files for Page 2.2 (exact contract of original SAMPLE_DOC)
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

  // Host bridge expected by original SAMPLE_DOC iframe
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

  // Modal helpers
  function openModal(title, html, wide = false) {
    $('dlgTitle').textContent = title;
    $('dlgBody').innerHTML = html;
    $('dlg').classList.toggle('wide', wide);
    if (!$('dlg').open) $('dlg').showModal();
  }
  function closeModal() {
    if ($('dlg').open) $('dlg').close();
  }

  // Navigation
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

  // Helper: deterministic Effective Duration calculation (verbatim from doceo-demo/src/domain/rules.ts)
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

  // ==================== PAGE RENDERERS ====================

  function render1_1() {
    return `
      <div class="page-head">
        <div>
          <div class="eyebrow">第一层 · 为什么做 · 市场存在与细分切口</div>
          <h1>谁在买训练数据，<span>买的是什么？</span></h1>
          <p class="sub">进厂、组织熟练工、同步多台相机，再逐条复核。模型团队要拿到一批真正可用的工业示范，必须跨过现场组织与验收门槛。</p>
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

      <div class="callout-bar">
        <b>我们的目标切口</b>
        <span><b>中等难度工业细分场景采集市场</b>——聚焦需要复杂装配/工具示范的具身模型与工业机器人团队（避开低价内卷的家用单目原片，也避开通用大厂明确限工厂 &lt;5% 的泛化池）。先问清目标客户最近退回了哪批数据、缺了什么，补齐后愿意付多少钱。</span>
      </div>

      <div class="grid-3" style="margin-top:14px">
        <div class="card tight">
          <div class="eyebrow">市场佐证 ①</div>
          <h3>通用高标池天然排斥工厂</h3>
          <p class="muted" style="margin:0;font-size:13.5px">OpenAI 两版公开要求均明文限制「工厂或流水线记录严格 &lt;5%」——家用泛化供给池天然不解决工业专项交付。</p>
        </div>
        <div class="card tight">
          <div class="eyebrow">市场佐证 ②</div>
          <h3>复杂工业同店加价 +33%</h3>
          <p class="muted" style="margin:0;font-size:13.5px">DataClue 同店非独占公开价：仓储折箱原片 $20 / 标注 $30；工业螺母装配原片 $25 / 标注 $40（后附直达原链）。</p>
        </div>
        <div class="card tight">
          <div class="eyebrow">市场佐证 ③</div>
          <h3>内外双轨价值清晰</h3>
          <p class="muted" style="margin:0;font-size:13.5px">外部接工业操作定采与合规复卖跑通现金流；内部同步沉淀对齐 <b>Ingenieur</b> 与工业机器人 S1 的原始技能训练库。</p>
        </div>
      </div>
    `;
  }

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
            ${body
              .map(
                (r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
      <p class="muted" style="font-size:12.5px;margin:10px 2px 0">注：三档是 doceo 拟议的交付组合。高档以手持夹爪（UMI）为例，单独采购轨迹时另约工步标注。</p>
    `;
  }

  function render1_3() {
    return `
      <div class="page-head">
        <div>
          <div class="eyebrow">第一层 · 为什么做 · 三档市场参考价格</div>
          <h1>真人操作数据的<span>每小时参考价</span></h1>
          <p class="sub">中档按工序难度分两类。低档和中档以人民币计价，高档以美元计价；每档标明真实出处与核算口径，重点引用材料集中收录在附录与资料库。</p>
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

      <div class="callout-bar" style="justify-content:space-between">
        <span><b>严谨口径提醒：</b>四档报价的交易角色、分母（原始小时 / 有效小时）与币种不同，采购链接说明真实需求、价格来源另列；中档复杂工序与高档均待首单同规格成交价核实。</span>
        <button class="btn sm" onclick="window.__go('A.1')">查看附录完整引用链接 →</button>
      </div>
    `;
  }

  // Page 2.1: OpenAI 71 rules (verbatim from DOCEO_ORIGIN.openaiReq & openaiQuotes)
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

    // Group visible by topic preserving order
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

  // Page 2.2: Exact original 3-case interactive player with 21-point hand skeleton scatter plot + IMU
  function render2_2() {
    return `
      <div class="page-head" style="margin-bottom:8px">
        <div>
          <div class="eyebrow">第二层 · 做的好的是什么样 · 公开三例集中实拍演示</div>
          <h1>公开三个 Case 集中展示：<span>多视角视频 + 双手 21 点骨架点状图 + IMU</span></h1>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn soft sm" onclick="window.__go('2.3')">看三例语义预标明细 →</button>
          <button class="btn sm" onclick="window.__go('2.4')">看交付产品形态与原字段 →</button>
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
      // Inject clean style tweak inside original SAMPLE_DOC so the 21-pt hand scatter plot is extra prominent & brand header isn't duplicated
      const tweak = `<style>
        header .brand, header .chapter { display:none !important; }
        header { padding-block: 6px !important; }
        main.wrap { padding-top: 8px !important; }
        .motion { background: #f6fbf9 !important; border: 1px solid #cce6de !important; border-radius: 10px !important; padding: 8px 10px !important; }
        .motion canvas, .motion svg { min-height: 78px !important; }
      </style>`;
      iframe.srcdoc = O.sampleDoc.replace('</head>', tweak + '</head>');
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

  // Page 2.3: Semantic / domain annotation of A, B, C
  function render2_3() {
    const k = state.semCase;
    const isB = k === 'B';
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

  // Page 2.4: Deliverable product form & format requirements (segmented from REAL sample metadata)
  function render2_4() {
    const k = state.fmtCase;
    const isB = k === 'B';
    const meta = O.sampleMeta[k];

    let contentHtml = '';
    if (!isB) {
      const m = meta.metadata;
      const op = m.operator || {};
      const oi = op.operator_info || {};
      const devs = m.devices || [];
      const topicNames = Array.isArray(meta.topics) ? meta.topics : Object.keys(meta.topics || {});
      const camTopics = topicNames.filter((t) => t.startsWith('/sensor/'));
      const poseTopics = topicNames.filter((t) => t.startsWith('/pose/'));
      const annTopics = topicNames.filter((t) => t.startsWith('/annotation/'));
      contentHtml = `
        <div class="grid-2" style="margin-bottom:14px">
          <div class="card">
            <div class="eyebrow">交付维度 ① · 相机与同步配置（实测原始设备列表）</div>
            <h2>${devs.length} 路传感器同钟采集（${meta.fps} FPS · 共 ${meta.total.toLocaleString()} 帧）</h2>
            <table class="std compact">
              <thead><tr><th>设备通道</th><th>模态</th><th>分辨率</th><th>帧率</th><th>固件</th></tr></thead>
              <tbody>
                ${devs
                  .map(
                    (d) => `<tr>
                      <td class="mono"><b>${esc(d.device_type)}</b></td>
                      <td><span class="badge ${d.modality === 'depth' ? 'blue' : 'green'}">${esc(d.modality)}</span></td>
                      <td class="mono">${d.resolution.width} × ${d.resolution.height}</td>
                      <td class="mono">${esc(d.fps)} Hz</td>
                      <td class="mono muted">${esc(d.firmware_version)}</td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>

          <div class="card">
            <div class="eyebrow">交付维度 ② · 操作员身材与采集范式（实测 operator_info）</div>
            <h2>含真实人体尺寸与匿名 ID，支撑机器人运动学重定向</h2>
            <div class="grid-3" style="margin-bottom:12px">
              <div class="card tight mint" style="text-align:center">
                <div class="muted" style="font-size:12px">身高 height</div>
                <div style="font-size:24px;font-weight:800;color:var(--teal)">${oi.height ?? '—'} <small style="font-size:13px">${esc(oi.unit || 'm')}</small></div>
              </div>
              <div class="card tight mint" style="text-align:center">
                <div class="muted" style="font-size:12px">臂展 arm_span</div>
                <div style="font-size:24px;font-weight:800;color:var(--teal)">${oi.arm_span ?? '—'} <small style="font-size:13px">${esc(oi.unit || 'm')}</small></div>
              </div>
              <div class="card tight mint" style="text-align:center">
                <div class="muted" style="font-size:12px">腿长 leg_length</div>
                <div style="font-size:24px;font-weight:800;color:var(--teal)">${oi.leg_length ?? '—'} <small style="font-size:13px">${esc(oi.unit || 'm')}</small></div>
              </div>
            </div>
            <table class="std compact">
              <tbody>
                <tr><td class="muted" style="width:28%">采集范式</td><td><span class="badge blue mono">${esc(op.collection_method?.paradigm || '—')}</span><div class="muted" style="font-size:12px;margin-top:3px">${esc(op.collection_method?.description || '')}</div></td></tr>
                <tr><td class="muted">操作员匿名号</td><td class="mono">${esc(op.operator_id || '—')}</td></tr>
                <tr><td class="muted">环境与工位号</td><td class="mono">${esc(m.task_info?.environment_id)} / ${esc(m.task_info?.scene_id)}</td></tr>
                <tr><td class="muted">UTC 起止时间</td><td class="mono">${esc(m.global_time?.start_time_iso)} → ${esc(m.global_time?.end_time_iso)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="grid-3">
          <div class="card">
            <div class="eyebrow">交付维度 ③ · 三维空间与 21 点位姿</div>
            <h2>${poseTopics.length} 路逐帧 3D 位姿 + 相机内外参</h2>
            <ul style="margin:6px 0 0;padding-left:18px;font-size:13.5px;color:var(--slate)">
              <li><b>双手各 21 个三维关节点</b>（<code>/pose/left_hand</code>、<code>/pose/right_hand</code>，逐帧 7,411+ 条记录）</li>
              <li><b>全身/上身/下身/头部/头戴相机 3D 位姿</b>（共 ${poseTopics.length} 个位姿通道）</li>
              <li><b>相机内参与外参标定</b>（<code>head_left/right</code> 内外参 + <code>left/right_wrist</code> 内参，共 ${camTopics.length} 个传感器通道）</li>
            </ul>
          </div>

          <div class="card">
            <div class="eyebrow">交付维度 ④ · 领域语义与坏帧质检标注</div>
            <h2>${annTopics.length} 路标注通道随包交付</h2>
            <ul style="margin:6px 0 0;padding-left:18px;font-size:13.5px;color:var(--slate)">
              <li><b>逐段工步语义</b>（<code>/annotation/semantic_segments</code>，本例共 <b>${meta.semantic_count} 段</b>中英工步）</li>
              <li><b>分部位坏帧标记</b>（<code>bad_frame/pose/hand</code>、<code>upper_body</code>、<code>lower_body</code>），直接输入有效时长扣段计算</li>
              <li><b>任务唯一锚点</b>：<code>episode_uuid</code>（<span class="mono" style="font-size:11.5px">${esc(m.task_info?.episode_uuid)}</span>）</li>
            </ul>
          </div>

          <div class="card">
            <div class="eyebrow">交付维度 ⑤ · 最终封装与文件包形态</div>
            <h2>单包 MCAP（${(meta.size / 1048576).toFixed(1)} MB · ${topicNames.length} 主题）</h2>
            <p class="muted" style="font-size:13px;margin:0 0 8px">所有视频帧、标定参数、3D 骨架与语义标注统一封入 <b>MCAP + Protobuf</b>，附 SHA-256 校验值防篡改：</p>
            <div class="mono" style="font-size:11px;background:var(--paper);padding:6px 8px;border-radius:6px;word-break:break-all;margin-bottom:10px">SHA256: ${esc(meta.sha)}</div>
            <button class="btn teal sm" onclick="window.__openFullFields('${k}')">展开查看全部 ${topicNames.length} 个消息通道与原字段 ＋</button>
          </div>
        </div>
      `;
    } else {
      const srcs = Object.entries(meta.sources || {});
      contentHtml = `
        <div class="grid-2" style="margin-bottom:14px">
          <div class="card">
            <div class="eyebrow">交付维度 ① · 轻量多文件包形态（MP4 + JSON + YAML + IMU）</div>
            <h2>赛源 B 外壳贴片：${meta.total} 帧 · ${meta.fps} FPS · 兼容非 MCAP 合同</h2>
            <table class="std compact">
              <thead><tr><th>交付文件</th><th>类型</th><th>大小</th><th>实测字段数</th></tr></thead>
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

          <div class="card">
            <div class="eyebrow">交付维度 ② · 实测核验项与能力边界</div>
            <h2>实拍核对结论（直接进入 doceo 兼容层设计）</h2>
            <table class="std compact">
              <thead><tr><th>核查项</th><th>实测记录</th></tr></thead>
              <tbody>
                ${(meta.checks || [])
                  .slice(0, 8)
                  .map((c) => `<tr><td><b>${esc(c[0])}</b></td><td class="muted">${esc(c[1])}</td></tr>`)
                  .join('')}
              </tbody>
            </table>
            <div style="margin-top:10px">
              <button class="btn teal sm" onclick="window.__openFullFields('B')">查看 B 样本全部原文件字段清单 ＋</button>
            </div>
          </div>
        </div>
        <div class="callout-bar">
          <b>对平台架构的直接启发</b>
          <span>高标准交付并非只有一种封装：光轮 A/C 用 <b>MCAP 23 主题（含身高/臂展/21点手姿/内外参）</b>，赛源 B 用 <b>MP4 + JSON + YAML + 300Hz IMU</b>。所以 doceo V1 回传层从第一天起原生兼容 3 类主流封装格式。</span>
        </div>
      `;
    }

    return `
      <div class="page-head" style="margin-bottom:12px">
        <div>
          <div class="eyebrow">第二层 · 做的好的是什么样 · 高标准交付产品形态与格式要求</div>
          <h1>高标准交付到底交什么：<span>基于三例原始数据的 5 维拆解</span></h1>
          <p class="sub">挑重点分段展示相机配置、操作员身材尺寸、三维 21 点位姿、语义与坏帧标注、以及 MCAP / MP4 最终封装形态（全部取自三例原始数据）。</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <div class="pill-tabs teal-on" id="fmtTabs">
            <button class="${k === 'A' ? 'on' : ''}" data-fmt="A">A 胶带封箱（MCAP 23 通道）</button>
            <button class="${k === 'C' ? 'on' : ''}" data-fmt="C">C 螺丝刀（MCAP 23 通道）</button>
            <button class="${k === 'B' ? 'on' : ''}" data-fmt="B">B 外壳贴片（MP4+JSON+IMU）</button>
          </div>
        </div>
      </div>
      ${contentHtml}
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

  // Page 3.1: Full workflow swimlane + 9 clickable stage cards
  function render3_1() {
    return `
      <div class="page-head" style="margin-bottom:10px">
        <div>
          <div class="eyebrow">第三层 · 我们怎么做 · 平台全局架构</div>
          <h1>doceo 全链路工作流程：<span>9 个阶段端到端闭环</span></h1>
          <p class="sub">从客户非标需求进入，到订单卡、历史库复用、拆 Case、拍前预标、15 分钟试拍、有效时长验收、客户签收、资产复卖与 Ingenieur Skill 协同。点击大图可全屏放大，点下方任一阶段直达对应产品实景。</p>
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

  // Page 3.2: Order Card (PRD Ch 3 + real order cards from Demo)
  function render3_2() {
    const oc = P.orderCards[state.orderIdx];
    return `
      <div class="page-head" style="margin-bottom:12px">
        <div>
          <div class="eyebrow">第三层 · 我们怎么做 · PRD 实景 ①（对应第 3 章）</div>
          <h1>客户原始需求 → <span>内部标准订单卡（初版标准与填法）</span></h1>
          <p class="sub">把客户五花八门的 PDF / Word / 邮件统一成 6 维内部订单标准确认单（AI 先提草稿 + 人工核对冻结），关键项（如复卖权属）未填清系统硬拦截，绝不带着歧义发给供应商。</p>
        </div>
        <div class="pill-tabs teal-on" id="orderTabs">
          ${P.orderCards
            .map(
              (c, i) => `<button class="${state.orderIdx === i ? 'on' : ''}" data-oi="${i}">${esc(c.tabLabel)}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="split-wide">
        <div class="card">
          <div class="eyebrow">PRD 第 3 章 §3.2 · 订单卡必含 6 大维度</div>
          <h2>每张内部订单卡必须锁定哪 6 件事？</h2>
          <table class="std compact">
            <tbody>
              ${P.orderCardRules
                .map((r) => `<tr><td style="width:34%;font-weight:700;color:var(--teal)">${esc(r.dim)}</td><td class="muted">${esc(r.desc)}</td></tr>`)
                .join('')}
            </tbody>
          </table>
          <div class="alert-strip blue" style="margin-top:12px">
            <span><b>原件存档（当前样单）：</b><code>${esc(oc.sourceDoc)}</code><br><span style="font-size:12px;opacity:.9">${esc(oc.sourceExcerpt)}</span></span>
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

  function bind3_2() {
    $('orderTabs').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        state.orderIdx = Number(b.dataset.oi);
        renderPage();
      };
    });
  }

  // Page 3.3: History match + Case Decomposition Checklist + Tag Skeleton + Do/Don't filming rules
  function render3_3() {
    const sp = P.caseSplits[state.splitKey];
    const hm = P.historyMatchSummary;
    return `
      <div class="page-head" style="margin-bottom:10px">
        <div>
          <div class="eyebrow">第三层 · 我们怎么做 · PRD 实景 ②（对应第 4–5 章）</div>
          <h1>先查历史库算净缺口 → <span>拆 Case 清单、打标签与拍摄细则</span></h1>
          <p class="sub">先扣减已签收可复用存量，只对净新增缺口拆 Case；支持「平台自上而下拆解」与「供应商/工厂反提高难现场任务 + 场所备案」双向入口。</p>
        </div>
        <div class="pill-tabs teal-on" id="splitTabs">
          ${Object.entries(P.caseSplits)
            .map(([k, v]) => `<button class="${state.splitKey === k ? 'on' : ''}" data-sk="${k}">${esc(v.label)}</button>`)
            .join('')}
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:12px">
        <div class="card tight mint">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
            <h3 style="margin:0;color:var(--teal)">工序 ②｜历史库预检（4 种结果先算净缺口）</h3>
            <span class="badge green">目标 3 − 复用 1 ＝ 净采 2</span>
          </div>
          <div style="font-size:12.5px;color:var(--ink);display:grid;gap:4px">
            ${hm.fourOutcomes.map(([a, b]) => `<div><b>${esc(a)}：</b><span class="muted">${esc(b)}</span></div>`).join('')}
          </div>
        </div>

        <div class="card tight">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
            <h3 style="margin:0">工序 ③｜6 项标准分类标签骨架（对齐光轮标签表）</h3>
            <span class="badge blue">L1/L2/L3 + 技能 + T1–T5</span>
          </div>
          <div style="font-size:12.5px;display:grid;gap:4px">
            ${P.tagSkeleton.map(([k, v]) => `<div><b style="color:var(--teal)">${esc(k)}：</b><span class="muted">${esc(v)}</span></div>`).join('')}
          </div>
        </div>
      </div>

      <div class="card tight">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px">
          <div>
            <b style="font-size:15px">${esc(sp.label)}</b>
            <span class="muted" style="font-size:13px;margin-left:10px">${esc(sp.modeNote)}</span>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            ${sp.tags.map((t) => `<span class="badge green">${esc(t)}</span>`).join('')}
          </div>
        </div>

        <div class="table-wrap">
          <table class="std compact">
            <thead>
              <tr>
                <th style="width:12%">Case 编号</th>
                <th style="width:24%">工序步骤与起止状态</th>
                <th style="width:32%;color:var(--teal)">要做到什么 · 必拍关键画面（拍摄细则 ✓）</th>
                <th style="width:32%;color:var(--red)">绝对不要做什么 · 避坑红线（禁止项 ✗）</th>
              </tr>
            </thead>
            <tbody>
              ${sp.cases
                .map(
                  (c) => `<tr>
                    <td>
                      <b class="mono" style="color:var(--teal)">${esc(c.id)}</b>
                      <div class="muted" style="font-size:11.5px">${esc(c.stepRange)}</div>
                      ${c.pilot ? '<span class="badge blue" style="margin-top:4px">试拍必测</span>' : ''}
                      ${c.suspectWait ? '<span class="badge amber" style="margin-top:4px">尾段等待存疑</span>' : ''}
                    </td>
                    <td>
                      <b>${esc(c.title)}</b>
                      <div class="muted" style="font-size:12px;margin-top:3px"><b>初始：</b>${esc(c.initialState)}</div>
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

  // Page 3.4: Pre-capture semantic prelabeling + 15-min pilot verification gate
  function render3_4() {
    const lv = state.preLevel;
    return `
      <div class="page-head" style="margin-bottom:10px">
        <div>
          <div class="eyebrow">第三层 · 我们怎么做 · PRD 实景 ③（对应第 6–7 章）</div>
          <h1>拍前预标打标签 + <span>15 分钟试拍验样门禁</span></h1>
          <p class="sub">开拍前先用大模型把每个 Case 的动作剧本和标签预标好，同一工步编号同时发给拍摄端与标注端；供应商先交 15 分钟验证视频过审，才签发正式大单。</p>
        </div>
        <div class="pill-tabs teal-on" id="preLevelTabs">
          <button class="${lv === 'L1' ? 'on' : ''}" data-lv="L1">层级 1 · 工步级预标（封箱 A）</button>
          <button class="${lv === 'L2' ? 'on' : ''}" data-lv="L2">层级 2 · 逐手并行预标（贴片 B04）</button>
        </div>
      </div>

      <div class="grid-3" style="margin-bottom:12px">
        ${P.prelabelDualSheets
          .map(
            (s) => `
          <div class="card tight ${s.warn ? '' : 'mint'}" ${s.warn ? 'style="background:#fffaf0;border-color:#f2d18c"' : ''}>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
              <b style="font-size:14.5px;color:${s.warn ? 'var(--amber)' : 'var(--teal)'}">${esc(s.code)} · ${esc(s.name)}</b>
              <span class="badge ${s.warn ? 'amber' : 'green'}">${s.warn ? '拍前拦截' : '同源双单'}</span>
            </div>
            <div style="font-size:12.5px;margin-bottom:5px"><b>发给拍摄端：</b><span class="muted">${esc(s.shootCard)}</span></div>
            <div style="font-size:12.5px;margin-bottom:6px"><b>发给标注端：</b><span class="muted">${esc(s.labelCard)}</span></div>
            <div style="font-size:12px;padding-top:6px;border-top:1px dashed var(--line);color:var(--ink)"><b>要点：</b>${esc(s.insight)}</div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="grid-2">
        <div class="card tight">
          <div class="eyebrow">拍前预标结果示例（与 PRD 第 6 章 §6.3 完全一致）</div>
          ${
            lv === 'L1'
              ? `<h3 style="margin-bottom:8px">常规默认｜工步级预标（胶带封箱前 4 段 · 拍后回填实拍帧）</h3>
                 <table class="std compact">
                   <thead><tr><th>工步编号</th><th>参考区间</th><th>预标工步与对象（中英）</th><th>对应帧号</th></tr></thead>
                   <tbody>
                     <tr><td class="mono"><b>A01</b></td><td class="mono">0 – 4.9s</td><td>拿起胶带切割器并拉出胶带<br><span class="muted" style="font-size:11.5px">Pick up the tape dispenser and pull out the tape</span></td><td class="mono">0–176</td></tr>
                     <tr style="background:var(--mist-soft)"><td class="mono"><b>A02</b></td><td class="mono">4.9 – 18s</td><td>沿纸箱接缝贴胶带并切断<br><span class="muted" style="font-size:11.5px">Apply the tape to the seam of the cardboard box and cut it</span></td><td class="mono">177–648</td></tr>
                     <tr><td class="mono"><b>A03</b></td><td class="mono">18 – 36s</td><td>抚平胶带并贴到纸箱侧面<br><span class="muted" style="font-size:11.5px">Smooth the tape and apply it to the side of the cardboard box</span></td><td class="mono">649–1296</td></tr>
                     <tr><td class="mono"><b>A04</b></td><td class="mono">36 – 52s</td><td>把封好的纸箱移到一旁<br><span class="muted" style="font-size:11.5px">Move the sealed cardboard box aside</span></td><td class="mono">1297–1872</td></tr>
                   </tbody>
                 </table>`
              : `<h3 style="margin-bottom:8px">精细专单｜逐手并行预标（贴片 B04 · 重叠 3.5s 只计 1 次时长）</h3>
                 <table class="std compact">
                   <thead><tr><th>动作 ID</th><th>区间</th><th>手别</th><th>左手动作 / 右手动作</th></tr></thead>
                   <tbody>
                     <tr style="background:var(--mist-soft)"><td class="mono"><b>input.a8</b></td><td class="mono">9–12.5s</td><td><span class="badge green">left</span></td><td><b>左手：</b>在贴片下方托住外壳（Supports the housing beneath the cutout）</td></tr>
                     <tr style="background:var(--mist-soft)"><td class="mono"><b>input.a9</b></td><td class="mono">9–12.5s</td><td><span class="badge blue">right</span></td><td><b>右手：</b>定位贴片并压在外壳上（与 a8 并行重叠 3.5s，只计 1 次时长）</td></tr>
                     <tr><td class="mono"><b>input.a10</b></td><td class="mono">12.5–13.5s</td><td><span class="badge gray">both</span></td><td><b>双手：</b>左转动外壳 / 右转动时引导另一侧边缘</td></tr>
                   </tbody>
                 </table>`
          }
        </div>

        <div class="card tight">
          <div class="eyebrow">工序 ⑤ · 公共任务池与 15 分钟验证门禁（PRD 第 7 章）</div>
          <h3 style="margin-bottom:8px">人 / 场 / 设备 / 任务任一变化必交 15 分钟试拍，通过再放正式单</h3>
          <div style="display:grid;gap:8px">
            ${P.pilotWorkOrders
              .map(
                (w) => `
              <div style="border:1px solid var(--line);border-radius:10px;padding:9px 12px;background:#fff">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px">
                  <b style="font-size:13px"><span class="mono muted">${esc(w.id)}</span> · ${esc(w.supplier)}</b>
                  <span class="badge ${w.tone}">${esc(w.status)}</span>
                </div>
                <div class="muted" style="font-size:12.5px">${esc(w.detail)}</div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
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

  // Page 3.5: Acceptance (Veto Redlines + Multi-Track Effective Duration Timeline synced with real video!)
  function render3_5() {
    const rec = P.acceptanceCases[state.accIdx];
    const rpt = calcEffectiveDuration(rec);
    const totalSec = Math.max(rec.rawDurationSec, 1);

    const timelineHtml = rpt.isPlatformError
      ? `<div class="alert-strip purple" style="margin-top:12px">
          <div>
            <b>平台加工异常已隔离（不进入供方有效时长扣减）：</b>${esc(rec.pipelineErrorMsg)}
          </div>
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
          <div class="eyebrow">第三层 · 我们怎么做 · PRD 实景 ④（对应第 8 章 · 一票否决 + 有效时长计算）</div>
          <h1>生产验收标准：<span>一票否决红线 &amp; 多轨有效时长核算</span></h1>
          <p class="sub">先用红线拦住不能接受的废片，再用「共同交集 − 重叠缺陷并集」精准算清供方结账有效时长；支持按合同选模式 A（允许分段扣减）或模式 B（整条连续不裁切）。</p>
        </div>
        <button class="btn soft sm" onclick="window.__openQ5Modal()">查看光轮 45 项质量核对表 ＋</button>
      </div>

      <div class="grid-2" style="margin-bottom:12px">
        ${P.vetoRules
          .map(
            (g, i) => `
          <div class="card tight" style="border-left:4px solid ${i === 0 ? '#d97706' : '#dc2626'}">
            <h3 style="color:${i === 0 ? 'var(--amber)' : 'var(--red)'};margin-bottom:6px">${esc(g.group)}</h3>
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              ${g.items.map((it) => `<span class="badge ${i === 0 ? 'amber' : 'red'}" style="white-space:normal;border-radius:7px;padding:3px 8px">✗ ${esc(it)}</span>`).join('')}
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

  function bind3_5() {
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

  // Page 3.6: Reuse Asset Library + Ingenieur Skill Library + Project Management & ROI
  function render3_6() {
    const tab = state.hubTab;
    const ing = P.ingenieurSkillData;
    const mon = P.monitoringData;

    let bodyHtml = '';
    if (tab === 'reuse') {
      bodyHtml = `
        <div class="alert-strip green" style="margin-bottom:12px">
          <span><b>资产复用两条铁律（PRD 第 4/9 章）：</b>① 只有<b>客户最终签收通过 + 权属允许复卖</b>的成品才准入 A 级复卖库（拍前预标模板归任务模板库、供方刚交货归待交付暂存池，严禁混卖）；② 独占单、内部 S1 单、同客户已交同源录制系统硬拦截。</span>
        </div>
        <div class="table-wrap">
          <table class="std compact">
            <thead><tr><th>资产号</th><th>样本标题与规格</th><th>所在资产池</th><th>时长与工步</th><th>权属与复用状态</th><th>防线校验说明</th></tr></thead>
            <tbody>
              ${P.reuseAssets
                .map(
                  (a) => `<tr>
                    <td class="mono"><b>${esc(a.id)}</b></td>
                    <td><b>${esc(a.title)}</b><div class="mono muted" style="font-size:11.5px">${esc(a.sku)}</div></td>
                    <td><span class="badge gray">${esc(a.pool)}</span></td>
                    <td class="mono">${esc(a.duration)}</td>
                    <td><span class="badge ${a.tone}">${esc(a.status)}</span></td>
                    <td class="muted" style="font-size:12.5px">${esc(a.rule)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (tab === 'skill') {
      bodyHtml = `
        <div class="grid-3" style="margin-bottom:12px">
          ${ing.mounts
            .map(
              (m) => `
            <div class="card tight mint">
              <div class="eyebrow">${esc(m.id)}</div>
              <h3>${esc(m.title)}</h3>
              <p class="muted" style="margin:0;font-size:13px">${esc(m.desc)}</p>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="grid-2">
          <div class="card tight">
            <div class="eyebrow">Ingenieur 原始技能（Skill）训练样本库（真实入库示范）</div>
            <h3 style="margin-bottom:8px">沉淀「正常执行 + 真实卡滞自然纠偏」，直喂 Ingenieur / S1 原始技能训练</h3>
            <div style="display:grid;gap:9px">
              ${ing.skills
                .map(
                  (s) => `
                <div style="border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:#fff">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px">
                    <b style="font-size:13.5px">${esc(s.title)}</b>
                    <span class="badge blue mono">Ingenieur · ${esc(s.ingCode)}</span>
                  </div>
                  <div class="mono muted" style="font-size:11.5px;margin-bottom:4px">${esc(s.id)} · ${esc(s.modality)}</div>
                  <div class="muted" style="font-size:12.5px">${esc(s.detail)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="card tight">
            <div class="eyebrow">PRD 第 13 章 · V1 → V2 → V3 演进路线</div>
            <h3 style="margin-bottom:8px">按业务里程碑协同演进，不拖垮 V1 进度、不画虚饼</h3>
            <table class="std compact">
              <tbody>
                ${ing.roadmap
                  .map(([stage, desc]) => `<tr><td style="width:28%;font-weight:750;color:var(--teal)">${esc(stage)}</td><td class="muted">${esc(desc)}</td></tr>`)
                  .join('')}
              </tbody>
            </table>
            <div class="callout-bar" style="margin-top:12px;padding:10px 13px">
              <b>核心协同价值：</b>
              <span style="font-size:13px">外部订单帮我们攒钱并沉淀工业通用操作；内部同步用同一套工序编码与纠偏标签把最稀缺的「卡滞恢复」样本灌进 <b>Ingenieur</b> Skill 库，缩短工厂落地调试周期。</span>
            </div>
          </div>
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="grid-4" style="margin-bottom:12px">
          ${mon.kpis
            .map(
              (k) => `
            <div class="card tight">
              <div class="muted" style="font-size:12.5px">${esc(k.label)}</div>
              <div style="font-size:24px;font-weight:850;color:var(--teal);margin:4px 0">${esc(k.value)}</div>
              <div class="muted" style="font-size:12px">${esc(k.sub)}</div>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="grid-2">
          <div class="card tight">
            <div class="eyebrow">PRD 第 10 章 · 按任务「五档完成度」实时进度</div>
            <h3 style="margin-bottom:4px">一眼挑出「差 1–2 条收尾」优先催收 &amp; 「零采」及时换供方</h3>
            <div class="stacked-bar">
              ${mon.fiveTiers.map((t) => `<div style="width:${t.pct}%;background:${t.color}" title="${esc(t.label)} ${t.pct}%">${t.pct}%</div>`).join('')}
            </div>
            <div style="display:grid;gap:5px;font-size:12.5px">
              ${mon.fiveTiers
                .map(
                  (t) => `<div style="display:flex;align-items:center;gap:8px"><span style="width:10px;height:10px;border-radius:3px;background:${t.color};flex-shrink:0"></span><b>${esc(t.label)}（${t.pct}%）</b><span class="muted">${esc(t.note)}</span></div>`
                )
                .join('')}
            </div>
          </div>

          <div class="card tight">
            <div class="eyebrow">真账 ROI 原则与 Bad Case 反哺闭环</div>
            <ul style="margin:4px 0 10px;padding-left:18px;font-size:12.5px;color:var(--ink)">
              ${mon.roiRules.map((r) => `<li style="margin-bottom:5px">${esc(r)}</li>`).join('')}
            </ul>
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
      `;
    }

    return `
      <div class="page-head" style="margin-bottom:12px">
        <div>
          <div class="eyebrow">第三层 · 我们怎么做 · PRD 实景 ⑤（对应第 4/9/10/13 章）</div>
          <h1>历史库复用 · <span>Ingenieur Skill 库</span> · 项目管理与 ROI</h1>
          <p class="sub">签收合格的外部数据沉淀复卖降本，合规与内部纠偏样本沉淀进 <b>Ingenieur</b> Skill 库训练原始技能，后台用真账看板盯进度与 Bad Case 闭环。</p>
        </div>
        <div class="pill-tabs teal-on" id="hubTabs">
          <button class="${tab === 'reuse' ? 'on' : ''}" data-hub="reuse">对外复卖资产库 <i>7 条示范</i></button>
          <button class="${tab === 'skill' ? 'on' : ''}" data-hub="skill">Ingenieur Skill 技能库 <i>3 个挂载点</i></button>
          <button class="${tab === 'monitor' ? 'on' : ''}" data-hub="monitor">项目管理与 ROI 看板</button>
        </div>
      </div>
      ${bodyHtml}
    `;
  }

  function bind3_6() {
    $('hubTabs').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        state.hubTab = b.dataset.hub;
        renderPage();
      };
    });
  }

  // Page A.1: Appendix — All references & links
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
          <p class="sub">本汇报第一层市场证据、第二层高价值交付标准与第三层产品实景所引用的全部一手链接与文档均收录在此。</p>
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
          <div class="eyebrow">${l.code} · ${l.name}</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">
            ${ps
              .map(
                (p) =>
                  `<button class="btn ${PAGES[state.pageIdx].id === p.id ? 'teal' : ''}" onclick="window.__jumpModal('${p.id}')"><span class="mono">${p.id}</span> ${esc(p.title)} <span style="opacity:.7;font-size:12px">(${p.pace})</span></button>`
              )
              .join('')}
          </div>
        </div>
      `;
    }).join('');
    openModal('汇报目录 · 3 层 14 页快速跳转', html);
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

  // Expose tiny handlers for inline buttons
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
    '3.1': [render3_1, null],
    '3.2': [render3_2, bind3_2],
    '3.3': [render3_3, bind3_3],
    '3.4': [render3_4, bind3_4],
    '3.5': [render3_5, bind3_5],
    '3.6': [render3_6, bind3_6],
    'A.1': [renderA_1, null],
  };

  function renderPage() {
    const cur = PAGES[state.pageIdx];
    const [fn, bind] = RENDERERS[cur.id];
    $('stage').innerHTML = fn();
    if (bind) bind();
  }

  // Wire global chrome controls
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

  // Boot from hash
  const initHash = location.hash.replace(/^#/, '');
  const initIdx = PAGES.findIndex((p) => p.id.toLowerCase() === initHash.toLowerCase());
  goToIdx(initIdx >= 0 ? initIdx : 0);
})();
