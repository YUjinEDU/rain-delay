// <ball-play code="6-4-3 DP"></ball-play>   shows a play on any page. Press it to stop it and to go on; it is a button, so the keyboard can too.
// Whoever asked for less motion gets the end of the play, standing still.
// The words are in Korean where the page is: lang="ko" on the element or on anything around it.
import { picture } from './picture.js';

customElements.define('ball-play', class extends HTMLElement {
  static observedAttributes = ['code', 'camera', 'lang'];         // camera="tall" for a narrow column
  attributeChangedCallback() { if (this.isConnected) this.connectedCallback(); }
  connectedCallback() {
    const root = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
    const drawing = picture(this.getAttribute('code') ?? '', this.getAttribute('camera') === 'tall' ? 'tall' : 'wide', this.closest('[lang]')?.lang.startsWith('ko') ? 'ko' : 'en'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.innerHTML = `<style>:host,svg{display:block}svg{width:100%;height:auto}button{display:block;width:100%;padding:0;border:0;background:none;cursor:pointer}</style>${still ? drawing : `<button type="button">${drawing}</button>`}`;
    const svg = root.querySelector('svg');
    if (still) svg.pauseAnimations();
    else root.querySelector('button').addEventListener('click', () => svg.animationsPaused() ? svg.unpauseAnimations() : svg.pauseAnimations());
  }
});
