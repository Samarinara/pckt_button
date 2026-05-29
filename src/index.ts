import { PcktButton } from './pckt-button.js'

if (!customElements.get('pckt-button')) {
  customElements.define('pckt-button', PcktButton)
}

export { PcktButton }
