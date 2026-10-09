var __ppt=function(k,f){var s=window.PPThemeStrings;return(s&&s[k])||f};
/* Native Shopify selling plans and an accessible product gallery. */
(() => {
  const initialized = new WeakSet();
  function setMedia(section, id) {
    const items = [...section.querySelectorAll('[data-nourish-media]')];
    if (!items.some(item => item.dataset.mediaId === String(id))) return;
    items.forEach(item => {
      const active = item.dataset.mediaId === String(id);
      item.hidden = !active;
      if (!active) item.querySelectorAll('video').forEach(video => video.pause());
    });
    section.querySelectorAll('[data-media-target]').forEach(link => {
      if (link.dataset.mediaTarget === String(id)) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    });
  }
  function sync(section, refreshOptions = false, updateUrl = true) {
    const wrapper = section.parentElement;
    const data = JSON.parse(wrapper.querySelector('[data-plan-data]').textContent);
    const variant = data[section.querySelector('[data-variant-select]').value];
    const select = section.querySelector('[data-selling-plan]');
    if (!variant) { if (select) select.disabled = true; return; }
    if (refreshOptions && select) {
      const previous = select.value;
      select.replaceChildren();
      if (!variant.required) select.add(new Option(`One-time purchase — ${variant.price}`,''));
      variant.plans.forEach(plan => select.add(new Option(`${plan.name} — ${plan.price}`,String(plan.id))));
      if ([...select.options].some(option => option.value === previous)) select.value = previous;
      select.required = !!variant.required;
      select.disabled = !variant.plans.length && !variant.required;
    }
    const plan = variant.plans.find(plan => String(plan.id) === select?.value);
    section.querySelector('[data-price]').textContent = plan?.price || variant.price;
    const compare = section.querySelector('[data-compare]');
    compare.hidden = !!plan || !variant.onSale; compare.textContent = variant.compare;
    const savings = section.querySelector('[data-savings]');
    savings.hidden = !!plan || !variant.onSale; savings.textContent = variant.onSale ? `Save ${variant.savings}` : '';
    const details = section.querySelector('[data-plan-details]');
    if (details) {
      details.replaceChildren();
      if (plan) {
        const describe = document.createElement('p');describe.textContent = plan.description || plan.name;details.append(describe);
        const charge = document.createElement('p');charge.textContent = `${plan.checkout} due at checkout per unit; ${plan.delivery} per delivery.${plan.remaining ? ` ${plan.remaining} remaining balance per unit.` : ''}`;details.append(charge);
        if (plan.recurring) { const recurring = document.createElement('p');recurring.textContent='Recurring purchase. Review this plan’s billing, delivery and cancellation terms before ordering.';details.append(recurring); }
        if (plan.adjustments.length > 1) { const future=document.createElement('p');future.textContent=`Later plan price: ${plan.adjustments[1].price}. See the plan terms for when this applies.`;details.append(future); }
      }
    }
    const unavailable = !variant.available || (variant.required && !plan);
    const button = section.querySelector('[data-add-button]');
    button.disabled = unavailable;button.textContent = unavailable ? (!variant.available ? __ppt('sold_out','Sold out') : __ppt('purchase_unavailable','Purchase option unavailable')) : __ppt('add_to_cart','Add to cart');
    const sticky = wrapper.querySelector('[data-sticky-purchase]');
    if (sticky) {
      sticky.querySelector('[data-sticky-price]').textContent = plan?.price || variant.price;
      const option = [...section.querySelectorAll('[data-options] input:checked')].map(input => input.value).join(' / ');
      sticky.querySelector('[data-sticky-option]').textContent = [option,plan?.name].filter(Boolean).join(' · ');
      sticky.querySelector('[data-sticky-add]').disabled = unavailable;
    }
    if (updateUrl) { const url = new URL(location.href);if (plan) url.searchParams.set('selling_plan',plan.id);else url.searchParams.delete('selling_plan');history.replaceState({},'',url); }
  }
  function init(scope = document) {
    scope.querySelectorAll('[data-nourish-product]').forEach(section => {
      if (initialized.has(section)) return;
      initialized.add(section);
      const first = section.querySelector('[data-nourish-media]');
      if (first) setMedia(section,first.dataset.mediaId);
      const select = section.querySelector('[data-selling-plan]');
      const requested = new URL(location.href).searchParams.get('selling_plan');
      if (select && requested && [...select.options].some(o => o.value === requested)) select.value = requested;
      sync(section,false,false);
    });
  }
  let scrollQueued = false;
  document.addEventListener('scroll', () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      document.querySelectorAll('[data-nourish-product]').forEach(section => {
        const sticky = section.parentElement.querySelector('[data-sticky-purchase]');
        const button = section.querySelector('[data-add-button]');
        if (sticky && button) sticky.hidden = button.getBoundingClientRect().bottom > 0;
      });
    });
  }, {passive:true});
  document.addEventListener('change',event => {
    const section = event.target.closest('[data-nourish-product]');
    if (!section) return;
    if (event.target.matches('[data-options] input,[data-variant-select]')) {
      sync(section,true);
      const data=JSON.parse(section.parentElement.querySelector('[data-plan-data]').textContent);
      const variant=data[section.querySelector('[data-variant-select]').value];
      if (variant?.media) setMedia(section,variant.media);
    } else if (event.target.matches('[data-selling-plan]')) sync(section);
  });
  document.addEventListener('click',event => {
    const target = event.target.closest('[data-media-target]');
    if (target) {event.preventDefault();setMedia(target.closest('[data-nourish-product]'),target.dataset.mediaTarget);}
  });
  init();document.addEventListener('shopify:section:load',event => init(event.target));
})();
