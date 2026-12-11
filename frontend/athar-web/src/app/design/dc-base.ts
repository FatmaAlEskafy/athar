import { AfterViewInit, Directive, OnDestroy, computed, input, signal } from '@angular/core';

/**
 * Runs a Claude Design (DC) component's logic inside Angular.
 *
 * The generated components under ./gen keep the design's own logic as written: it reads
 * `this.props` and `this.state`, calls `this.setState(...)`, and returns everything the
 * template needs from `renderVals()`. This base class maps that onto signals, so the
 * template reads `v().something` and re-renders whenever state or props change.
 */
@Directive()
export abstract class DcBase implements AfterViewInit, OnDestroy {
  /** Props passed from the page wrapper or the shell: `<dc-x [props]="{ ... }" />`. */
  readonly dcProps = input<Record<string, unknown> | null>({}, { alias: 'props' });

  private readonly stateSignal = signal<Record<string, any>>({});

  /** Everything renderVals() returned, recomputed when state or props change. */
  readonly v = computed<any>(() => {
    this.stateSignal();
    this.dcProps();
    return (this as any).renderVals?.() ?? {};
  });

  get state(): any {
    return this.stateSignal();
  }

  get props(): any {
    return this.dcProps() ?? {};
  }

  setState(patch: any): void {
    const prev = this.stateSignal();
    const next = typeof patch === 'function' ? patch(prev, this.props) : patch;
    if (next) {
      this.stateSignal.set({ ...prev, ...next });
    }
  }

  forceUpdate(): void {
    this.stateSignal.set({ ...this.stateSignal() });
  }

  ngAfterViewInit(): void {
    (this as any).componentDidMount?.();
  }

  ngOnDestroy(): void {
    (this as any).componentWillUnmount?.();
  }
}
