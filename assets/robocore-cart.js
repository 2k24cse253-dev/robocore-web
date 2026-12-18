/* ROBOCORE shared cart — localStorage, starts empty, only customer picks */
(function () {
  var KEY = 'robocore_cart_v1';
  var ORDER_KEY = 'robocore_last_order_v1';

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return [];
      var v = JSON.parse(raw);
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }

  function write(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
    syncBadges();
    document.dispatchEvent(new CustomEvent('rcart:change', { detail: { items: items } }));
  }

  function lineTotal(it) { return (Number(it.price) || 0) * (Number(it.qty) || 0); }

  function count() {
    return read().reduce(function (n, it) { return n + (Number(it.qty) || 0); }, 0);
  }

  function subtotal() {
    return read().reduce(function (n, it) { return n + lineTotal(it); }, 0);
  }

  function fmt(n) {
    return '₹' + Number(n || 0).toLocaleString('en-IN');
  }

  function add(product, qty) {
    qty = Math.max(1, Number(qty) || 1);
    var items = read();
    var id = product.sku || product.title;
    var found = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) { found = items[i]; break; }
    }
    if (found) {
      found.qty = (Number(found.qty) || 0) + qty;
    } else {
      items.push({
        id: id,
        title: product.title || 'Component',
        sku: product.sku || '',
        price: Number(product.price) || 0,
        qty: qty,
        alt: product.alt || '',
        img: product.img || ''
      });
    }
    write(items);
    return items;
  }

  function setQty(id, qty) {
    var items = read();
    qty = Number(qty) || 0;
    if (qty <= 0) return remove(id);
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) { items[i].qty = qty; break; }
    }
    write(items);
    return items;
  }

  function remove(id) {
    var items = read().filter(function (it) { return it.id !== id; });
    write(items);
    return items;
  }

  function clear() {
    write([]);
  }

  function snapshotOrder() {
    var items = read();
    try {
      localStorage.setItem(ORDER_KEY, JSON.stringify({
        items: items,
        total: subtotal(),
        count: count(),
        at: Date.now()
      }));
    } catch (e) {}
    return items;
  }

  function lastOrder() {
    try {
      var raw = localStorage.getItem(ORDER_KEY);
      if (!raw) return null;
      var v = JSON.parse(raw);
      return v && Array.isArray(v.items) ? v : null;
    } catch (e) { return null; }
  }

  function syncBadges() {
    var n = count();
    var ids = [
      'cart-count-badge',
      'mobile-cart-badge',
      'pdp-mob-cart-badge',
      'drawer-item-count',
      'pdp-cart-badge'
    ];
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = String(n);
    });
    // "3 Items" style labels
    document.querySelectorAll('[data-cart-count-label]').forEach(function (el) {
      el.textContent = n + (n === 1 ? ' Item' : ' Items');
    });
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** Render into a list container. mode: 'simple' | 'full' */
  function renderList(el, mode) {
    if (!el) return;
    var items = read();
    if (!items.length) {
      el.innerHTML =
        '<li class="p-4 rounded bg-surface-container-low border border-outline-variant text-center">' +
        '<p class="font-title text-title-md text-on-surface">Your cart is empty</p>' +
        '<p class="font-body text-body-md text-on-surface-variant mt-1">Add components from the store — only your picks appear here.</p>' +
        '<a href="../robocore-storefront/RobocoreStorefront.html" class="inline-block mt-3 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md">Browse components</a>' +
        '</li>';
      return;
    }

    el.innerHTML = items.map(function (it) {
      var total = lineTotal(it);
      if (mode === 'full') {
        return (
          '<li data-cart-item data-id="' + escapeHtml(it.id) + '" data-unit-price="' + (Number(it.price) || 0) + '" ' +
          'class="p-gutter-md rounded-md bg-surface-container-low/90 border border-outline-variant flex items-center gap-gutter-md">' +
            '<div class="w-16 h-16 rounded bg-surface border border-outline-variant p-1.5 flex items-center justify-center shrink-0">' +
              (it.img
                ? '<img src="' + escapeHtml(it.img) + '" alt="' + escapeHtml(it.title) + '" data-r3d="1" class="w-full h-full object-contain">'
                : '<div class="font-mono text-[10px] text-primary text-center px-1">' + escapeHtml((it.sku || 'SKU').slice(-6)) + '</div>') +
            '</div>' +
            '<div class="flex-1 min-w-0 flex flex-col gap-gutter-xs">' +
              '<div class="flex items-start justify-between gap-gutter-xs">' +
                '<div>' +
                  '<h2 class="font-title text-title-md text-on-surface">' + escapeHtml(it.title) + '</h2>' +
                  '<span class="font-mono text-label-md text-on-surface-variant">SKU: ' + escapeHtml(it.sku || '—') + '</span>' +
                '</div>' +
                '<button type="button" data-remove-item aria-label="Remove ' + escapeHtml(it.title) + '" class="text-on-surface-variant hover:text-secondary transition-colors">' +
                  '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>' +
                '</button>' +
              '</div>' +
              '<div class="flex items-center justify-between pt-1">' +
                '<div class="inline-flex items-center rounded bg-surface-container-high border border-outline h-8">' +
                  '<button type="button" data-qty-dec aria-label="Decrease quantity" class="w-7 h-full flex items-center justify-center text-on-surface-variant hover:text-primary">' +
                    '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">remove</span></button>' +
                  '<span data-qty-val class="w-7 text-center font-mono text-label-md text-on-surface tabular-nums">' + (it.qty || 1) + '</span>' +
                  '<button type="button" data-qty-inc aria-label="Increase quantity" class="w-7 h-full flex items-center justify-center text-on-surface-variant hover:text-primary">' +
                    '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">add</span></button>' +
                '</div>' +
                '<span data-line-total class="font-mono text-mono-md text-primary tabular-nums">' + fmt(total) + '</span>' +
              '</div>' +
            '</div>' +
          '</li>'
        );
      }
      // simple row
      return (
        '<li data-cart-item data-id="' + escapeHtml(it.id) + '" data-unit-price="' + (Number(it.price) || 0) + '" ' +
        'class="flex items-center justify-between p-3 rounded bg-surface-container-low border border-outline-variant gap-2">' +
          '<div class="min-w-0 flex-1">' +
            '<p class="font-title text-title-md text-on-surface truncate">' + escapeHtml(it.title) + '</p>' +
            '<span class="font-mono text-label-md text-on-surface-variant">Qty: ' + (it.qty || 1) +
              (it.sku ? ' • ' + escapeHtml(it.sku) : '') + '</span>' +
          '</div>' +
          '<span class="font-mono text-mono-md text-primary tabular-nums shrink-0">' + fmt(total) + '</span>' +
          '<button type="button" data-remove-item aria-label="Remove" class="text-on-surface-variant hover:text-secondary shrink-0">' +
            '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">close</span></button>' +
        '</li>'
      );
    }).join('');
  }

  function renderMobileList(el) {
    if (!el) return;
    var items = read();
    if (!items.length) {
      el.innerHTML =
        '<li class="p-4 rounded-md bg-surface-container/65 border border-outline text-center">' +
        '<p class="font-title text-title-md text-on-surface">Your cart is empty</p>' +
        '<p class="font-body text-body-md text-on-surface-variant mt-1">Only components you choose will show here.</p>' +
        '<a href="../robocore-storefront-mobile/RobocoreStorefrontMobile.html" class="inline-block mt-3 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-md">Browse parts</a>' +
        '</li>';
      return;
    }
    el.innerHTML = items.map(function (it) {
      return (
        '<li data-cart-item data-id="' + escapeHtml(it.id) + '" data-unit-price="' + (Number(it.price) || 0) + '" ' +
        'class="p-3 rounded-md bg-surface-container/65 backdrop-blur-xl border border-outline flex items-center gap-gutter-sm">' +
          (it.img
            ? '<img src="' + escapeHtml(it.img) + '" alt="' + escapeHtml(it.title) + '" data-r3d="1" class="w-14 h-14 object-contain rounded bg-surface p-1 shrink-0">'
            : '<div class="w-14 h-14 rounded bg-surface border border-outline p-1 flex items-center justify-center shrink-0 font-mono text-[9px] text-primary text-center px-1">' + escapeHtml(it.sku || 'SKU') + '</div>') +
          '<div class="flex-1 min-w-0">' +
            '<h2 class="font-title text-title-md text-on-surface">' + escapeHtml(it.title) + '</h2>' +
            '<span class="font-mono text-label-md text-on-surface-variant">Qty: ' + (it.qty || 1) + (it.sku ? ' • ' + escapeHtml(it.sku) : '') + '</span>' +
          '</div>' +
          '<div class="flex flex-col items-end gap-1 shrink-0">' +
            '<span class="font-mono text-mono-md text-primary tabular-nums">' + fmt(lineTotal(it)) + '</span>' +
            '<div class="inline-flex items-center rounded bg-surface-container-high border border-outline h-7">' +
              '<button type="button" data-qty-dec aria-label="Decrease" class="w-6 h-full flex items-center justify-center text-on-surface-variant">−</button>' +
              '<button type="button" data-qty-inc aria-label="Increase" class="w-6 h-full flex items-center justify-center text-on-surface-variant">+</button>' +
            '</div>' +
            '<button type="button" data-remove-item aria-label="Remove" class="text-on-surface-variant hover:text-secondary text-xs">Remove</button>' +
          '</div>' +
        '</li>'
      );
    }).join('');
  }

  function renderOrder(el, headingEl, totalEls) {
    var order = lastOrder();
    var items = (order && order.items) || [];
    if (headingEl) {
      headingEl.textContent = 'Ordered Hardware (' + items.length + ')';
    }
    if (el) {
      if (!items.length) {
        el.innerHTML =
          '<li class="p-4 rounded bg-surface-container-low border border-outline-variant text-center">' +
          '<p class="font-body text-body-md text-on-surface-variant">No recent order on this device.</p></li>';
      } else {
        el.innerHTML = items.map(function (it) {
          return (
            '<li class="p-gutter-md rounded bg-surface-container-low border border-outline-variant flex items-center justify-between gap-gutter-md">' +
              '<div class="flex items-center gap-gutter-md">' +
                '<div class="w-16 h-16 rounded bg-surface border border-outline-variant p-1.5 flex items-center justify-center shrink-0">' +
                  (it.img
                    ? '<img src="' + escapeHtml(it.img) + '" alt="' + escapeHtml(it.title) + '" data-r3d="1" class="w-full h-full object-contain">'
                    : '<span class="font-mono text-[10px] text-primary text-center px-1">' + escapeHtml(it.sku || '') + '</span>') +
                '</div>' +
                '<div class="flex flex-col gap-gutter-xs">' +
                  '<h3 class="font-title text-title-md text-on-surface">' + escapeHtml(it.title) + '</h3>' +
                  '<span class="font-mono text-label-md text-on-surface-variant">SKU: ' + escapeHtml(it.sku || '—') + ' • Qty: ' + (it.qty || 1) + '</span>' +
                '</div>' +
              '</div>' +
              '<span class="font-mono text-mono-md text-primary tabular-nums">' + fmt(lineTotal(it)) + '</span>' +
            '</li>'
          );
        }).join('');
      }
    }
    var total = order ? (Number(order.total) || 0) : 0;
    (totalEls || []).forEach(function (el2) {
      if (el2) el2.textContent = fmt(total);
    });
  }

  function bindQtyRemove(container, onChange) {
    if (!container) return;
    container.addEventListener('click', function (e) {
      var t = e.target;
      var item = t.closest ? t.closest('[data-cart-item]') : null;
      if (!item) return;
      var id = item.getAttribute('data-id');
      var qtyEl = item.querySelector('[data-qty-val]');
      if (t.closest('[data-qty-inc]')) {
        var next = (qtyEl ? Number(qtyEl.textContent) : 1) + 1;
        setQty(id, next);
        if (onChange) onChange();
      } else if (t.closest('[data-qty-dec]')) {
        var cur = qtyEl ? Number(qtyEl.textContent) : 1;
        setQty(id, Math.max(0, cur - 1));
        if (onChange) onChange();
      } else if (t.closest('[data-remove-item]')) {
        remove(id);
        if (onChange) onChange();
      }
    });
  }

  /** Derive product from a product card / article element */
  function productFromCard(card) {
    if (!card) return null;
    var title = card.getAttribute('data-title') || '';
    var price = card.getAttribute('data-price');
    var sku = card.getAttribute('data-sku') || '';
    var alt = card.getAttribute('data-alt') || '';
    if (!title) {
      var h = card.querySelector('h2, h3, [class*="title"]');
      title = h ? h.textContent.trim() : '';
    }
    if (price == null) {
      var m = card.textContent.match(/₹\s*([\d,]+)/);
      price = m ? m[1].replace(/,/g, '') : '0';
    }
    if (!sku) {
      var map = {
        'esp32-wroom-32 dev board': 'RC-MCU-ESP32W',
        'arduino uno r4 wifi': 'RC-MCU-ARDU4',
        'high-torque 25kg servo': 'RC-ACT-DS3225',
        '35mm piezoelectric disc pack (5x)': 'RC-SNS-PIEZO',
        'i2c 16x2 backlight lcd module': 'RC-DSP-LCD162',
        'i2c 16x2 backlit lcd module': 'RC-DSP-LCD162',
        'infrared obstacle sensor array': 'RC-SNS-IRDUO'
      };
      sku = map[title.toLowerCase()] || '';
    }
    if (!alt) {
      var t = title.toLowerCase();
      if (t.indexOf('esp32-s3') >= 0 || t.indexOf('assembly') >= 0) alt = 'assembly';
      else if (t.indexOf('esp32') >= 0) alt = 'esp32-wroom';
      else if (t.indexOf('arduino') >= 0) alt = 'arduino';
      else if (t.indexOf('servo') >= 0) alt = 'servo';
      else if (t.indexOf('piezo') >= 0) alt = 'piezo';
      else if (t.indexOf('lcd') >= 0) alt = 'lcd';
      else if (t.indexOf('infrared') >= 0 || t.indexOf('ir ') >= 0) alt = 'infrared';
    }
    return {
      title: title || 'Component',
      price: Number(price) || 0,
      sku: sku,
      alt: alt,
      img: ''
    };
  }

  window.RCart = {
    load: read,
    add: add,
    setQty: setQty,
    remove: remove,
    clear: clear,
    count: count,
    subtotal: subtotal,
    fmt: fmt,
    syncBadges: syncBadges,
    renderList: renderList,
    renderMobileList: renderMobileList,
    renderOrder: renderOrder,
    bindQtyRemove: bindQtyRemove,
    snapshotOrder: snapshotOrder,
    lastOrder: lastOrder,
    productFromCard: productFromCard
  };

  // notify listeners registered before this script loaded
  try { document.dispatchEvent(new CustomEvent('rcart:change', { detail: { items: read() } })); } catch (e) {}

  // badge sync on every page that includes this script
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncBadges);
  } else {
    syncBadges();
  }
})();

