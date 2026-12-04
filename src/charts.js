// 图表封装：基于 ECharts（本地引入，离线时由 Service Worker 缓存）
// 所有函数都做降级：图表库未加载时显示占位提示，不报错。
// 颜色一律从 CSS 令牌读取 —— 深色主题切换后重绘即可，不在 JS 里写死色值。
import { escapeHtml } from './util.js';

function ensureChart(el) {
  if (typeof echarts === 'undefined') {
    el.innerHTML = '<div class="chart-empty">图表库未加载（需联网一次）</div>';
    return null;
  }
  return echarts.getInstanceByDom(el) || echarts.init(el);
}

function css(name, fallback) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function palette() {
  return {
    card: css('--card', '#ffffff'),
    line: css('--line', '#eceef2'),
    text: css('--text', '#1f2329'),
    text2: css('--text-2', '#8a8f99'),
    text3: css('--text-3', '#b6bcc6'),
    brand: css('--brand', '#003058'),
    accent: css('--accent', '#19bcc3'),
  };
}

function fmtYuan(v) {
  return '¥' + Number(v).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function tooltipStyle(c) {
  return {
    backgroundColor: c.card,
    borderColor: c.line,
    borderWidth: 1,
    textStyle: { color: c.text, fontSize: 12 },
    extraCssText: 'border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.12);',
  };
}

// 分类占比环形图。items: [{ name, value(分), color }]
export function renderCategoryPie(el, items) {
  const chart = ensureChart(el);
  if (!chart) return;
  const c = palette();
  const data = items.map((i) => ({
    name: i.name,
    value: +(i.value / 100).toFixed(2),
    itemStyle: { color: i.color },
  }));
  chart.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      ...tooltipStyle(c),
      trigger: 'item',
      formatter: (p) => `${escapeHtml(p.name)}<br/>${fmtYuan(p.value)}（${p.percent}%）`,
    },
    legend: {
      bottom: 0,
      type: 'scroll',
      textStyle: { fontSize: 11, color: c.text2 },
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 12,
    },
    series: [
      {
        type: 'pie',
        radius: ['42%', '68%'],
        center: ['50%', '44%'],
        itemStyle: { borderRadius: 6, borderColor: c.card, borderWidth: 2 },
        label: { show: false },
        emphasis: { scale: true, scaleSize: 4 },
        data,
      },
    ],
  });
}

// 趋势柱状图。labels: string[], values: number[]（分）
export function renderTrend(el, labels, values, color) {
  const chart = ensureChart(el);
  if (!chart) return;
  const c = palette();
  const yuan = values.map((v) => +(v / 100).toFixed(2));
  chart.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      ...tooltipStyle(c),
      trigger: 'axis',
      valueFormatter: (v) => fmtYuan(v),
      axisPointer: { lineStyle: { color: c.line } },
    },
    grid: { left: 8, right: 8, top: 16, bottom: 4, containLabel: true },
    xAxis: {
      type: 'category',
      data: labels,
      axisLabel: { fontSize: 10, color: c.text3 },
      axisLine: { lineStyle: { color: c.line } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { fontSize: 10, color: c.text3, formatter: (v) => v },
      splitLine: { lineStyle: { color: c.line } },
    },
    series: [
      {
        type: 'bar',
        data: yuan,
        itemStyle: { color: color || c.brand, borderRadius: [4, 4, 0, 0] },
        emphasis: { itemStyle: { color: c.accent } },
        barMaxWidth: 22,
      },
    ],
  });
}
