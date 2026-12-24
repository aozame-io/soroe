/** @jsxImportSource #jsx */
/** Code that is run in its sandbox, with what came of it. */
import { CodeRunner, runCode, type CodeResult, type CodeRunnerProps } from '../../jsx/index';

type UseState = <T>(first: T) => [T, (next: T) => void];

export function createCodeGallery(useState: UseState) {
  return function CodeGallery() {
    const [props, setProps] = useState<Partial<CodeRunnerProps>>({});
    const [result, setResult] = useState<CodeResult | null>(null);
    // What the test calls, with other code each time
    Object.assign(globalThis, { codeGallery: { setProps, runCode } });
    return (
      <section id="code">
        <CodeRunner title="The code" code="" {...props} onEnd={setResult} />
        <output>{JSON.stringify(result)}</output>
      </section>
    );
  };
}
