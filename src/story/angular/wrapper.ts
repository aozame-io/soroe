/**
 * The component a story is bootstrapped as: it holds the story's template, and its instance holds
 * the story's props, which the template reads. Follows `@storybook/angular`'s
 * StorybookWrapperComponent. Written with decorator calls instead of decorator syntax, so that it
 * compiles the same whatever tsconfig applies to this file.
 */
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  InjectionToken,
  NgModule,
  NgZone,
  ViewChild,
  ViewContainerRef,
  type Type,
} from '@angular/core';

import type { ModuleParts } from './moduleParts';
import { otherProps, type Props } from './template';
import type { NgModuleMetadata } from './types';

/** The story's props over time: the wrapper listens, the renderer sends new ones on an args change. */
export type PropsStore = {
  current: Props;
  listeners: Set<(props: Props) => void>;
};

export const createStore = (props: Props): PropsStore => ({ current: props, listeners: new Set() });

export function sendProps(store: PropsStore, props: Props): void {
  store.current = props;
  store.listeners.forEach((listener) => {
    listener(props);
  });
}

export const STORY_PROPS = new InjectionToken<PropsStore>('STORY_PROPS');

export type WrapperOptions = {
  selector: string;
  template: string | undefined;
  /** The story's component, when the template was made for it: props that are no inputs go to its instance. */
  storyComponent: unknown;
  styles: string[] | undefined;
  moduleMetadata: NgModuleMetadata;
  parts: ModuleParts;
};

const pick = (props: Props, keys: string[]): Props =>
  Object.fromEntries(keys.map((k) => [k, props[k]]));

export function createWrapper(options: WrapperOptions): Type<unknown> {
  const { storyComponent, parts } = options;

  // oxlint-disable-next-line typescript/no-extraneous-class -- NgModule は中身の無いクラスにメタデータを付けて作る
  const StoryModule = class StoryModule {};
  NgModule({
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 利用者の moduleMetadata をそのまま Angular に渡す
    declarations: parts.declarations as Type<unknown>[],
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 同上
    imports: parts.imports as Type<unknown>[],
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 同上
    exports: [...parts.declarations, ...parts.imports] as Type<unknown>[],
  })(StoryModule);

  const StoryWrapper = class StoryWrapper {
    /** Read by the template of a component that has no selector (`*ngComponentOutlet`). */
    storyComponent = storyComponent ?? '';
    storyComponentElementRef: object | undefined;
    storyComponentViewContainerRef: ViewContainerRef | undefined;

    private readonly store = inject(STORY_PROPS);
    private readonly changeDetectorRef = inject(ChangeDetectorRef);
    private readonly zone = inject(NgZone);
    private readonly listeners: ((props: Props) => void)[] = [];

    ngOnInit(): void {
      // Every prop becomes a property of this instance: the template reads them from here
      this.listen((props) => {
        Object.assign(this, props);
        this.changeDetectorRef.detectChanges();
        this.changeDetectorRef.markForCheck();
      })(this.store.current);
    }

    ngAfterViewInit(): void {
      const instance = this.storyComponentElementRef;
      const container = this.storyComponentViewContainerRef;
      if (instance === undefined || container === undefined) return;
      // Props that are neither inputs nor outputs override the instance's own properties
      const assign = (props: Props): void => {
        Object.assign(instance, pick(props, otherProps(storyComponent, props)));
        // the component may be OnPush
        container.injector.get(ChangeDetectorRef).markForCheck();
        this.changeDetectorRef.detectChanges();
      };
      assign(this.store.current);
      this.listen(assign);
    }

    ngOnDestroy(): void {
      this.listeners.forEach((listener) => {
        this.store.listeners.delete(listener);
      });
    }

    private listen(fn: (props: Props) => void): (props: Props) => void {
      const inZone = (props: Props): void => {
        this.zone.run(() => {
          fn(props);
        });
      };
      this.listeners.push(inZone);
      this.store.listeners.add(inZone);
      return inZone;
    }
  };

  if (storyComponent !== undefined && storyComponent !== null) {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- ViewChild は型（クラス）で探す
    const target = storyComponent as Type<unknown>;
    /* oxlint-disable typescript/no-unsafe-call -- Angular の型では、デコレーターを作る関数の戻り値が any */
    ViewChild(target, { static: true })(StoryWrapper.prototype, 'storyComponentElementRef');
    ViewChild(target, { read: ViewContainerRef, static: true })(
      StoryWrapper.prototype,
      'storyComponentViewContainerRef',
    );
    /* oxlint-enable typescript/no-unsafe-call */
  }
  Component({
    selector: options.selector,
    template: options.template ?? '',
    standalone: true,
    imports: [StoryModule],
    providers: parts.providers,
    ...(options.styles === undefined ? {} : { styles: options.styles }),
    ...(options.moduleMetadata.schemas === undefined
      ? {}
      : { schemas: options.moduleMetadata.schemas }),
    // Angular 22 defaults to OnPush, which would keep new props from showing
    // oxlint-disable-next-line typescript/no-deprecated -- Angular 22 で Eager に名前が変わった。21 以前にも有る名前で書く
    changeDetection: ChangeDetectionStrategy.Default,
  })(StoryWrapper);
  return StoryWrapper;
}
