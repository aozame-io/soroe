<script>
  /** The label */
  export let label;
  /**
   * How big
   * @type {'s' | 'm'}
   */
  export let size = 'm';
  export let n = 1;
</script>
<p><slot>x</slot>{label}</p>
