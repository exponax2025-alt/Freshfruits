const escapeHtml = (str = "") =>
  String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const getMainImage = (p) => {
  if (Array.isArray(p?.image_urls) && p.image_urls.length > 0) return p.image_urls[0];
  if (Array.isArray(p?.images) && p.images.length > 0) return p.images[0];
  if (p?.image_url) return p.image_url;
  if (p?.image) return p.image;
  return '';
};

const formatPriceSmart = (p) => {
  const price = Number(p?.price);
  const minP = Number(p?.min_price);
  const maxP = Number(p?.max_price);

  if (Number.isFinite(price) && price > 0) return "$" + price.toFixed(2);
  if (Number.isFinite(minP) && Number.isFinite(maxP) && minP > 0 && maxP > 0) {
    if (minP === maxP) return "$" + minP.toFixed(2);
    return "$" + minP.toFixed(2) + " - $" + maxP.toFixed(2);
  }
  if (Number.isFinite(minP) && minP > 0) return "From $" + minP.toFixed(2);
  
  if (Array.isArray(p?.tiered_pricing) && p.tiered_pricing.length > 0) {
    const prices = p.tiered_pricing.map(tier => Number(tier.price)).filter(p => Number.isFinite(p) && p > 0);
    if (prices.length > 0) {
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      if (min === max) return "$" + min.toFixed(2);
      return "$" + min.toFixed(2) + " - $" + max.toFixed(2);
    }
  }
  
  return "";
};

const getCountryFlag = (code) => {
  if (!code || code.length !== 2) return '';
  try {
    const codePoints = code.toUpperCase().split('').map(char => 127397 + char.charCodeAt(0));
    return String.fromCodePoint(...codePoints);
  } catch (e) {
    return '';
  }
};

const buildSupplierInfo = (supplier) => {
  if (!supplier) return '';
  
  const parts = [];
  
  if (supplier.country_code) {
    const flag = getCountryFlag(supplier.country_code);
    parts.push(`
      <span class="expnx-country-flag">
        ${flag ? `<span style="font-size:15px;">${flag}</span>` : ''}
        <span>${escapeHtml(supplier.country_code)}</span>
      </span>
    `);
  }
  
  if (supplier.is_verified) {
    parts.push(`
      <span class="expnx-verified-badge">
        <svg class="expnx-btn-icon" viewBox="0 0 24 24" style="width:12px;height:12px;">
          <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
        </svg>
        Verified
      </span>
    `);
  }
  
  if (supplier.year_of_establishment) {
    const years = new Date().getFullYear() - parseInt(supplier.year_of_establishment);
    if (years >= 0) {
      parts.push(`
        <span class="expnx-years-badge">
          <svg class="expnx-btn-icon" viewBox="0 0 24 24" style="width:11px;height:11px;">
            <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          ${years} yrs
        </span>
      `);
    }
  }
  
  if (supplier.average_rating) {
    const rating = Number(supplier.average_rating).toFixed(1);
    const reviews = supplier.total_reviews || 0;
    parts.push(`
      <span class="expnx-rating-badge">
        <svg class="expnx-star-icon" viewBox="0 0 24 24">
          <path fill="currentColor" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
        </svg>
        ${rating}/5.0 (${reviews})
      </span>
    `);
  }
  
  return parts.length > 0 ? `<div class="expnx-supplier-info">${parts.join('')}</div>` : '';
};

let __productsRenderedOnce = false;

function buildProductCard(p){
  const name = escapeHtml(p?.name || "");
  const descRaw = String(p?.description || "");
  const desc = escapeHtml(descRaw.slice(0, 120));
  const img = getMainImage(p);
  const priceText = formatPriceSmart(p);
  const moq = p?.moq || 1;
  const unit = escapeHtml(p?.unit || 'piece');
  const supplierName = escapeHtml(p?.supplier?.name || p?.supplier?.company_name || '');
  const supplierId = p?.supplier?.id || '';
  const productId = p?.id || '';

  return `
    <article class="expnx-product-card">
      <div class="expnx-product-media">
        ${img ? `<img class="expnx-product-image" src="${escapeHtml(img)}" alt="${name}" loading="lazy" onerror="this.style.display='none';this.parentElement.style.background='linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)';">`
              : `<div class="expnx-product-image" style="background:linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%);"></div>`}
      </div>
      <div class="expnx-product-content">
        <h3 class="expnx-product-title">${name}</h3>
        ${desc ? `<p class="expnx-product-description">${desc}${descRaw.length > 120 ? "..." : ""}</p>` : ""}
        
        <div class="expnx-product-price-row">
          ${priceText ? `<div class="expnx-product-price">${escapeHtml(priceText)}</div>` : ""}
          <div class="expnx-product-moq">Min. order: ${moq} ${unit}${moq > 1 ? 's' : ''}</div>
          ${supplierName ? `<a href="/vendor/${supplierId}" class="expnx-product-supplier" onclick="event.stopPropagation();">${supplierName}</a>` : ""}
        </div>
        
        ${buildSupplierInfo(p?.supplier)}
        
        <div class="expnx-product-actions">
          <button class="expnx-btn expnx-btn-outline" onclick="handleChatClick('${productId}', '${supplierId}')">
            <svg class="expnx-btn-icon" viewBox="0 0 24 24">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
            </svg>
            Chat Now
          </button>
          <button class="expnx-btn expnx-btn-primary" onclick="handleInquiryClick('${productId}', '${escapeHtml(name)}')">
            Send Inquiry
          </button>
        </div>
      </div>
    </article>
  `;
}

function handleChatClick(productId, supplierId) {
  window.parent.postMessage({
    type: 'PRODUCT_CHAT_CLICK',
    productId: productId,
    supplierId: supplierId
  }, '*');
}

function handleInquiryClick(productId, productName) {
  window.parent.postMessage({
    type: 'PRODUCT_INQUIRY_CLICK',
    productId: productId,
    productName: productName
  }, '*');
}

function renderProductsOnce(products){
  if (__productsRenderedOnce) return;

  const container = document.getElementById("products-container");
  const loading = document.getElementById("products-loading");
  const empty = document.getElementById("no-products-message");

  if (!container) return;

  if (loading) loading.remove();
  if (empty) empty.style.display = "none";

  container.innerHTML = "";

  if (!Array.isArray(products) || products.length === 0) {
    if (empty) empty.style.display = "block";
    return;
  }

  const seen = new Set();
  const unique = [];
  for (const p of products) {
    const id = p?.id;
    if (id == null) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    unique.push(p);
  }

  container.innerHTML = unique.map(buildProductCard).join("");
  __productsRenderedOnce = true;
}

function expnxMessageHandler(event){
  const data = event?.data;

  if (data?.type === "EXPNX_TEMPLATE_DATA" && data?.payload) {
    renderProductsOnce(data.payload.products || []);
    return;
  }
  if (data?.type === "TEMPLATE_UPDATE" && Array.isArray(data.products)) {
    renderProductsOnce(data.products);
    return;
  }
  if (Array.isArray(data?.products)) {
    renderProductsOnce(data.products);
    return;
  }
}

window.addEventListener("message", expnxMessageHandler);

console.log('Template product script loaded and ready');

// Render Gallery Images - REACTIVE VERSION
(function initGallery() {
  function renderGallery() {
    const galleryContainer = document.getElementById('gallery-container');
    if (!galleryContainer) return;
    
    galleryContainer.innerHTML = '';
    let imageCount = 0;
    
    for (let i = 1; i <= 20; i++) {
      const imageUrl = window.editableValues?.[`gallery_image_${i}_url`];
      if (imageUrl && imageUrl.trim() && imageUrl.startsWith('http')) {
        const item = document.createElement('div');
        item.className = 'gallery-item';
        item.innerHTML = `<img src="${escapeHtml(imageUrl)}" alt="Facility ${i}" loading="lazy">`;
        galleryContainer.appendChild(item);
        imageCount++;
      }
    }
    
    if (imageCount === 0) {
      galleryContainer.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 40px; color: #999;">No gallery images available</p>';
    }
  }
  
  // Initial render
  renderGallery();
  
  // Re-render when template data updates
  window.addEventListener('template-data-updated', renderGallery);
  
  // Cleanup
  window._templateCleanupFunctions = window._templateCleanupFunctions || [];
  window._templateCleanupFunctions.push(() => {
    window.removeEventListener('template-data-updated', renderGallery);
  });
})();