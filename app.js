(() => {
  const state = {
    data: null,
    category: 'all',
    query: '',
    openIds: new Set(),
    allExpanded: false,
  };

  const els = {
    brandName: document.getElementById('brand-name'),
    brandHandle: document.getElementById('brand-handle'),
    xProfileLink: document.getElementById('x-profile-link'),
    pageTitle: document.getElementById('page-title'),
    pageSubtitle: document.getElementById('page-subtitle'),
    metaCount: document.getElementById('meta-count'),
    metaUpdated: document.getElementById('meta-updated'),
    pinnedBanner: document.getElementById('pinned-banner'),
    pinnedPostLink: document.getElementById('pinned-post-link'),
    searchInput: document.getElementById('search-input'),
    searchKbd: document.getElementById('search-kbd'),
    searchClear: document.getElementById('search-clear'),
    categoryTabs: document.getElementById('category-tabs'),
    toggleAllBtn: document.getElementById('toggle-all-btn'),
    resultBar: document.getElementById('result-bar'),
    faqList: document.getElementById('faq-list'),
    footerAuthorLink: document.getElementById('footer-author-link'),
    footerRepoLink: document.getElementById('footer-repo-link'),
    themeToggle: document.getElementById('theme-toggle'),
    themeIcon: document.getElementById('theme-icon'),
    toast: document.getElementById('toast'),
  };

  let toastTimer = null;

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('visible');
    }, 2200);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlightText(text, rawQuery) {
    const safe = escapeHtml(text);
    const terms = rawQuery
      .trim()
      .split(/\s+/)
      .filter((t) => t.length > 0)
      .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!terms.length) return safe;
    const regex = new RegExp(`(${terms.join('|')})`, 'gi');
    return safe.replace(regex, '<mark>$1</mark>');
  }

  function updateThemeIcon() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    els.themeIcon.innerHTML = isDark
      ? '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path>'
      : '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>';
  }

  function initTheme() {
    updateThemeIcon();
    els.themeToggle.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      if (next === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
      try {
        localStorage.setItem('gpt-faq-theme', next);
      } catch (e) {}
      updateThemeIcon();
    });
  }

  function getCategoryLabel(categoryId) {
    const found = state.data.categories.find((c) => c.id === categoryId);
    return found ? found.label : categoryId;
  }

  function matchesQuery(item, rawQuery) {
    const q = rawQuery.trim().toLowerCase();
    if (!q) return true;
    const terms = q.split(/\s+/).filter(Boolean);
    const haystack = [
      item.title,
      item.summary,
      ...(item.steps || []),
      item.code ? `${item.code.label || ''} ${item.code.content || ''}` : '',
      ...(item.notes || []),
      ...(item.tags || []),
      getCategoryLabel(item.category),
      item.badge || '',
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  }

  function getFilteredItems() {
    if (!state.data) return [];
    return state.data.items.filter((item) => {
      const catOk = state.category === 'all' || item.category === state.category;
      return catOk && matchesQuery(item, state.query);
    });
  }

  function renderMeta() {
    const { meta, items } = state.data;
    document.title = `${meta.title} · ${meta.authorHandle}`;
    els.brandName.textContent = meta.authorName;
    els.brandHandle.textContent = meta.authorHandle;
    els.xProfileLink.href = meta.authorUrl;
    els.pageTitle.textContent = meta.title;
    els.pageSubtitle.textContent = meta.subtitle;
    els.metaCount.textContent = `收录 ${items.length} 条问题`;
    els.metaUpdated.textContent = `最近更新：${meta.lastUpdated}`;
    els.footerAuthorLink.href = meta.authorUrl;
    els.footerAuthorLink.textContent = meta.authorHandle;
    if (meta.repoUrl) {
      els.footerRepoLink.href = meta.repoUrl;
    }
    if (meta.pinnedPostUrl) {
      els.pinnedPostLink.href = meta.pinnedPostUrl;
      els.pinnedBanner.hidden = false;
    } else {
      els.pinnedBanner.hidden = true;
    }
  }

  function renderCategoryTabs() {
    const { categories, items } = state.data;
    const counts = { all: 0 };
    categories.forEach((c) => {
      counts[c.id] = 0;
    });

    items.forEach((item) => {
      if (matchesQuery(item, state.query)) {
        counts.all += 1;
        counts[item.category] = (counts[item.category] || 0) + 1;
      }
    });

    const tabs = [{ id: 'all', label: '全部' }, ...categories];
    els.categoryTabs.innerHTML = tabs
      .map((tab) => {
        const active = state.category === tab.id;
        return `
          <button
            type="button"
            class="tab-btn"
            data-category="${escapeHtml(tab.id)}"
            aria-pressed="${active ? 'true' : 'false'}"
          >
            <span>${escapeHtml(tab.label)}</span>
            <span class="tab-count">${counts[tab.id] || 0}</span>
          </button>
        `;
      })
      .join('');
  }

  function updateToggleAllLabel(filtered) {
    if (!filtered.length) {
      els.toggleAllBtn.style.visibility = 'hidden';
      return;
    }
    els.toggleAllBtn.style.visibility = 'visible';
    const allOpen = filtered.every((item) => state.openIds.has(item.id));
    state.allExpanded = allOpen;
    els.toggleAllBtn.textContent = allOpen ? '收起全部' : '展开全部';
  }

  function renderList() {
    const filtered = getFilteredItems();
    const total = state.data.items.length;

    if (total === 0) {
      els.resultBar.textContent = '';
      els.toggleAllBtn.style.visibility = 'hidden';
      els.faqList.innerHTML = `
        <div class="empty-state">
          <h3>内容持续收录中</h3>
          <p>首批 GPT 使用问题正在整理上线，欢迎先收藏本页或关注 @SiliconGooseX 置顶帖。</p>
        </div>
      `;
      return;
    }

    if (state.query.trim() || state.category !== 'all') {
      els.resultBar.textContent = `显示 ${filtered.length} / ${total} 条结果`;
    } else {
      els.resultBar.textContent = `点击任意条目展开详细步骤与避坑说明`;
    }

    updateToggleAllLabel(filtered);

    if (!filtered.length) {
      els.faqList.innerHTML = `
        <div class="empty-state">
          <h3>没有找到匹配的问题</h3>
          <p>可以换个关键词试试，或清空筛选查看全部收录条目。</p>
          <button type="button" class="reset-btn" id="reset-filters-btn">重置搜索与筛选</button>
        </div>
      `;
      const resetBtn = document.getElementById('reset-filters-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.category = 'all';
          state.query = '';
          els.searchInput.value = '';
          syncSearchDecorations();
          renderCategoryTabs();
          renderList();
        });
      }
      return;
    }

    els.faqList.innerHTML = filtered
      .map((item) => {
        const isOpen = state.openIds.has(item.id);
        const catLabel = getCategoryLabel(item.category);
        const badgeHtml = item.badge
          ? `<span class="badge-label">${escapeHtml(item.badge)}</span>`
          : '';
        const stepsHtml = (item.steps || [])
          .map((step) => `<li>${highlightText(step, state.query)}</li>`)
          .join('');
        const codeHtml =
          item.code && item.code.content
            ? `
              <div class="code-box">
                <div class="code-header">
                  <span>${escapeHtml(item.code.label || item.code.lang || '配置片段')}</span>
                  <button type="button" class="code-copy-btn" data-copy-code="${escapeHtml(item.id)}">复制配置</button>
                </div>
                <pre class="code-pre"><code>${highlightText(item.code.content, state.query)}</code></pre>
              </div>
            `
            : '';
        const imageHtml =
          item.image && item.image.src
            ? `
              <figure class="faq-figure">
                <a href="${escapeHtml(item.image.src)}" target="_blank" rel="noopener noreferrer" title="点击查看大图">
                  <img src="${escapeHtml(item.image.src)}" alt="${escapeHtml(item.image.alt || item.title)}" loading="lazy" />
                </a>
                ${item.image.caption ? `<figcaption class="faq-figcaption">${escapeHtml(item.image.caption)}</figcaption>` : ''}
              </figure>
            `
            : '';
        const notesHtml =
          item.notes && item.notes.length
            ? `
              <div class="notes-box">
                <div class="section-heading">容易踩的坑</div>
                <ul class="notes-list">
                  ${item.notes.map((n) => `<li>${highlightText(n, state.query)}</li>`).join('')}
                </ul>
              </div>
            `
            : '';
        const tagsHtml = (item.tags || [])
          .map(
            (tag) =>
              `<button type="button" class="tag-chip" data-tag="${escapeHtml(tag)}">#${escapeHtml(tag)}</button>`
          )
          .join('');
        const xLinkHtml = item.xUrl
          ? `<a class="action-btn" href="${escapeHtml(item.xUrl)}" target="_blank" rel="noopener noreferrer">X 讨论楼</a>`
          : '';
        const sourceHtml = item.sourceUrl
          ? `<a class="action-btn" href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(item.sourceLabel || item.sourceBtnLabel || '查看链接')}">${escapeHtml(item.sourceBtnLabel || '官方文档')} ↗</a>`
          : '';

        return `
          <article class="faq-card ${isOpen ? 'is-open' : ''}" id="${escapeHtml(item.id)}" data-id="${escapeHtml(item.id)}">
            <button
              type="button"
              class="faq-trigger"
              aria-expanded="${isOpen ? 'true' : 'false'}"
              aria-controls="panel-${escapeHtml(item.id)}"
            >
              <div class="faq-head">
                <div class="faq-eyebrow">
                  <span class="cat-label">${escapeHtml(catLabel)}</span>
                  ${badgeHtml}
                  <span class="date-label">更新于 ${escapeHtml(item.updatedAt)}</span>
                </div>
                <h2 class="faq-title">${highlightText(item.title, state.query)}</h2>
                <p class="faq-summary">${highlightText(item.summary, state.query)}</p>
              </div>
              <span class="faq-chevron" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m6 9 6 6 6-6"></path>
                </svg>
              </span>
            </button>

            <div class="faq-body-wrap" id="panel-${escapeHtml(item.id)}">
              <div class="faq-body-inner">
                <div class="faq-body">
                  <div class="section-block">
                    <div class="section-heading">排查与操作</div>
                    <ol class="steps-list">${stepsHtml}</ol>
                  </div>
                  ${codeHtml}
                  ${imageHtml}
                  ${notesHtml}
                  <div class="faq-footer">
                    <div class="tag-list">${tagsHtml}</div>
                    <div class="card-actions">
                      <button type="button" class="action-btn copy-link-btn" data-copy-id="${escapeHtml(item.id)}">复制本条链接</button>
                      ${xLinkHtml}
                      ${sourceHtml}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function syncSearchDecorations() {
    const hasText = els.searchInput.value.trim().length > 0;
    els.searchClear.classList.toggle('visible', hasText);
    els.searchKbd.style.display = hasText ? 'none' : '';
  }

  function openHashTarget(shouldScroll) {
    const hash = decodeURIComponent(window.location.hash.replace(/^#/, ''));
    if (!hash || !state.data) return;
    const exists = state.data.items.some((item) => item.id === hash);
    if (!exists) return;

    state.category = 'all';
    state.query = '';
    els.searchInput.value = '';
    syncSearchDecorations();
    state.openIds.add(hash);
    renderCategoryTabs();
    renderList();

    requestAnimationFrame(() => {
      const card = document.getElementById(hash);
      if (card) {
        if (shouldScroll) {
          card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        card.classList.remove('is-highlighted');
        void card.offsetWidth;
        card.classList.add('is-highlighted');
      }
    });
  }

  function copyAnchorLink(id) {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => showToast('已复制该条目的直达链接'))
        .catch(() => fallbackCopy(url));
    } else {
      fallbackCopy(url);
    }
  }

  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      showToast('已复制该条目的直达链接');
    } catch (e) {
      showToast('复制失败，请手动复制地址栏链接');
    }
    document.body.removeChild(textarea);
  }

  function bindEvents() {
    els.searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      syncSearchDecorations();
      renderCategoryTabs();
      renderList();
    });

    els.searchClear.addEventListener('click', () => {
      state.query = '';
      els.searchInput.value = '';
      syncSearchDecorations();
      renderCategoryTabs();
      renderList();
      els.searchInput.focus();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement !== els.searchInput && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        els.searchInput.focus();
      } else if (e.key === 'Escape' && document.activeElement === els.searchInput) {
        els.searchInput.blur();
      }
    });

    els.categoryTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.tab-btn');
      if (!btn) return;
      state.category = btn.dataset.category;
      renderCategoryTabs();
      renderList();
    });

    els.toggleAllBtn.addEventListener('click', () => {
      const filtered = getFilteredItems();
      if (state.allExpanded) {
        filtered.forEach((item) => state.openIds.delete(item.id));
      } else {
        filtered.forEach((item) => state.openIds.add(item.id));
      }
      renderList();
    });

    els.faqList.addEventListener('click', (e) => {
      const copyCodeBtn = e.target.closest('.code-copy-btn');
      if (copyCodeBtn) {
        const target = state.data.items.find((i) => i.id === copyCodeBtn.dataset.copyCode);
        if (target && target.code && target.code.content) {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard
              .writeText(target.code.content)
              .then(() => showToast('已复制配置代码'))
              .catch(() => fallbackCopy(target.code.content));
          } else {
            fallbackCopy(target.code.content);
          }
        }
        return;
      }

      const copyBtn = e.target.closest('.copy-link-btn');
      if (copyBtn) {
        copyAnchorLink(copyBtn.dataset.copyId);
        return;
      }

      const tagBtn = e.target.closest('.tag-chip');
      if (tagBtn) {
        state.query = tagBtn.dataset.tag;
        state.category = 'all';
        els.searchInput.value = state.query;
        syncSearchDecorations();
        renderCategoryTabs();
        renderList();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const trigger = e.target.closest('.faq-trigger');
      if (!trigger) return;
      const card = trigger.closest('.faq-card');
      const id = card.dataset.id;
      const willOpen = !state.openIds.has(id);
      if (willOpen) {
        state.openIds.add(id);
        history.replaceState(null, '', `#${id}`);
      } else {
        state.openIds.delete(id);
        if (window.location.hash === `#${id}`) {
          history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      }
      card.classList.toggle('is-open', willOpen);
      trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      updateToggleAllLabel(getFilteredItems());
    });

    window.addEventListener('hashchange', () => openHashTarget(true));
  }

  async function init() {
    initTheme();
    bindEvents();

    try {
      const res = await fetch('data/faq.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.data = await res.json();
      renderMeta();

      const hasHash = Boolean(window.location.hash && window.location.hash.length > 1);
      if (!hasHash && state.data.items.length > 0) {
        state.openIds.add(state.data.items[0].id);
      }

      renderCategoryTabs();
      renderList();

      if (hasHash) {
        openHashTarget(true);
      }
    } catch (err) {
      els.faqList.innerHTML = `
        <div class="empty-state">
          <h3>数据加载失败</h3>
          <p>请刷新页面重试，或检查 data/faq.json 格式是否正确。</p>
        </div>
      `;
      console.error('Failed to load faq.json:', err);
    }
  }

  init();
})();
