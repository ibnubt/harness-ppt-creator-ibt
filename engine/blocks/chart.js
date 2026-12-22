module.exports = {
  about: 'Grafik asli PowerPoint (klik kanan > Edit Data): batang atau garis',
  fields: { kind: '"bar" (bawaan) | "line"', categories: '[label]', series: '[[nama, [nilai]]], paling banyak 3', unit: 'satuan, ditulis di kiri atas', decimals: 'angka di belakang koma (bawaan 0)' },
  prefer: () => 5.2,
  async draw(kit, s, b, x, y, w, h) {
    const { pal, pres } = kit, ser = kit.clip(b.series, 3, 'seri'), [sz] = kit.type.chart, line = b.kind === 'line';
    if (b.unit) kit.text(s, b.unit, x, y, w * 0.5, 0.24, { type: 'chart', c: pal.muted, one: true });
    const top = b.unit ? 0.26 : 0, axis = { fontFace: kit.fonts.regular, fontSize: sz };
    s.addChart(line ? pres.charts.LINE : pres.charts.BAR, ser.map(([name, values]) => ({ name, labels: b.categories, values })), {
      x, y: y + top, w, h: h - top, chartColors: [pal.blue, pal.accent2, '9AA9BE'].slice(0, ser.length), barGapWidthPct: 60, lineSize: 3, lineDataSymbolSize: 8,
      catAxisLabelFontFace: axis.fontFace, catAxisLabelFontSize: sz, catAxisLabelColor: pal.body, catGridLine: { style: 'none' },
      valAxisHidden: true, valAxisMinVal: 0, valGridLine: { style: 'none' },
      showValue: true, dataLabelPosition: line ? 't' : 'outEnd', dataLabelFontFace: axis.fontFace, dataLabelFontSize: sz, dataLabelFontBold: true, dataLabelColor: pal.navy,
      dataLabelFormatCode: b.decimals ? '#,##0.' + '0'.repeat(b.decimals) : '#,##0',
      showLegend: ser.length > 1, legendPos: 't', legendFontFace: axis.fontFace, legendFontSize: sz, legendColor: pal.body,
    });
    kit.texts.push(...(b.categories || []), ...ser.map(v => v[0]));
  },
};
