// MDUI 2 设计系统与 Web Components：
// 页面底层保留引擎所需的原生 <input>/<select>（保证 .value/.options/.checked/status.reg 契约），
// 独立页面访问时自动渐进增强为真实 MDUI 2 组件（<mdui-button>、<mdui-switch>、<mdui-slider> 等）；
// 嵌入宿主（?embedded=1）时跳过增强，零开销。
import 'mdui/mdui.css';
import 'mdui/components/button.js';
import 'mdui/components/card.js';
import 'mdui/components/chip.js';
import 'mdui/components/divider.js';
import 'mdui/components/slider.js';
import 'mdui/components/switch.js';
import 'mdui/components/top-app-bar.js';
import 'mdui/components/top-app-bar-title.js';

function isEmbeddedPage(): boolean {
  try {
    return new URLSearchParams(location.search).has('embedded')
      || document.body?.classList.contains('embedded') === true;
  } catch {
    return false;
  }
}

function enhanceButton(nativeEl: HTMLInputElement | HTMLButtonElement): void {
  if (nativeEl.dataset.mduiEnhanced === '1') return;
  nativeEl.dataset.mduiEnhanced = '1';

  const variant = nativeEl.classList.contains('mdui-fill')
    ? 'filled'
    : nativeEl.classList.contains('mdui-tonal')
      ? 'tonal'
      : nativeEl.classList.contains('mdui-outlined')
        ? 'outlined'
        : 'text';

  const mduiBtn = document.createElement('mdui-button') as HTMLElement & {
    variant: string;
    disabled: boolean;
  };
  mduiBtn.variant = variant;
  mduiBtn.className = 'mdui-proxy-btn' + (nativeEl.classList.contains('mdui-large') ? ' mdui-proxy-btn--lg' : '');
  const getLabel = (): string => (nativeEl instanceof HTMLInputElement ? nativeEl.value : nativeEl.textContent ?? '');
  mduiBtn.textContent = getLabel();
  mduiBtn.disabled = nativeEl.disabled;

  mduiBtn.addEventListener('click', () => {
    if (!nativeEl.disabled) nativeEl.click();
  });

  // 拦截引擎对 input.value / disabled 的直接赋值，实时同步到 <mdui-button>
  if (nativeEl instanceof HTMLInputElement) {
    const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    if (desc?.get && desc?.set) {
      Object.defineProperty(nativeEl, 'value', {
        configurable: true,
        get() { return desc.get!.call(this); },
        set(v: string) {
          desc.set!.call(this, v);
          mduiBtn.textContent = String(v ?? '');
        }
      });
    }
  }
  const syncAttr = (): void => {
    mduiBtn.textContent = getLabel();
    mduiBtn.disabled = nativeEl.disabled;
  };
  new MutationObserver(syncAttr).observe(nativeEl, { attributes: true, attributeFilter: ['value', 'disabled', 'class'] });

  nativeEl.style.display = 'none';
  nativeEl.insertAdjacentElement('afterend', mduiBtn);
}

function enhanceSwitch(checkbox: HTMLInputElement): void {
  if (checkbox.dataset.mduiEnhanced === '1') return;
  checkbox.dataset.mduiEnhanced = '1';

  const label = checkbox.id ? document.querySelector(`label[for="${checkbox.id}"]`) as HTMLLabelElement | null : null;
  const wrap = checkbox.parentElement;
  if (wrap == null) return;

  const sw = document.createElement('mdui-switch') as HTMLElement & { checked: boolean; disabled: boolean };
  sw.checked = checkbox.checked;
  sw.disabled = checkbox.disabled;
  sw.className = 'mdui-proxy-switch';

  sw.addEventListener('change', () => {
    if (checkbox.checked !== sw.checked) {
      checkbox.checked = sw.checked;
      checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  checkbox.addEventListener('change', () => {
    if (sw.checked !== checkbox.checked) sw.checked = checkbox.checked;
  });

  checkbox.style.display = 'none';
  wrap.classList.add('mdui-switch-row');
  if (label != null) {
    label.addEventListener('click', e => {
      e.preventDefault();
      if (!checkbox.disabled) {
        checkbox.checked = !checkbox.checked;
        sw.checked = checkbox.checked;
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    label.insertAdjacentElement('afterend', sw);
  } else {
    checkbox.insertAdjacentElement('afterend', sw);
  }
}

function enhanceSlider(range: HTMLInputElement): void {
  if (range.dataset.mduiEnhanced === '1') return;
  range.dataset.mduiEnhanced = '1';

  const slider = document.createElement('mdui-slider') as HTMLElement & {
    min: number;
    max: number;
    step: number;
    value: number;
    nolabel: boolean;
  };
  slider.min = Number(range.min) || 0;
  slider.max = Number(range.max) || 100;
  slider.step = Number(range.step) || 1;
  slider.value = Number(range.value) || 0;
  slider.nolabel = true;
  slider.className = 'mdui-proxy-slider';

  slider.addEventListener('input', () => {
    range.value = String(slider.value);
    range.dispatchEvent(new Event('input', { bubbles: true }));
  });
  range.addEventListener('input', () => {
    const v = Number(range.value);
    if (Number.isFinite(v) && slider.value !== v) slider.value = v;
  });

  range.style.display = 'none';
  range.insertAdjacentElement('afterend', slider);
}

function enhanceMduiControls(): void {
  if (isEmbeddedPage()) return;
  document.querySelectorAll<HTMLInputElement>('input[type="button"]').forEach(enhanceButton);
  document.querySelectorAll<HTMLButtonElement>('#practice-preview, #practice-start-button, #practice-exit').forEach(btn => {
    if (btn.id === 'practice-start-button') btn.classList.add('mdui-fill');
    else if (btn.id === 'practice-preview') btn.classList.add('mdui-tonal');
    enhanceButton(btn);
  });
  document.querySelectorAll<HTMLInputElement>('.toggles input[type="checkbox"]').forEach(enhanceSwitch);
  document.querySelectorAll<HTMLInputElement>('#input-master-volume, #practice-speed').forEach(enhanceSlider);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', enhanceMduiControls, { once: true });
} else {
  enhanceMduiControls();
}
