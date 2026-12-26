'use strict';
const {issues, published_december_days: published, legal} = window.SHOWCASE_DATA;
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"]/g, c =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
const list = (rows, render) => rows.map(render).join('');
const labels = {plan:'减持预披露与计划', agreement:'协议转让进展', judicial:'司法拍卖与执行', market:'市场披露快讯'};
const groups = Object.keys(labels);
const records = i => [i.headline, ...Object.values(i.sections).flat()].filter(Boolean);
const all = issues.flatMap(records);
const owner = new Map(issues.flatMap(i => records(i).map(x => [x,i])));
const samples = ['603119','600052','301390','688799','603719','000818'].map(code => all.find(x => x.code === code)).filter(Boolean);
let issue = issues[0], selected = samples[0] || all[0], group = '';
const pressed = flag => `aria-pressed="${flag}"`;
const day = date => date.substring(8);
const short = date => date.substring(5);
const week = date => '日一二三四五六'[new Date(date).getUTCDay()];
const match = (row, id) => JSON.stringify(Object.values(row)).toLowerCase().includes($(id).value.trim().toLowerCase());
const dateButton = i => `<button data-date="${i.date}" ${pressed(i === issue)}>${short(i.date)}</button>`;
const openButton = (x, text) => `<button class="link" data-open="${all.indexOf(x)}">${text}</button>`;

function calendar() {
  const days = Array.from({length:31}, (_, n) => '2026-12-' + String(n+1).padStart(2,'0'));
  return `<aside class="calendar"><div><small>2026 年 12 月</small><strong>${day(issue.date)}</strong>星期${week(issue.date)}</div>
    <div class="month">${list([...'一二三四五六日'], w => `<b>${w}</b>`)}<span></span>
    ${list(days, date => issues.some(i => i.date === date)
      ? `<button data-date="${date}" aria-label="${date}" ${pressed(issue.date === date)}>${Number(day(date))}</button>`
      : `<span class="${published.includes(date) ? 'published' : ''}">${Number(day(date))}</span>`)}
    </div></aside>`;
}

function metadata(x) {
  const q = owner.get(x).quotes[x.code];
  const mv = q?.total_mv_yuan;
  const amount = mv == null ? '' : (mv / 1e8).toLocaleString('zh-CN', {minimumFractionDigits:1, maximumFractionDigits:2}) + ' 亿元';
  return `<div class="row meta"><b>${esc(x.name)} ${x.code}</b><span>${esc(q?.board)} ${amount}</span><small>${esc(x.notice_date)}</small></div>`;
}

function terms(x, full = false) {
  return `<dl>${list(x.details.filter((_, n) => full || n < 4), d =>
    `<div><dt>${esc(d.label)}</dt><dd>${esc(d.value)} ${full && d.proof_page ? pdf(d.proof_url || x.url, d.proof_page, '第 ' + d.proof_page + ' 页') : ''}</dd></div>`)}</dl>`;
}

function excerpt(e) {
  return `<blockquote>${esc(e.excerpt)}<small>${esc(e.label)} · ${e.page ? '原文第 ' + esc(e.page) + ' 页' : '页码未标注'}</small></blockquote>`;
}

function figures(x) {
  return `<div class="row figures"><span>${esc(x.flow || x.stage_line)}</span><b class="${esc(x.metric_tone)}">${esc(x.metric)} <small>${esc(x.metric_sub)}</small></b></div>`;
}

function card(x, lead = false) {
  return `<article class="${lead ? 'lead' : 'story'}">${metadata(x)}
    <h3>${esc(lead && x.headline ? x.name + '｜' + x.headline : x.title)}</h3>
    ${lead ? `<small>${esc(x.title)}</small>` : ''}${figures(x)}
    <p>${esc(x.summary)}</p>
    <div class="extra"><button class="fold" aria-expanded="false">展开条款与摘录 ＋</button>
      <div class="facts">${terms(x)}${x.evidence.length ? excerpt(x.evidence[0]) : '<small>本条未收录摘录，可打开公告原文核对。</small>'}</div>
    </div>${openButton(x, '查看完整条款与原文核对 ›')}</article>`;
}

function front() {
  const {date, headline, sections, notice_count, edition_summary} = issue;
  $('dates').innerHTML = list(issues, dateButton);
  const frequencies = new Map();
  Object.values(sections).flat().forEach(x => frequencies.set(x.type_label, (frequencies.get(x.type_label) || 0)+1));
  $('front').innerHTML = `<div class="brow"><span>${date} · 星期${week(date)}</span><span>减持计划 · 协议进展 · 司法处置 · 市场快讯</span><span>盘前定稿 · 法定公开披露整理</span></div>
    <div class="mast"><div><h1><em>减持</em>早报</h1><div>A股上市公司股东减持 · 协议转让 · 司法拍卖公开公告日报</div></div>${calendar()}</div>
    <div class="stats"><div>含头条共 <b>${notice_count}</b> 条</div>${list(groups,(g,n) =>
      `<div>${['计划','协议','司法','快讯'][n]} <b>${sections[g].length}</b></div>`)}</div>
    <div class="spread"><div><div class="bar"><h2>头版头条</h2><small>${esc(edition_summary)}</small></div>${headline ? card(headline,true) : '本期未设头条'}</div>
    <aside><h2>本期版面导读</h2>${list(groups,(g,n) => {
      const x = sections[g][0];
      return `<button class="guide" data-group="${g}"><strong><em>0${n+1}</em> ${labels[g]}</strong><small>${sections[g].length} 条</small>
        <span>${x ? esc(x.name + ' · ' + (x.headline || x.type_label)) : '本期无新增预披露计划'}</span></button>`;
    })}<h2>高频看点</h2><div class="row">${list([...frequencies].sort((a,b) => b[1]-a[1]).filter((_,n) => n<4), ([k,v]) => `<span class="tag">${esc(k)} · ${v} 条</span>`)}</div></aside></div>`;
  stream();
}

function stream() {
  $('groups').innerHTML = list(['', ...groups], g => `<button data-group="${g}" ${pressed(group===g)}>${labels[g] || '全部版面'}</button>`);
  const lead = issue.headline;
  let html = lead && (group || $('search').value.trim()) && (!group || group===lead.section_group) && match(lead,'search') ? '<h2>头条</h2>'+card(lead) : '';
  groups.forEach((g,n) => {
    if (group && group !== g) return;
    const rows = issue.sections[g].filter(x => match(x,'search'));
    if (!rows.length && $('search').value.trim()) return;
    html += `<h2 class="section"><em>0${n+1}</em> ${labels[g]} <small>${rows.length} 条</small></h2>`;
    html += list(rows,x => card(x)) || (g === 'plan'
      ? '本期无新增预披露计划，可切换 12-24 / 12-22 / 12-21 期查看预披露样本 <button class="link" data-date="2026-12-22">查看 12-22 期 ›</button>'
      : '本期无新增公告');
  });
  $('stories').innerHTML = html || '<p>本期没有匹配的公告，请换个关键词。</p>';
}

function pdf(url, page, text = '打开巨潮/交易所原文 PDF ↗') {
  if (!url) return '';
  return `<a href="${esc(url)}${page ? '#page='+encodeURIComponent(page) : ''}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;
}

function detail(x) {
  const proofs = [...x.evidence];
  for (const d of x.details) {
    if (d.proof_excerpt && !proofs.some(e => e.excerpt === d.proof_excerpt && e.page === d.proof_page)) {
      proofs.push({label:d.label, excerpt:d.proof_excerpt, page:d.proof_page, url:d.proof_url});
    }
  }
  $('detail').innerHTML = `<div class="bar"><h1>条款拆解</h1><button class="link" data-view="daily">返回 ${short(issue.date)} 早报 ›</button></div>
    <div class="row choices">${list(samples,s => `<button data-open="${all.indexOf(s)}" ${pressed(s===x)}>${esc(s.name)} · ${esc(s.type_label)}</button>`)}</div>
    <small>收录于 ${owner.get(x).date} 期</small><h3>${esc(x.title)}</h3>${metadata(x)}${figures(x)}
    <div class="spread"><div><h2>结构化要素</h2><p>${esc(x.stage_line)}</p>${terms(x,true)}
    <small>页码按已收录的原文标注，未标页码的条款请查阅公告全文。</small><p>${esc(x.note)}</p>
    <h2>关联披露时间线</h2>${list(x.timeline,t => `<p class="event"><b>${esc(t.date)} · ${esc(t.stage)}</b><br>${esc(t.title)}<br>${pdf(t.url)}</p>`) || '暂无关联披露'}</div>
    <aside><h2>法定披露原文摘录</h2>${pdf(x.url)}${list(proofs,e => `<div>${excerpt(e)}${esc(e.date)} ${pdf(e.url || x.url,e.page)}</div>`) || '<p>未收录摘录，请打开公告全文核对。</p>'}</aside></div>`;
}

function rules() {
  const market = $('market').value, result = $('result').value;
  const rows = legal.rules.filter(r => (!market || r.markets.includes(market)) &&
    (!result || (result === '其他口径' ? !['锁六个月','本条不锁'].includes(r.result) : result===r.result)) && match(r,'ruleQuery'));
  $('rules').innerHTML = `<small>匹配 ${rows.length} 条规则</small><div class="rulegrid">${list(rows,r =>
    `<article><div class="bar"><b>${esc(r.markets.join(' · '))}</b><strong class="stamp">${esc(r.result)}</strong></div>
    <h3>${esc(r.title)}</h3><p>${esc(r.analysis)}</p><p class="check"><b>核查证据　</b>${esc(r.evidence)}</p>
    <div class="row">${list(r.refs,ref => `<small class="tag">${esc(ref)}</small>`)}</div></article>`)}</div>`;
}

function documents() {
  const rows = legal.documents.filter(d => (!$('authority').value || $('authority').value===d.authority) && match(d,'docQuery'));
  const keys = ['title','authority','status','version'];
  const titles = ['文件名称','制定机关或披露方','状态','版本'];
  $('docs').innerHTML = `<small>匹配 ${rows.length} 份文件</small><table><thead><tr>${list(titles,t => `<th>${t}</th>`)}</tr></thead>
    <tbody>${list(rows,d => `<tr>${list(keys,(k,n) => `<td data-label="${titles[n]}">${esc(d[k])}</td>`)}</tr>`)}</tbody></table>`;
}

function view(id) {
  $('dates').hidden = id !== 'daily';
  for (const name of ['daily','trades','sellers','buyers','securities','detail','law']) $(name).hidden = name !== id;
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view===id)));
  if (id==='detail') detail(selected);
  window.scrollTo(0,0);
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const data = button.dataset;
  if (data.date) {
    issue = issues.find(i => i.date === data.date);
    selected = issue.headline || Object.values(issue.sections).flat()[0];
    group = $('search').value = '';
    front();
    view('daily');
  } else if (data.open !== undefined) {
    selected = all[Number(data.open)];
    view('detail');
  } else if (data.view) view(data.view);
  else if (data.group !== undefined) {
    group = data.group;
    if (button.classList.contains('guide')) $('search').value = '';
    stream();
    $('stream').scrollIntoView();
  } else if (button.classList.contains('fold')) {
    const expanded = button.parentElement.classList.toggle('expanded');
    button.setAttribute('aria-expanded', String(expanded));
    button.textContent = expanded ? '收起条款与摘录 －' : '展开条款与摘录 ＋';
  } else if (button.id==='theme') {
    const dark = document.documentElement.dataset.theme !== 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    button.textContent = dark ? '浅色' : '深色';
  }
});
$('checked').textContent = '资料核对日 · ' + legal.checked;
$('authority').innerHTML = '<option value="">全部制定机关及披露方</option>' +
  list([...new Set(legal.documents.map(d => d.authority))], a => `<option>${esc(a)}</option>`);
$('search').oninput = stream;
for (const id of ['market','result','ruleQuery']) $(id).oninput = rules;
for (const id of ['authority','docQuery']) $(id).oninput = documents;
front();
rules();
documents();
view('daily');

// Shared number formats and responsive tables for the public snapshots.
const {trades, sellers, buyers, securities} = window.SHOWCASE_DATA;
const fmt = (v, digits=0, unit='', divisor=1) => v == null ? '—' :
  (v/divisor).toLocaleString('zh-CN',{minimumFractionDigits:digits,maximumFractionDigits:digits}) + unit;
const wan = v => fmt(v,2,' 万元',1e4);
const shares = v => fmt(v,2,' 万股',1e4);
const yi = v => fmt(v,2,' 亿元',1e8);
const money = v => v >= 1e8 ? yi(v) : wan(v);
const pct = v => fmt(v,2,'%');
const signed = v => `<b class="${v>0?'urgent':v<0?'green':''}">${v>0?'+':''}${pct(v)}</b>`;
const stock = x => `<b>${esc(x.name)}</b><br>${esc(x.code)}`;
const tag = text => `<span class="tag">${esc(text)}</span>`;
const summaryBar = entries => `<div class="totals">${list(entries,([name,value,sub]) =>
  `<div>${name}<strong>${value}</strong>${sub ? `<small>${sub}</small>` : ''}</div>`)}</div>`;

function directory(id, items, keys, headers, cells, note='') {
  const query = $(id+'Query').value.trim().toLowerCase();
  const board = $(id+'Board')?.value;
  const rows = items.filter(x => (!board || board===x.board) &&
    keys.some(k => String(x[k] ?? '').toLowerCase().includes(query)));
  $(id+'Rows').innerHTML = `<p class="caption">样本中匹配 ${rows.length} 条 · ${note}</p>` +
    (rows.length ? `<table><thead><tr>${list(headers,h=>`<th>${h}</th>`)}</tr></thead><tbody>
    ${list(rows,x=>`<tr>${list(cells(x),(v,n)=>`<td data-label="${headers[n]}">${v}</td>`)}</tr>`)}
    </tbody></table>` : '<p>当前样本没有匹配记录，请调整筛选条件。</p>');
}

function boardOptions(id, items) {
  const select = $(id+'Board');
  const previous = select.value;
  select.innerHTML = '<option value="">全部板块</option>' +
    list([...new Set(items.map(x=>x.board))],v=>`<option>${esc(v)}</option>`);
  if (items.some(x=>x.board===previous)) select.value = previous;
}

const series = trades.trend_30d;
const peak = Math.max(...series.map(x=>x.combined_amount_yuan));
function drawTrend(index) {
  const d = series[index];
  $('trend').innerHTML = `<div class="bar"><h2>近 30 个交易日成交规模</h2><small>点选柱形查看当日成交</small></div>
    <div class="readout"><strong>${d.day}　合计 ${money(d.combined_amount_yuan)}</strong>
    <span>大宗 ${money(d.block_amount_yuan)} · ${d.block_stock_count} 家</span>
    <span>盘后 ${money(d.afterhours_amount_yuan)} · ${d.afterhours_stock_count} 家</span></div>
    <div class="columns">${list(series,(x,i)=>{
      const block = x.block_amount_yuan / peak * 100;
      const after = x.afterhours_amount_yuan / peak * 100;
      return `<button data-day="${i}" ${pressed(index===i)} aria-label="${x.day} 成交 ${money(x.combined_amount_yuan)}">
        <svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true">
          <rect width="10" y="${100-block}" height="${block}"/>
          <rect width="10" y="${100-block-after}" height="${after}"/>
        </svg></button>`;
    })}</div><div class="axis">${list([0,5,10,15,20,25,29],i=>`<span>${short(series[i].day)}</span>`)}</div>`;
  $('trend').querySelectorAll('button').forEach((el,i)=>el.onclick=()=> {
    drawTrend(i);
    $('trend').querySelector('[aria-pressed=true]').focus({preventScroll:true});
  });
}

const metrics = trades.metrics;
$('tradesIntro').innerHTML = `<small>交易日 ${trades.date} · 已剔除同营业部对倒成交</small>` + summaryBar([
  ['有效大宗总额',yi(metrics.block_amount_yuan),`${metrics.block_count} 笔 · ${metrics.block_stock_count} 股`],
  ['盘后定价总额',fmt(metrics.afterhours_amount_yuan,0,' 万元',1e4),metrics.afterhours_stock_count+' 股'],
  ['大宗平均折溢价',signed(metrics.avg_discount_pct)],['近 60 日规模分位',fmt(metrics.percentile_60d,1,'%')],
  ['剔除同席位对倒',yi(metrics.excluded_wash_amount_yuan),metrics.excluded_wash_count+' 笔']
]);
drawTrend(series.length-1);

function tradeRows(kind) {
  const block = kind==='block';
  directory('trades',trades[kind+'_items'],['code','name','buyer_seat','seller_seat'],
    ['证券','成交价',...(block?['较收盘折溢价']:[]),'成交股数','成交金额',...(block?['买方营业部','卖方营业部']:['占市值比例'])],
    x=>[stock(x),fmt(x.price,2,' 元'),...(block?[signed(x.discount_pct)]:[]),shares(x.shares),wan(x.amount_yuan),
      ...(block?[esc(x.buyer_seat),esc(x.seller_seat)]:[pct(x.mv_pct)])],
    block ? `明细原表共 ${trades.block_total} 笔，与有效大宗统计口径有差异。缺少收盘价时不计算折溢价。` :
      '原表含主板证券，按公开快照列示。');
}

const pool = sellers.summary;
$('sellersIntro').innerHTML = summaryBar([
  ['在途预披露计划',fmt(pool.active_plans)+' 项'],['近期限售解禁预告',fmt(pool.upcoming_unlocks)+' 项'],
  ['30 日内届满窗口',fmt(pool.expiring_30d)+' 项'],['创投基金备案',fmt(pool.vc_filed)+' 项']
]);
let source = '';
function sources() {
  let offset = 0;
  $('sources').innerHTML = `<h2>在途计划股份来源</h2>
    <svg viewBox="0 0 ${pool.active_plans} 10" preserveAspectRatio="none" aria-hidden="true">${list(sellers.source_distribution,(x,i)=>{
      const start = offset;
      offset += x.count;
      return `<rect class="tone${i}" x="${start}" width="${x.count}" height="10"/>`;
    })}</svg><div class="row choices"><button data-source="" ${pressed(!source)}>全部来源</button>${list(sellers.source_distribution,(x,i)=>
      `<button data-source="${esc(x.key)}" ${pressed(source===x.key)}><i class="tone${i}"></i>${esc(x.label)} ${x.count}</button>`)}</div>`;
  $('sources').querySelectorAll('button').forEach(el=>el.onclick=()=>{
    source=el.dataset.source;
    sources();
    sellerRows('active');
  });
}

function windowCell(x) {
  const duration=(Date.parse(x.end)-Date.parse(x.start))/86400000;
  const bar=duration>0 && x.days_to_end!=null ? `<progress max="${duration}" value="${Math.min(duration,Math.max(0,duration-x.days_to_end))}"></progress>` : '';
  return `${esc(x.start)} 至 ${esc(x.end)}${bar}剩余 ${fmt(x.days_to_end)} 天`;
}

function sellerRows(tab) {
  const active = tab==='active';
  $('sources').hidden = !active;
  const rows = sellers[tab+'_items'].filter(x=>!active || !source || x.share_source_group===source);
  directory('sellers',rows,['code','name','party'],
    ['证券与市值',active?'减持主体':'限售股东','股份来源与规则',active?'计划上限':'解禁股数',active?'实施窗口':'上市流通日',active?'推算剩余上限':'参考解禁市值','公告原文'],
    x=>{
      const capPct = x.total_mv_yuan && x.close && x.plan_cap_shares!=null ? x.plan_cap_shares*x.close/x.total_mv_yuan*100 : null;
      const value = x.close!=null && x.plan_cap_shares!=null ? x.close*x.plan_cap_shares : null;
      return [stock(x)+'<br>'+esc(x.board)+'<br>'+yi(x.total_mv_yuan),esc(x.party),
        esc(x.share_source_label)+'<br>'+tag(x.lockup_rule_tag)+(x.amac_url?'<br>'+pdf(x.amac_url,null,'中基协公示 ↗'):''),
        shares(x.plan_cap_shares)+'<br>'+pct(active?capPct:x.share_ratio_pct),
        active?windowCell(x):esc(x.unlock_date)+'<br>距今 '+fmt(x.days_to_unlock)+' 天',
        active?[shares(x.remaining_shares),wan(x.remaining_amount_yuan),pct(x.remaining_pct)].join('<br>'):money(value),
        pdf(x.notice_url,null,active?'预披露 PDF ↗':'公告 PDF ↗') || '—'];
    },active?'天数以快照日为准。计划上限占比按股数、收盘价与总市值推算，剩余额度按原表列示。':'距今天数按快照日计算，参考市值按快照收盘价折算。');
}
function buyerRows(method) {
  const rows=buyers.by_method[method];
  const top=[...rows].sort((a,b)=>b.total_amount_yuan-a.total_amount_yuan).filter((_,i)=>i<5);
  $('ranking').innerHTML=`<h2>${esc(method)} · 累计公开投入前五</h2>
    ${list(top,x=>`<div class="rank"><b>${esc(x.name)}</b><small>${fmt(x.case_count)} 笔</small>
      <progress max="${top[0].total_amount_yuan}" value="${x.total_amount_yuan}"></progress><strong>${yi(x.total_amount_yuan)}</strong></div>`)}
    ${method==='定向增发'?'<p class="caption">财通基金单笔最高金额异常，累计金额、均额和排名均受影响。此处保留快照原值，金额待核。</p>':''}`;
  directory('buyers',rows,['name','latest_code','latest_name','industries'],
    ['机构或管理人','参与笔数','累计公开金额','单笔均额与最高额','参考浮盈亏','最近参与','覆盖行业'],
    x=>[esc(x.name)+'<br>'+tag(x.identity_status),fmt(x.case_count)+' 笔',money(x.total_amount_yuan),
      '平均 '+money(x.avg_ticket_yuan)+'<br>最高 '+money(x.max_ticket_yuan),
      signed(x.est_pnl_pct)+'<br>计入 '+fmt(x.pnl_priced_cases)+' 笔',
      esc(x.last_date)+'<br>'+esc(x.latest_name)+' '+esc(x.latest_code),list(x.industries,tag)],
    '浮盈亏按公开获配价与快照最新收盘价估算。榜单按当前方式的全部样本排序。');
}

const marketStats=securities.summary;
$('securitiesIntro').innerHTML=summaryBar([
  ['收录证券',fmt(marketStats.total)+' 家'],['有在途计划',fmt(marketStats.active_plan)+' 家'],
  ['近期有解禁',fmt(marketStats.unlock)+' 家'],['近 90 日大宗活跃',fmt(marketStats.block_active)+' 家'],
  ['涉定增记录',fmt(marketStats.placement)+' 家'],['涉创投股东',fmt(marketStats.vc_pe)+' 家']
]);
function securityRows() {
  directory('securities',securities.items,['code','name','industry'],
    ['证券','板块与行业','收盘与总市值','披露股东','活跃记录','近 90 日大宗'],
    x=>[stock(x),esc(x.board)+'<br>'+esc(x.industry),fmt(x.close,2,' 元')+'<br>'+yi(x.total_mv_yuan),
      fmt(x.disclosed_holders)+' 户',list(['在途 '+x.active_plan_count+' 户','解禁 '+x.unlock_count,'定增 '+x.placement_count,'创投 '+x.vc_pe_count],tag),
      fmt(x.block_90d_count)+' 天<br>'+esc(x.last_block_date || '—')],'仅列示活跃代表证券，统计条覆盖全市场。');
}

function connect(id,key,render) {
  const buttons=[...$(id).querySelectorAll('.choices > button')].filter(el=>el.dataset[key]);
  let current;
  function update(){ render(current); }
  function choose(button) {
    current=button.dataset[key];
    buttons.forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
    if(id==='sellers') boardOptions(id,sellers[current+'_items']);
    update();
  }
  for(const button of buttons) {
    if(id==='buyers') button.textContent+=' · '+fmt(buyers.method_counts[button.dataset[key]])+' 家';
    button.onclick=()=>choose(button);
  }
  $(id+'Query').oninput=update;
  const board=$(id+'Board');
  if(board) board.onchange=update;
  if(buttons.length) choose(buttons[0]);
  else update();
}
sources();
boardOptions('securities',securities.items);
connect('trades','tradeKind',tradeRows);
connect('sellers','sellerTab',sellerRows);
connect('buyers','buyerMethod',buyerRows);
connect('securities','',securityRows);
