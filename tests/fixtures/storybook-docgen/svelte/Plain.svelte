<script>
  /**
   * @typedef {Object} Props
   * @property {string} label The label
   * @property {'a' | 'b'} [kind] Which kind
   * @property {number} [size]
   */

  /** @type {Props} */
  let { label, kind = 'a', size = 2 } = $props();
</script>
<p>{label}</p>
