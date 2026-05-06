/**
 * Charts Module - Chart.js Configuration
 */
const Charts = {
  instances: {},

  /** Destroy existing chart before re-creating */
  destroy(id) {
    if (this.instances[id]) {
      this.instances[id].destroy();
      delete this.instances[id];
    }
  },

  /** Default dark-theme options */
  defaultOptions() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 }, padding: 16 },
        },
        tooltip: {
          backgroundColor: 'rgba(18, 18, 42, 0.95)',
          titleColor: '#e2e8f0',
          bodyColor: '#94a3b8',
          borderColor: 'rgba(255,255,255,0.08)',
          borderWidth: 1,
          cornerRadius: 8,
          padding: 12,
          titleFont: { family: 'Inter', weight: '600' },
          bodyFont: { family: 'Inter' },
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${Utils.formatCurrency(ctx.parsed || ctx.parsed.y || ctx.raw)}`,
          },
        },
      },
    };
  },

  /** Render category doughnut chart */
  renderCategoryChart(canvasId, breakdown) {
    this.destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx || !breakdown || breakdown.length === 0) return;

    const data = breakdown.filter(b => b.amount > 0);
    if (data.length === 0) return;

    this.instances[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: data.map(d => d.category),
        datasets: [{
          data: data.map(d => d.amount),
          backgroundColor: data.map(d => d.color || '#7c3aed'),
          borderColor: 'rgba(10, 10, 26, 0.8)',
          borderWidth: 3,
          hoverOffset: 8,
        }],
      },
      options: {
        ...this.defaultOptions(),
        cutout: '65%',
        plugins: {
          ...this.defaultOptions().plugins,
          tooltip: {
            ...this.defaultOptions().plugins.tooltip,
            callbacks: {
              label: (ctx) => ` ${ctx.label}: ${Utils.formatCurrency(ctx.raw)}`,
            },
          },
        },
      },
    });
  },

  /** Render budget comparison horizontal bar chart */
  renderComparisonChart(canvasId, comparison) {
    this.destroy(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx || !comparison || comparison.length === 0) return;

    const data = comparison.filter(c => c.budget > 0 || c.spent > 0);
    if (data.length === 0) return;

    this.instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.map(d => d.category),
        datasets: [
          {
            label: 'Orçado',
            data: data.map(d => d.budget),
            backgroundColor: 'rgba(124, 58, 237, 0.3)',
            borderColor: '#7c3aed',
            borderWidth: 1,
            borderRadius: 4,
          },
          {
            label: 'Realizado',
            data: data.map(d => d.spent),
            backgroundColor: data.map(d => d.exceeded ? 'rgba(239, 68, 68, 0.4)' : 'rgba(6, 182, 212, 0.4)'),
            borderColor: data.map(d => d.exceeded ? '#ef4444' : '#06b6d4'),
            borderWidth: 1,
            borderRadius: 4,
          },
        ],
      },
      options: {
        ...this.defaultOptions(),
        indexAxis: 'y',
        scales: {
          x: {
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: { color: '#64748b', font: { family: 'Inter', size: 11 }, callback: (v) => Utils.formatCurrency(v) },
          },
          y: {
            grid: { display: false },
            ticks: { color: '#94a3b8', font: { family: 'Inter', size: 12 } },
          },
        },
        plugins: {
          ...this.defaultOptions().plugins,
          tooltip: {
            ...this.defaultOptions().plugins.tooltip,
            callbacks: {
              label: (ctx) => ` ${ctx.dataset.label}: ${Utils.formatCurrency(ctx.raw)}`,
            },
          },
        },
      },
    });
  },
};
