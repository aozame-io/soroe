/** @jsxImportSource #jsx */
/** A guide that the test starts at something outside the root of the app, with what it reports. */
import { Guide, GuideEditor, type GuideDraft } from '../../jsx/index';

type UseState = <T>(first: T) => [T, (next: T) => void];

export function createGuideGallery(useState: UseState) {
  return function GuideGallery() {
    const [isOpen, setIsOpen] = useState(false);
    const [step, setStep] = useState(0);
    const [ended, setEnded] = useState('');
    const [isEdited, setIsEdited] = useState(false);
    const [drafts, setDrafts] = useState<GuideDraft[]>([]);
    const start = (): void => {
      setStep(0);
      setEnded('');
      setIsOpen(true);
    };
    Object.assign(globalThis, { guideGallery: { start, edit: () => setIsEdited(true) } });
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
        <GuideEditor
          steps={drafts}
          onChange={setDrafts}
          open={isEdited}
          onClose={() => setIsEdited(false)}
        />
        <output>{JSON.stringify({ step, ended, drafts })}</output>
      </section>
    );
  };
}
