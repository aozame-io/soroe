/** A tiny framework-free custom element. */
export class CounterButton extends HTMLElement {
  static observedAttributes = ['label', 'count', 'step'];
  #count = 0;

  connectedCallback() {
    this.#count = Number(this.getAttribute('count') ?? 0);
    this.render();
  }

  attributeChangedCallback() {
    this.#count = Number(this.getAttribute('count') ?? 0);
    this.render();
  }

  render() {
    const label = this.getAttribute('label') ?? 'Count';
    this.innerHTML = `<button type="button" style="font:600 14px system-ui;padding:8px 14px;border-radius:8px;border:1px solid #d0d4da;background:#fff;cursor:pointer">${label}: <strong>${this.#count}</strong></button>`;
    this.querySelector('button')?.addEventListener('click', () => {
      this.#count += Number(this.getAttribute('step') ?? 1);
      this.render();
      this.dispatchEvent(new CustomEvent('change', { detail: this.#count }));
    });
  }
}

if (!customElements.get('counter-button')) customElements.define('counter-button', CounterButton);
