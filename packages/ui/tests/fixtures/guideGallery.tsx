/** @jsxImportSource #jsx */
/** A guide that the test starts at something outside the root of the app, with what it reports. */
import { Guide } from '../../jsx/index';

type UseState = <T>(first: T) => [T, (next: T) => void];

export function createGuideGallery(useState: UseState) {
  return function GuideGallery() {
    const [isOpen, setIsOpen] = useState(false);
    const [step, setStep] = useState(0);
    const [ended, setEnded] = useState('');
    const start = (): void => {
      setStep(0);
      setEnded('');
      setIsOpen(true);
    };
    Object.assign(globalThis, { guideGallery: { start } });
    return (
      <section id="guide">
        <Guide
          steps={[
            { target: '#outside', title: 'One' },
            { target: '#outside', title: 'Two' },
          ]}
          open={isOpen}
          step={step}
          onStep={setStep}
          onEnd={(how) => {
            setEnded(how);
            setIsOpen(false);
          }}
        />
        <output>{JSON.stringify({ step, ended })}</output>
      </section>
    );
  };
}
