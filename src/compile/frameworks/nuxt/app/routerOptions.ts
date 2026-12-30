/** Added to the project's router options: the address of the catalog's page is not the app's. */
import { createMemoryHistory } from 'vue-router';

export default { history: (base: string) => createMemoryHistory(base) };
